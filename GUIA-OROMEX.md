# OROMEX · Proyecto de Investigación de Mercados (página con pestañas y encuesta en línea)

Paquete preparado para **Brayan Jesús Oropeza Acuña** — Licenciatura en Negocios Internacionales, Grupo 401, Instituto Universitario en Formación Integral (UFI).

| Archivo | Para qué sirve |
| --- | --- |
| `oromex-investigacion.html` | La página completa (proyecto en 9 pestañas + cuestionario en línea + interpretación estadística en vivo). Es **un solo archivo**, sin instalación ni dependencias. |
| `oromex-sync-apps-script.gs` | Código opcional para guardar las respuestas de **todos** los dispositivos en una hoja de Google Sheets. |
| `GUIA-OROMEX.md` | Esta guía. |

---

## 1. Abrir y probar

1. Descarga `oromex-investigacion.html`.
2. Doble clic: se abre en el navegador (Chrome, Edge, Firefox, Safari).
3. Pestaña **05 Encuesta** → *Comenzar la encuesta* → responde las 8 preguntas → *Enviar*.
4. Pestaña **Resultados**: ahí aparecen, al instante, los indicadores, las gráficas por pregunta, los cruces por fraccionamiento y la interpretación automática.

La página se puede abrir sin conexión; solo la tipografía (Inter, de Google Fonts) tarda un instante en cargar la primera vez y, si no hay internet, usa la fuente del sistema.

---

## 2. Cómo funcionan los datos (importante)

| Situación | Qué pasa |
| --- | --- |
| **Sin configurar sincronización (modo local)** | Cada navegador guarda sus propias respuestas (almacenamiento local del navegador). Si la encuesta se llena en 5 celulares distintos, cada celular tiene solo su respuesta. |
| **Con sincronización activada (sección 4)** | Todas las respuestas de todos los dispositivos se reúnen en una hoja de Google Sheets y la pestaña *Resultados* de cualquier dispositivo las muestra completas. |

En modo local, para reunir respuestas de varios dispositivos sin Google Sheets: en cada dispositivo, *Resultados → Exportar JSON*, y en uno solo *Panel de datos → Importar*. Los duplicados se ignoran automáticamente (cada respuesta tiene un `id` único).

Otras funciones de la pestaña **Resultados**:
- **Actualizar**: vuelve a leer los datos (y sincroniza si hay servidor configurado).
- **Exportar CSV** (abre en Excel) y **Exportar JSON** (copia de seguridad completa, incluye las preguntas).
- **Importar**: suma las respuestas de un archivo JSON exportado.
- **Panel de datos** (plegable): estado de la sincronización, dirección del servidor, *Probar conexión*, *Borrar todo* (pide confirmación).
- **Imprimir / PDF**: la versión impresa muestra solo la pestaña activa.
- **Compartir encuesta** (botones en Inicio y en Encuesta): copia el enlace directo al cuestionario (`…#encuesta`); en el celular abre el menú de compartir.

El encuestado recibe un **folio** (`ORX-AAAAMMDD-NNN`) al terminar; sirve de comprobante y no contiene datos personales.

---

## 3. Publicar en internet

La página es estática, así que se publica gratis en cualquier hosting de archivos. Tres opciones habituales:

**GitHub Pages** (si ya usas GitHub)
1. Crea un repositorio y sube el archivo renombrado como `index.html`.
2. *Settings → Pages* → *Deploy from a branch* → `main` / `(root)` → *Save*.
3. En uno o dos minutos queda en `https://TU-USUARIO.github.io/NOMBRE-DEL-REPO/`.

**Netlify Drop** (sin cuenta de Git)
1. Entra a `app.netlify.com/drop`.
2. Arrastra una carpeta que contenga el archivo (renombrado `index.html`).
3. Netlify te da una dirección `https://algo.netlify.app` (puedes cambiar el nombre).

**Vercel**
1. Crea una cuenta en `vercel.com` y sube el archivo (o conéctalo a un repositorio de GitHub).
2. Vercel genera la dirección `https://proyecto.vercel.app`.

> Si mantienes el nombre `oromex-investigacion.html`, la dirección terminará en `/oromex-investigacion.html`; si lo renombras a `index.html`, basta con la raíz del sitio.

---

## 4. Sincronización entre dispositivos (Google Sheets + Apps Script)

Tarda unos 10 minutos y no cuesta nada (solo una cuenta de Google).

1. Crea una **hoja de cálculo** en Google Sheets (p. ej. «OROMEX · Respuestas»). No hace falta escribir nada.
2. En esa hoja: **Extensiones → Apps Script**. Se abre el editor.
3. Borra lo que haya y **pega el contenido de `oromex-sync-apps-script.gs`**. Guarda (icono de disquete).
4. En la barra de funciones elige `instalar` y pulsa **Ejecutar**. La primera vez Google pide permisos: *Revisar permisos → tu cuenta → Avanzado → Ir a proyecto (no seguro) → Permitir*. Es normal: el script solo escribe en tu hoja.
5. **Deploy → New deployment** → icono de engranaje → **Web app**.
   - *Execute as*: **Me**.
   - *Who has access*: **Anyone** (los encuestados no inician sesión con Google).
6. **Deploy** y copia la **Web app URL** (termina en `/exec`).
7. En la página OROMEX: pestaña **Resultados → Panel de datos**, pega la URL en *Servidor de sincronización* y pulsa **Probar conexión**. Debe decir «Conexión correcta: el servidor tiene 0 respuestas».

A partir de ahí:
- Cada respuesta enviada desde cualquier dispositivo aparece en la pestaña **Respuestas** de la hoja (una fila por respuesta; columnas fijas + una columna por pregunta `q1…q8`, que se crean solas si agregas preguntas).
- La página consulta el servidor cada 20 segundos y al pulsar *Actualizar*.
- Si un dispositivo se queda sin internet, la respuesta se guarda en el navegador y se reenvía sola cuando vuelve la conexión.
- La misma URL se debe pegar **en cada dispositivo** que se use para aplicar encuestas (y en el que use el equipo para revisar los resultados).

Para cambiar algo del servidor después de editar el script: **Deploy → Manage deployments → ✏️ → Version: New version → Deploy** (la URL no cambia).

> **Qué se probó y qué no.** El protocolo de la página se probó de extremo a extremo en un navegador automatizado contra el código de `oromex-sync-apps-script.gs` ejecutado con maquetas de los servicios de Google (66 comprobaciones, incluida la sincronización entre dos dispositivos). **No se pudo ejecutar en el entorno real de Google** desde aquí: el primer *Probar conexión* tras el despliegue es la verificación pendiente.

---

## 5. Modificar las preguntas (lo que cambiará más adelante)

Todo el cuestionario vive en un solo bloque al inicio del script, dentro del HTML. Busca `const STUDY = {`. No hay que tocar nada más: el asistente, la revisión, el folio, las gráficas, los cruces y la interpretación se generan a partir de ese bloque.

### 5.1 Estructura de una pregunta

```js
{ id: 'q2', type: 'single', label: 'Frecuencia de desabasto',
  text: '¿Qué tan seguido sufre falta de agua o baja presión?',
  options: [
    { value: 'semanal',   label: 'Semanalmente' },
    { value: 'quincenal', label: 'Quincenalmente' },
    { value: 'estiaje',   label: 'Solo en estiaje' },
    { value: 'nunca',     label: 'Nunca' }
  ] }
```

| Campo | Para qué |
| --- | --- |
| `id` | Identificador único y estable (`q1`, `q2`…). Es la clave con la que se guarda la respuesta y la columna del CSV. |
| `type` | `single` (una opción), `multi` (varias), `scale` (escala), `number` (número), `text` (abierta). |
| `label` | Nombre corto; se usa en la revisión, en las tarjetas de resultados y como encabezado del CSV. |
| `text` | La pregunta tal como la lee el encuestado. |
| `options` | Solo para `single` / `multi`. `value` es el valor guardado (sin acentos ni espacios); `label` es lo que se ve; `short` (opcional) es el nombre breve en las gráficas por fraccionamiento. |
| `layout` | `'list'` muestra las opciones en lista vertical (recomendado cuando los textos son largos). Sin `layout` se muestran en cuadrícula. |
| `required` | `false` para pregunta opcional. Si no se pone, es obligatoria. |
| `range` | Solo `scale`: `[1, 5]` por defecto. |
| `min`, `max`, `placeholder` | Solo `number` / `text`. |

### 5.2 Reglas para no perder datos

1. **No cambies `id` ni `value` de preguntas que ya tengan respuestas.** Sí puedes cambiar `label`, `text`, `short` y el orden de las preguntas.
2. Si agregas, quitas o cambias el sentido de una pregunta, **sube `version`** (por ejemplo `version: 2`). Cada respuesta guarda la versión con la que se contestó y la pestaña Resultados la muestra; así sabrás cuáles respuestas son comparables.
3. `segmentQuestion: 'q1'` indica qué pregunta define los fraccionamientos (los cruces y las cuotas se calculan con ella). Si la cambias, sus `value` deben seguir siendo los cuatro fraccionamientos.
4. Las **cuotas** se calculan como meta ÷ número de fraccionamientos de esa pregunta (`target: 80` → 20 por fraccionamiento).

### 5.3 Indicadores de la pestaña Resultados

```js
{ id: 'escasez', short: 'Escasez', label: 'Presenta escasez o baja presión de agua',
  question: 'q2', anyOf: ['semanal', 'quincenal', 'estiaje'], reference: 85.0 }
```

- `question` + `anyOf`: la pregunta y la lista de `value` que cuentan como «sí».
- `reference`: el valor de la simulación de la pestaña 04; solo se muestra como referencia (no afecta el cálculo).
- Puedes agregar o quitar indicadores; las tarjetas se generan solas.

**Nota sobre el indicador «Interés»**: el cuestionario actual no tiene una pregunta directa de interés alto, así que se mide con la intención de compra más alta (`q7 = Muy probable`). Cuando agregues la pregunta directa, cambia `question` y `anyOf` de ese indicador.

---

## 6. Notas metodológicas (para el reporte)

- **Margen de error.** Con 80 cuestionarios, el margen de error a 95 % de confianza es **±11.0 puntos porcentuales** en el peor caso (p = 50 %), no ±5 %. Para lograr ±5 % harían falta unas 385 respuestas (unas 260 si se corrige por población finita de 800 viviendas). La pestaña Resultados muestra el margen real calculado con la muestra que haya en ese momento, y cada indicador muestra su **intervalo de confianza de Wilson al 95 %**.
- **Muestra por cuota**: 20 por fraccionamiento (Galaxia Cuautitlán, Bosques, La Floresta, Villas Xaltipa). La pestaña Inicio muestra el avance por fraccionamiento.
- **Simulación de referencia (pestaña 04)**: las cifras 85.0 / 82.5 / 72.5 / 67.5 / 62.5 / 57.5 % provienen del ejercicio simulado del protocolo; solo sirven para comparar visualmente con los datos reales.

---

## 7. Privacidad

El cuestionario no pide nombre, teléfono, correo ni domicilio. Las respuestas se guardan como opciones elegidas más fecha y folio. Si se activa la sincronización, los datos residen en la hoja de Google de la cuenta que despliega el script (bajo la responsabilidad del equipo, conforme a la LFPDPPP citada en la pestaña 07).
