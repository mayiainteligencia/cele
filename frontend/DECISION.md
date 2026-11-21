# Centro de decisión — fases 1 y 2

Página: `decision.html`. Motor: `js/decision.js` (puro, sin red). Vista: `js/vistas/decision.js`. Config: `data/decision/campeche_config.json`.
Prueba: `node frontend/js/decision.prueba.js`.

- **Brecha** = meta - base proyectada, por sección (la unidad más fina con resultados: 542). Base = votos del bloque en 2024 x retención x (válidos esperados / válidos 2024). Meta de la sección = meta % x válidos esperados.
- **Puntaje** = pesos editables sobre brecha, probabilidad (proxy: cercanía al líder y abstención de 2024) y costo (proxy: tipo de sección).
- **Segmentos** (base, adversos, persuadibles, abstencionistas): proxy desde 2024, "Proxy, sin encuesta".
- **Origen de cada campo**: dato, equipo, supuesto o demo. Un solo campo demo marca todo el resultado como DEMO.
- **Persistencia**: localStorage (versiones de supuestos, bitácora, responsable). No se comparte entre usuarios.

## Fase 2
- **Escenarios**: `backend/datalab/pipeline/build_escenarios.py` (Monte Carlo, semilla fija, N en `data/decision/escenarios_config.json`). Salida: `data/decision/escenarios.json`. Corre con `backend/datalab/venv/bin/python backend/datalab/pipeline/build_escenarios.py [--n N] [--semilla S]`; `--autocomprobar` verifica determinismo, fase 1, intervenciones y backtest. Etiqueta "Sin validar" mientras no exista `data/electoral/resultados_seccion_2021.json` (mismo esquema que el de 2024); con ese archivo el módulo corre el backtest solo y publica el error.
- **Intervenciones, tareas y bitácora**: API de ceNetwork (`/decision/*`, `ceNetwork/backend/social/decision.py`), con Firestore si hay credenciales y JSON local en `.cache/monitoreo` si no. La página los lee y escribe por esa API (URL y token en el panel de conexión). Añade el origen de esta página a `CORS_ORIGINS` del backend si lo limitas.
- **Corrida nueva desde la página**: `POST /decision/escenarios/corridas` importa el mismo módulo del pipeline y guarda semilla, N y versiones de supuestos.
- **Tarea desde alerta**: botón "Crear tarea" en las alertas de ceNetwork.
- **DEMO**: los rangos de los escenarios y los ejemplos de intervenciones y tareas llevan `demo`; todo resultado que dependa de ellos sale DEMO. "Quitar ejemplos DEMO" borra solo lo marcado.
- Pruebas: `node frontend/js/decision.prueba.js`, `ceNetwork/backend/venv/bin/python ceNetwork/backend/tests/test_decision.py`, `--autocomprobar` del pipeline.
- Fase 3 pendiente: medición antes y después con territorios testigo, vista para dirección en PDF, control de semanas del demo, tareas en ceMobile.
