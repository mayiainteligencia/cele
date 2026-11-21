# OídoNacional

Landing y herramienta ciudadana para compartir quejas, proyectos, ideas y necesidades ubicadas por estado y municipio.
Mismo stack que ceNetwork: Vite + TypeScript + MapLibre GL JS (sin framework). Se corre de forma independiente.

## Correrlo

```bash
cd ceDiscuss
npm install        # solo la primera vez
npm run dev        # http://localhost:5175
npm run build      # revisa tipos y genera dist/
```

## Estructura

```
index.html                  secciones de la landing (hero, cómo funciona, mapa, formulario, muro, cifras, privacidad)
public/geo/                 geografía copiada de ceNetwork/public/geo (INEGI): mx_estados.geojson y un archivo por estado en municipios/
src/main.ts                 arranque
src/types.ts                Voice y tipos asociados
src/data/                   catálogos (tipos, categorías), geografía (geo.ts) y voces de ejemplo
src/services/voicesService.ts   única puerta de acceso a los datos: create() y list()
src/state/                  lugar elegido (estado y municipio) compartido entre mapa, listas y formulario; bus de eventos
src/components/             mapa, selects de lugar, formulario, muro, cifras, iconos SVG
src/styles/                 tokens.css (colores, espaciado, radios) y app.css
```

## Datos y cómo conectar Firebase después

Hoy las voces se guardan en `localStorage` (`cediscuss:voices:v1`). Las 13 voces del muro marcadas "Ejemplo" salen de `src/data/seedVoices.ts`
y no se guardan. Para migrar a Firestore solo cambia la implementación de `create()` y `list()` en `src/services/voicesService.ts`
(la interfaz `VoicesService` ya está definida); ningún componente conoce `localStorage`. Al migrar:

- Guarda en la colección `voices` los campos de `Voice`: sin dirección, sin IP, ubicación hasta municipio.
- El campo `contact` debe quedar en un documento o regla de acceso que el muro público no pueda leer (hoy `list()` ya lo quita).
- Quita `LATENCY_MS` del servicio y reemplaza el filtrado en memoria por consultas por `type`, `stateId` y `category`.
- Antes de abrir al público conviene validar en el servidor (reglas de Firestore) la longitud y los valores permitidos, y limitar la frecuencia de envíos.

## Privacidad

Nunca se pide ni se guarda dirección ni IP; no hay geolocalización del navegador. El lugar lo elige la persona en el mapa o en las listas.
El contacto es opcional y no se muestra en el muro.
