# México Escucha (`ceDiscuss`)

Plataforma nacional de monitoreo en medios, redes y radio en los 32 estados e inteligencia social ciudadana: **Global AI Social Listening & Social Impact Intelligence**.
Mismo stack que `ceNetwork`: Vite + TypeScript + MapLibre GL JS (sin framework). Se corre de forma independiente y no toca `ceNetwork`.

## Correrlo

```bash
cd ceDiscuss
npm install        # solo la primera vez
npm run dev        # http://localhost:5175
npm run build      # revisa tipos y genera dist/
```

### Rutas (por hash, una sola página)
1. **Ruta inicial (`/` o `#/monitoreo`) — Monitoreo nacional**: vista protagonista con cobertura en los **32 de 32 estados**, mapa de México a pantalla completa, cuadrícula/carrusel destacado de fotos y videos recientes junto al mapa, actividad rápida por las 5 regiones y feed nacional con reproductor modal.
2. **`#/panel` — Inteligencia social ciudadana**: indicadores agregados de voces ciudadanas reales (`#/panel?ejemplo` activa la demostración con datos sintéticos etiquetados).
3. **`#/participar` (y `#compartir`, `#voces`, `#mapa`, `#cifras`, `#privacidad`) — Participación ciudadana y muro**: formulario de captura, mapa de selección y muro de voces.
4. **`#/metodologia` — Metodología y límites**: explicación de reglas, qué no se puede concluir y botón de borrado local.

---

## Recorrido sugerido para la demo (qué mostrar y en qué orden)

1. **Apertura en Monitoreo nacional (`http://localhost:5175/`)**:
   - Señalar que la pantalla abre directamente en el **Pulso nacional en medios, redes y radio** con la franja rosa visible **`DATOS DE EJEMPLO (DEMOSTRACIÓN)`** que separa la simulación de cualquier dato ciudadano real.
   - Destacar en el resumen superior el indicador **`32 de 32 estados con cobertura`** (calculado dinámicamente sobre las menciones sintéticas de los 32 estados), el total de menciones desglosado por medio, redes y radio, y el tema en alza (`Agua`).
2. **Mapa de México + Fotos y videos recientes (lado a lado)**:
   - Mostrar el mapa de México coloreado en sus 32 entidades. Hacer clic en **Ciudad de México** o **Nuevo León** en el mapa para que se acerque y desglose los municipios, y luego pulsar el botón de reinicio (`Ver todo México`) en la esquina del mapa.
   - En el panel derecho (**"Fotos y videos recientes"**), usar los botones `Anterior` / `Siguiente` para recorrer la evidencia visual y hacer clic en el primer video (*Iztapalapa, CDMX*) o en una foto (*Tlalpan, CDMX* / *Silao, Guanajuato*).
   - En el **visor/reproductor modal**, pulsar **Reproducir** para mostrar el avance de fotogramas, la barra de tiempo, la transcripción simulada (estilo Whisper / Gemini Vision) y el botón **"Abrir fuente original"**. Cerrar con `Esc` o `Cerrar`.
3. **Actividad rápida por las 5 regiones y filtros**:
   - Bajar a **"Actividad rápida por región"** (**Noroeste**, **Noreste**, **Occidente y Bajío**, **Centro**, **Sur y Sureste**). Hacer clic en una tarjeta regional (por ejemplo, **Sur y Sureste (8/8 estados)** o **Noroeste (6/6 estados)**) para ver cómo se filtran al instante el mapa, las fotos/videos destacados y el feed inferior.
   - En la barra de filtros, cambiar **Tipo de medio** a `Video` o `Audio (radio)` para mostrar cómo se aísla cada formato multimedia.
4. **Captura ciudadana y muro (`Participación y muro` / `Compartir mi voz` en la barra superior)**:
   - Hacer clic en **"Compartir mi voz"** en el encabezado superior para mostrar cómo cualquier persona elige su estado y municipio, registra una queja, proyecto, idea o necesidad, y recibe la clasificación automática de urgencia y ODS (guardando el contacto separado de la voz).
5. **Panel de Inteligencia social (`#/panel`) y Metodología (`#/metodologia`)**:
   - Abrir **"Inteligencia social"** en la barra superior: mostrar que, con pocas voces reales, el panel avisa que hay menos de 5 voces en lugar de inventar tendencias, y luego activar la casilla **"Ver datos de ejemplo"** para enseñar las series de tiempo, alertas tempranas, ODS y calidad de la muestra.
   - Cerrar en **"Metodología y límites"** mostrando los límites estadísticos (muestra autoseleccionada, anonimato $k \ge 5$) y el botón de borrado inmediato.

---

## Principios

- **Todo indicador se rastrea a su fuente y los ejemplos jamás se mezclan con datos reales.** Las menciones de `#/monitoreo` y las voces de demostración llevan `ejemplo-*` y etiqueta visible `DATOS DE EJEMPLO`.
- **Pocas voces: se dice, no se inventa.** En `#/panel`, ningún grupo de menos de `K_MIN = 5` voces se muestra como cifra, serie o ranking.
- **Muestra autoseleccionada.** No representa a la población; el aviso está en el panel, en calidad y sesgos y en la metodología.
- **Privacidad.** Sin IP ni dirección; ubicación hasta municipio; el contacto es opcional, vive en otra llave (`cediscuss:contacts:v1`) y nunca entra a análisis ni exportaciones.

## Estructura

```
index.html                     contenedor de #/monitoreo (vista inicial), #/panel, #/participar (landing) y #/metodologia
public/geo/                    geografía INEGI: mx_estados.geojson (32 estados) y municipios/ (2,475 municipios)
src/main.ts                    arranque y router por hash (Monitoreo nacional por defecto)
src/types.ts                   Voice, Analysis, AnalyzedVoice
src/data/                      catálogos (tipos, temas, urgencia, ODS), geo.ts, voces de ejemplo (seedVoices, demoVoices)
src/services/monitorService.ts monitoreo nacional en los 32 estados y 5 regiones (list / aggregate) desacoplado
src/services/voicesService.ts  única puerta de acceso a las voces ciudadanas (localStorage hoy)
src/services/analysisService.ts clasificador detrás de una interfaz (reglas hoy, Gemini mañana)
src/services/insightsService.ts agregados puros del panel de inteligencia social
src/components/                monitor.ts, panel.ts, heatmap.ts, methodology.ts, map.ts, voiceForm.ts, wall.ts, stats.ts
src/styles/                    tokens.css, app.css y panel.css
```

## Qué falta para conectar la ingesta real (Fase 2)

1. **Ingesta real en `monitorService.ts`**: conectar workers de prensa/RSS y redes sociales, transcripción de radio y video con **Whisper**, y análisis visual/multimodal de fotos y fotogramas con **Gemini** manteniendo `list()` y `aggregate()`.
2. **Firebase / Firestore y Auth con roles (`voicesService.ts`)**: colecciones separadas `voices` y `contacts/{voiceId}`, roles (`ciudadano`, `analista`, `admin`) y código de comprobante para borrado remoto.
3. **Clasificación ciudadana con Gemini (`analysisService.ts`)**: Cloud Function `onCreate` con respaldo en `reglas-v1`.
4. **Fuentes oficiales externas (`insightsService.ts`)**: poblar `POPULATION` con Censo INEGI para activar la tasa por 100 mil habitantes y capas de contexto CONEVAL.
