# ceField

Herramienta de campo para brigadas (tocar puertas, escuchar a la gente): dónde ir, qué ya se cubrió y qué dice la gente.
Es una app independiente, hermana de ceNetwork: mismo stack (Vite + TypeScript sin framework + MapLibre GL JS), mismo tema oscuro verde/cian y la misma geografía (INEGI: 32 estados y 2,475 municipios, un archivo por estado).

> **Estado: demostración, solo frontend.** No hay backend. Cada pantalla con datos de ejemplo muestra la etiqueta "Datos de demostración".

## Correr

```
cd ceField
npm install
npm run dev      # http://localhost:5176 (también visible en la red local para probar en el celular)
npm run build    # tsc + vite build
```

## Pantallas (MVP)

1. **Inicio**: país, estado y municipio (sin nada preseleccionado) y rol. El rol (Brigadista / Coordinador) es solo visual: cambia densidad y tamaños.
2. **Ruta del día** (Brigadista): lista y mapa de las secciones asignadas, con puntaje de prioridad, motivo, calles pendientes y avance.
3. **Registro de visita** (Brigadista): resultado, intención, temas y nota opcional; sin datos personales. Estados: guardado en el dispositivo, pendiente de sincronizar, sincronizado.
4. **Mapa de cobertura**: secciones coloreadas (sin tocar, parcial, cubierta), leyenda con conteos, filtros por brigadista y día, panel de la sección elegida.

Todas tienen estados de cargando, vacío, error y sin conexión. Faltan las pantallas 5 (prioridad), 6 (temas de calle) y 7 (avance del coordinador).

## Qué es demo

- **La forma de las secciones** (mientras no haya polígonos del INE): diagrama de Voronoi a partir de puntos de demostración, recortado al límite municipal (`src/data/sections.ts`). Se rotula **"Forma aproximada"** en el mapa, en un aviso y con ids `D-01`, `D-02`... Nunca es cartografía oficial.
- **Puntajes, motivos, calles, avance, brigadistas y días**: simulados con una semilla fija por municipio (el mismo municipio siempre da lo mismo). El puntaje es 30 % persuadibles, 25 % participación, 25 % margen y 20 % cobertura restante, con valores inventados.
- **Sincronización**: simulada. Las visitas se guardan en `localStorage` (`cefield:visits:v1`) y pasan solas a "pendiente" y luego "sincronizado" si hay conexión; sin conexión se quedan pendientes hasta volver a estar en línea.
- Guardar una visita no modifica el avance ni la cobertura de la sección.

## Secciones con geometría real (INE)

El mapa ya está listo para polígonos reales; falta el insumo. Cerebro Electoral tampoco lo tiene resuelto (ver `frontend/data/geo/PENDIENTE-INEGI-INE.md`: el endpoint público del INE devuelve distritos, no secciones).

1. Descarga del INE el Marco Geográfico Electoral (shapefile de secciones, uno por entidad) y ponlo en `ceField/data/ine/` (ignorado por git). Campos que usa: `SECCION`, `ENTIDAD` (o 2 dígitos al inicio del nombre) y `TIPO` (opcional).
2. `node scripts/build-secciones.mjs data/ine` (ajusta la simplificación con `SIMPLIFY=8%`, por defecto 12 %).
3. Resultado: `public/geo/secciones/{estado}/{municipio}.json` por municipio, más `index.json`. La app solo baja el archivo del municipio elegido; los municipios que no estén en `index.json` siguen con "Forma aproximada".

El script reproyecta a WGS84, simplifica con topología (mapshaper, sin huecos ni traslapes), asigna cada sección al municipio de ceNetwork con el que más se traslapa, la recorta a su polígono (el borde coincide con el límite municipal) y guarda el punto interior de rotulado (polylabel). Al terminar imprime qué porcentaje del municipio cubren las secciones: si queda muy por debajo de 100 %, las dos fuentes no coinciden en el límite. Se probó con un shapefile sintético en proyección Lambert, no con datos del INE.

## Falta conectar

- Polígonos oficiales de secciones (ver arriba) y sus factores de prioridad.
- Backend: usuarios, asignaciones, visitas y avance. Las visitas hoy están en `state.ts` (`addVisit`, `simulateSync`); ahí va la llamada al servidor.
- Sincronización sin conexión real (cola, reintentos, resolución de conflictos, service worker para que la app abra sin red).
- Envío por WhatsApp/SMS.
- Pantallas 5, 6 (enlace a ceNetwork) y 7.

## Estructura

```
src/main.ts           carcasa: rol, navegación, indicador sin conexión
src/state.ts          estado, territorio, visitas y sincronización simulada
src/data/geo.ts       carga de estados y municipios
src/data/sections.ts  geometría de secciones: real bajo demanda o Voronoi aproximado
src/data/demo.ts      datos de demostración por sección
scripts/              build-secciones.mjs (shapefile INE -> GeoJSON por municipio)
src/components/       iconos SVG, mapa de secciones, bloques de estado
src/screens/          inicio, ruta, visita, cobertura
src/styles/           tokens (paleta de ceNetwork) y estilos
```
