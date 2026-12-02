/**
 * OROMEX · Servidor de sincronización del cuestionario en línea
 * --------------------------------------------------------------
 * Google Apps Script + Google Sheets (sin costo). Implementa el protocolo que
 * utiliza la página oromex-investigacion.html:
 *
 *   GET  ?action=ping  -> { ok: true, count: N }
 *   GET  ?action=list  -> { ok: true, responses: [ {...}, ... ] }
 *   POST { action: 'append', response: {...} }  -> { ok: true, response }
 *
 * La página envía el POST con Content-Type text/plain (sin pre-vuelo CORS), así que
 * el despliegue debe hacerse como "Aplicación web" con acceso para "Cualquier usuario"
 * (los encuestados no inician sesión con Google).
 *
 * Instalación (ver GUIA): pegar este archivo en el editor de Apps Script, ejecutar
 * `instalar()` una vez y desplegar como aplicación web.
 */

/* ============================ CONFIGURACIÓN ============================ */

/** Nombre de la pestaña del libro donde se guardan las respuestas. */
var HOJA = 'Respuestas';

/**
 * ID del libro de Google Sheets (la parte larga de la URL de la hoja).
 * Déjalo vacío ('') si el script está vinculado al libro (Extensiones > Apps Script
 * desde la propia hoja). Rellénalo solo si creaste un script independiente.
 */
var ID_LIBRO = '';

/** Columnas fijas; las preguntas (q1, q2, …) se agregan solas al final. */
var COLUMNAS = ['id', 'folio', 'recibido', 'enviado', 'version', 'json'];

/* ============================ PUNTOS DE ENTRADA ============================ */

function doGet(e) {
  var action = (e && e.parameter && e.parameter.action || '').toLowerCase();
  try {
    if (action === 'ping') return json_({ ok: true, count: leerRespuestas_().length });
    if (action === 'list') return json_({ ok: true, responses: leerRespuestas_() });
    return json_({ ok: false, error: 'accion_desconocida', detalle: 'Usa ?action=ping o ?action=list' });
  } catch (err) {
    return json_({ ok: false, error: 'error_servidor', detalle: String(err) });
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var data = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var resp = data.response;
    if (data.action !== 'append' || !resp || !resp.id || !resp.answers) {
      return json_({ ok: false, error: 'payload_invalido' });
    }
    /* Copia limpia: las marcas internas de la página (_pending, _imported) no se guardan. */
    var limpia = {};
    Object.keys(resp).forEach(function (k) { if (k.charAt(0) !== '_') limpia[k] = resp[k]; });
    if (!limpia.recibido) limpia.recibido = new Date().toISOString();

    lock.waitLock(10000);
    var hoja = hojaRespuestas_(true);
    var ids = columna_(hoja, 'id');
    var fila = ids.indexOf(limpia.id);
    var valores = filaValores_(hoja, limpia);
    if (fila === -1) {
      hoja.appendRow(valores);                 /* respuesta nueva */
    } else {
      hoja.getRange(fila + 2, 1, 1, valores.length).setValues([valores]); /* mismo id: se actualiza, no se duplica */
    }
    return json_({ ok: true, response: limpia, actualizada: fila !== -1 });
  } catch (err) {
    return json_({ ok: false, error: 'error_servidor', detalle: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (e2) { /* el bloqueo no llegó a adquirirse */ }
  }
}

/** Ejecuta esta función UNA vez desde el editor para crear la pestaña con sus encabezados. */
function instalar() {
  var hoja = hojaRespuestas_(true);
  hoja.getRange(1, 1, 1, COLUMNAS.length).setValues([COLUMNAS]);
  hoja.getRange(1, 1, 1, COLUMNAS.length).setFontWeight('bold').setBackground('#0B2239').setFontColor('#FFFFFF');
  hoja.setFrozenRows(1);
  return 'Lista la pestaña "' + HOJA + '" en el libro "' + libro_().getName() + '". Ahora despliega como aplicación web.';
}

/** Borra TODAS las respuestas (se pide confirmación escribiendo BORRAR en el cuadro). */
function borrarTodo() {
  var clave = ui_().prompt('Esto elimina todas las respuestas guardadas. Escribe BORRAR para confirmar:').getResponseText();
  if (clave !== 'BORRAR') return 'Operación cancelada.';
  var hoja = hojaRespuestas_(false);
  if (hoja && hoja.getLastRow() > 1) hoja.getRange(2, 1, hoja.getLastRow() - 1, hoja.getLastColumn()).clearContent();
  return 'Respuestas eliminadas.';
}

/* ============================ LECTURA Y ESCRITURA ============================ */

function libro_() {
  return ID_LIBRO ? SpreadsheetApp.openById(ID_LIBRO) : SpreadsheetApp.getActiveSpreadsheet();
}

function ui_() {
  try { return SpreadsheetApp.getUi(); } catch (err) { return { prompt: function () { return { getResponseText: function () { return ''; } }; } }; }
}

function hojaRespuestas_(crear) {
  var libro = libro_();
  if (!libro) throw new Error('No se encontró el libro. Vincula el script a la hoja o define ID_LIBRO.');
  var hoja = libro.getSheetByName(HOJA);
  if (!hoja) {
    if (!crear) return null;
    hoja = libro.insertSheet(HOJA);
    hoja.getRange(1, 1, 1, COLUMNAS.length).setValues([COLUMNAS]);
    hoja.setFrozenRows(1);
  }
  return hoja;
}

/** Encabezados actuales (fila 1). */
function encabezados_(hoja) {
  var n = hoja.getLastColumn();
  return n ? hoja.getRange(1, 1, 1, n).getValues()[0].map(String) : [];
}

/** Valores de una columna por nombre de encabezado. */
function columna_(hoja, nombre) {
  var heads = encabezados_(hoja), idx = heads.indexOf(nombre);
  var filas = hoja.getLastRow();
  if (idx === -1 || filas < 2) return [];
  return hoja.getRange(2, idx + 1, filas - 1, 1).getValues().map(function (r) { return String(r[0]); });
}

/** Agrega al final las columnas de preguntas que falten (q1, q2, … en el orden recibido). */
function asegurarColumnas_(hoja, resp) {
  var heads = encabezados_(hoja);
  var nuevas = [];
  Object.keys(resp.answers || {}).forEach(function (k) { if (heads.indexOf(k) === -1) nuevas.push(k); });
  if (!nuevas.length) return;
  var total = heads.length + nuevas.length;
  hoja.getRange(1, heads.length + 1, 1, nuevas.length).setValues([nuevas]);
  hoja.getRange(1, heads.length + 1, 1, nuevas.length).setFontWeight('bold').setBackground('#0B2239').setFontColor('#FFFFFF');
}

/** Fila plana: columnas fijas + JSON completo + una columna por pregunta. */
function filaValores_(hoja, resp) {
  asegurarColumnas_(hoja, resp);
  var heads = encabezados_(hoja);
  var porPregunta = {};
  Object.keys(resp.answers || {}).forEach(function (q) {
    var v = resp.answers[q];
    porPregunta[q] = Array.isArray(v) ? v.join(' | ') : (v === undefined || v === null ? '' : String(v));
  });
  var planos = {
    id: resp.id,
    folio: resp.folio || '',
    recibido: resp.recibido || '',
    enviado: resp.submittedAt || '',
    version: resp.version !== undefined ? String(resp.version) : '',
    json: JSON.stringify(resp)
  };
  return heads.map(function (h) { return h in planos ? planos[h] : (porPregunta[h] !== undefined ? porPregunta[h] : ''); });
}

/** Reconstruye las respuestas a partir de la columna json. */
function leerRespuestas_() {
  var hoja = hojaRespuestas_(false);
  if (!hoja || hoja.getLastRow() < 2) return [];
  var heads = encabezados_(hoja);
  var idx = heads.indexOf('json');
  if (idx === -1) return [];
  var out = [];
  hoja.getRange(2, idx + 1, hoja.getLastRow() - 1, 1).getValues().forEach(function (r) {
    if (!r[0]) return;
    try { out.push(JSON.parse(r[0])); } catch (err) { /* fila dañada: se ignora */ }
  });
  return out;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
