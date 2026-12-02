/* ============================================================
   CEREBRO ELECTORAL — CATÁLOGO DE LAS 12 SALAS DE COORDINACIÓN
   ============================================================
   Fuente única de datos para:
   1. El Centro de Comando (12 recuadros en ecosistema.html).
   2. La vista de cada Sala (sala.html?sala=<id>).
   Para cargar los siguientes mockups sólo se rellena el arreglo
   `modulos` de la sala correspondiente sin tocar HTML ni CSS.
   ============================================================ */

window.CE_SALAS = [
  {
    id: 'gustavo-a-madero',
    numero: 'GAM',
    coordinacion: 'Alcaldía GAM · CDMX',
    eyebrow: 'ALCALDÍA GUSTAVO A. MADERO · CDMX · DIP. VÍCTOR HUGO LOBO ROMÁN',
    titulo: 'Gustavo A. Madero — Inteligencia y Monitoreo',
    resumen: 'Tablero ejecutivo para el Dip. Víctor Hugo Lobo Román en Gustavo A. Madero (CDMX): seguimiento de actores locales reportados rumbo a 2027, verificación de homónimos y acceso directo a monitoreo de medios, escucha social, discursos, viralidad y grafos (sin mapa de Campeche).',
    tema: 'esmeralda',
    estado: 'EN VIVO',
    disponible: true,
    modulos: [
      {
        numero: '01',
        titulo: 'Perfil y Contexto GAM',
        subtitulo: 'Dip. Víctor Hugo Lobo Román · Morena',
        estado: 'EN VIVO',
        filas: [
          { label: 'Demarcación', valor: 'Gustavo A. Madero', sub: 'Ciudad de México' },
          { label: 'Cargo actual', valor: 'Dip. Federal', sub: 'Morena · exdelegado GAM' },
          { label: 'Enlace local CDMX', valor: 'V. H. Lobo R.', sub: 'Dip. local Congreso CDMX' },
          { label: 'Horizonte', valor: 'Rumbo a 2027', sub: 'Alcaldía y Congreso' }
        ],
        semaforo: { label: 'Seguimiento GAM', estado: 'Activo' },
        metodologiaTexto: 'Seguimiento de presencia pública, agenda legislativa federal y trabajo territorial en Gustavo A. Madero.',
        estrategias: [
          'Monitorear agenda legislativa y cobertura local en GAM.',
          'Registrar acuerdos partidistas y presencia en territorio.',
          'Cruzar menciones digitales con temas prioritarios de la alcaldía.'
        ],
        acciones: [],
        url: 'ceNetwork/index.html',
        destinoLabel: 'ceNetwork · Escucha GAM'
      },
      {
        numero: '02',
        titulo: 'Actores Internos Morena GAM',
        subtitulo: 'Perfiles citados en mediciones sept. 2026',
        estado: 'EN VIVO',
        filas: [
          { label: 'Alcalde en funciones', valor: 'Janecarlo Lozano', sub: 'Morena · ex PRD' },
          { label: 'Mediciones sept. 2026', valor: 'César Cravioto', sub: 'Electoralia / prensa' },
          { label: 'Mediciones sept. 2026', valor: 'Alberto Martínez', sub: '"Urincho" · Morena' },
          { label: 'Mediciones sept. 2026', valor: 'Yuri Ayala', sub: 'Morena GAM' }
        ],
        metodologiaTexto: 'Seguimiento a perfiles mencionados en reportes periodísticos y encuestas de septiembre de 2026 sobre preferencias internas de Morena en GAM rumbo a 2027.',
        estrategias: [
          'Rastrear menciones en radio, prensa y redes de los perfiles internos.',
          'Documentar tanto actos de coordinación partidista como diferendos locales.',
          'Dar seguimiento a encuestas públicas rumbo a definiciones 2027.'
        ],
        acciones: [],
        url: 'medios.html?scope=gam#testigos-cand-filtro',
        destinoLabel: 'MonitorSol GAM · Actores'
      },
      {
        numero: '03',
        titulo: 'Congreso CDMX y Oposición',
        subtitulo: 'Dinámica política local en la demarcación',
        estado: 'EN VIVO',
        filas: [
          { label: 'Relación Alcaldía', valor: 'Tensión / acuerdos', sub: 'Reportes locales 2026' },
          { label: 'Curul Congreso CDMX', valor: 'Gerardo González', sub: 'Entendimiento Morena' },
          { label: 'Frente partidista', valor: 'Oposición CDMX', sub: 'PAN · PRI · MC' },
          { label: 'Ámbito', valor: 'GAM y Congreso', sub: 'Ciudad de México' }
        ],
        metodologiaTexto: 'Monitoreo de prensa local sobre disputas y entendimientos por curules en el Congreso capitalino y actividad de partidos de oposición en GAM.',
        estrategias: [
          'Seguir acuerdos legislativos y posicionamientos en el Congreso CDMX.',
          'Monitorear actividad territorial y mediática de la oposición en GAM.',
          'Detectar alertas tempranas de coyuntura política local.'
        ],
        acciones: [],
        url: 'riesgos.html#ce-grafo-conocimiento-box',
        destinoLabel: 'Grafo de Riesgos y Actores'
      },
      {
        numero: '04',
        titulo: 'Verificación y Homónimos',
        subtitulo: 'Fact-Check y desambiguación de entidades',
        estado: 'EN VIVO',
        filas: [
          { label: 'Homónimo detectado', valor: 'Jean Carlos Centeno', sub: 'Cantante vallenato' },
          { label: 'Vínculo con Lobo Román', valor: 'Sin registro', sub: 'Sin evento ni programa' },
          { label: 'Confusión frecuente', valor: 'Janecarlo Lozano', sub: 'Alcalde de GAM' },
          { label: 'Desambiguación', valor: 'Lobo Román / Lobo R.', sub: 'Federal vs. Local' }
        ],
        metodologiaTexto: 'Reglas de desambiguación para evitar cruces de homónimos en búsquedas automáticas: no existe ningún registro público, programa ni evento conjunto entre Víctor Hugo Lobo Román y el cantante colombo-venezolano Jean Carlos Centeno (ni con Víctor Hugo Centeno).',
        estrategias: [
          'Separar alertas de Janecarlo Lozano de menciones artísticas de Jean Carlos Centeno.',
          'Distinguir notas de Víctor Hugo Lobo Román y Víctor Hugo Lobo Rodríguez.',
          'Verificar fuentes oficiales antes de subir cualquier mención al tablero.'
        ],
        acciones: [],
        url: 'fuentes.html',
        destinoLabel: 'Fuentes y Verificación'
      },
      {
        numero: '05',
        titulo: 'Monitoreo de Medios CDMX',
        pregunta: '¿Qué se dice hoy en radio y prensa sobre GAM y sus actores?',
        estado: 'EN VIVO',
        metodologia: 'MonitorSol en vivo (CDMX) + filtro de actores GAM',
        acciones: [
          { texto: 'MVS 102.5, W Radio 96.9 y Fórmula CDMX', activa: true },
          { texto: 'Alertas por mención a Víctor Hugo Lobo Román', activa: true },
          { texto: 'Testigos de actores Morena GAM y oposición', activa: false }
        ],
        url: 'medios.html?scope=gam#emisoras-preset',
        destinoLabel: 'MonitorSol · CDMX / GAM'
      },
      {
        numero: '06',
        titulo: 'Escucha Social y Redes GAM',
        pregunta: '¿Qué temas y conversaciones dominan redes en Gustavo A. Madero?',
        estado: 'EN VIVO',
        metodologia: 'ceNetwork · escucha multired en CDMX y demarcación',
        acciones: [
          { texto: 'Búsqueda por actor (Lobo Román, Lozano, Cravioto)', activa: true },
          { texto: 'Sentimiento y conversación en CDMX / GAM', activa: true },
          { texto: 'Detección de picos y narrativas emergentes', activa: false }
        ],
        url: 'ceNetwork/index.html',
        destinoLabel: 'ceNetwork · Escucha Social'
      },
      {
        numero: '07',
        titulo: 'Inteligencia Viral y Narrativas',
        pregunta: '¿Qué contenidos y formatos están marcando agenda digital hoy?',
        estado: 'EN VIVO',
        metodologia: 'Viral Intelligence Engine · detección de tendencias',
        acciones: [
          { texto: 'Seguimiento de tendencias virales en CDMX', activa: true },
          { texto: 'Análisis de piezas audiovisuales y conectores', activa: true },
          { texto: 'Alertas de ruido coordinado o desinformación', activa: false }
        ],
        url: 'viral.html',
        destinoLabel: 'Viral Intelligence Engine'
      },
      {
        numero: '08',
        titulo: 'Evaluación de Discursos',
        pregunta: '¿Qué coherencia e impacto tiene cada mensaje para GAM?',
        estado: 'EN VIVO',
        metodologia: 'Evaluación discursiva, validación factual y líneas temáticas',
        acciones: [
          { texto: 'Evaluación previa de discursos y pronunciamientos', activa: true },
          { texto: 'Alineación con demandas vecinales de la demarcación', activa: true },
          { texto: 'Consistencia narrativa en entrevistas y foros', activa: false }
        ],
        url: 'discursos.html#disc-form',
        destinoLabel: 'Evaluador de Discursos'
      },
      {
        numero: '09',
        titulo: 'Voces Ciudadanas (CDMX / GAM)',
        pregunta: '¿Qué prioridades expresan vecinos y comunidades hoy?',
        estado: 'EN VIVO',
        metodologia: 'México Escucha (ceDiscuss) · monitoreo y consulta abierta',
        acciones: [
          { texto: 'Monitoreo ciudadano nacional y CDMX', activa: true },
          { texto: 'Panel de priorización de demandas vecinales', activa: true },
          { texto: 'Participación ciudadana y sistematización', activa: false }
        ],
        url: 'ceDiscuss/index.html#/monitoreo',
        destinoLabel: 'ceDiscuss · México Escucha'
      },
      {
        numero: '10',
        titulo: 'Grafo de Conocimiento y Agentes',
        pregunta: '¿Cómo se conectan actores, alertas y agentes en tiempo real?',
        estado: 'EN VIVO',
        metodologia: 'Grafo de entidades + monitoreo de agentes CE en vivo',
        acciones: [
          { texto: 'Grafo de conocimiento y relaciones de actores', activa: true },
          { texto: 'Bandeja de alertas operativas y redes en vivo', activa: true },
          { texto: 'Trazabilidad, roles y matriz de datos (28 hojas)', activa: false }
        ],
        url: 'alertas.html#ce-grafo-conocimiento-box',
        destinoLabel: 'Grafo y Agentes en Vivo'
      }
    ]
  },
  {
    id: 'inteligencia-electoral',
    numero: '01',
    coordinacion: 'Coordinación',
    titulo: 'Sala de Inteligencia Electoral',
    resumen: 'Memoria histórica, casillas, padrón, participación, geoespacial, predicción, causalidad y seguimiento operativo.',
    tema: 'ambar',
    estado: 'EN VIVO',
    disponible: true,
    modulos: [
      {
        numero: '01',
        titulo: 'Memoria Histórica Electoral',
        estado: 'EN VIVO',
        pregunta: '¿Resultados, tendencias y evolución por territorio?',
        metodologia: 'Análisis de series históricas',
        metodologias: ['Análisis de series históricas', 'Comparativo interciclo 2018–2024'],
        acciones: [
          { texto: 'Resultados por partido y coalición', activa: true },
          { texto: 'Tendencias y ciclos electorales', activa: true },
          { texto: 'Comparativos y variación territorial', activa: false }
        ],
        url: 'historico.html',
        destinoLabel: 'Histórico electoral'
      },
      {
        numero: '02',
        titulo: 'Inteligencia de Casillas',
        estado: 'EN VIVO',
        pregunta: '¿Ubicación, instalación y evolución histórica?',
        metodologia: 'Georreferenciación y validación',
        metodologias: ['Georreferenciación y validación', 'Cobertura de representantes'],
        acciones: [
          { texto: 'Ubicación, instalación y evolución', activa: true },
          { texto: 'Infraestructura y servicios', activa: true },
          { texto: 'Análisis de concentración y cobertura', activa: false }
        ],
        url: 'casillas.html',
        destinoLabel: 'Casillas'
      },
      {
        numero: '03',
        titulo: 'Lista Nominal Histórica',
        estado: 'EN VIVO',
        pregunta: '¿Evolución del electorado y su composición?',
        metodologia: 'Evolución del electorado',
        metodologias: ['Evolución del electorado', 'Cortes de lista nominal INE'],
        acciones: [
          { texto: 'Evolución por estado y municipio', activa: true },
          { texto: 'Estructura por edad y género', activa: true },
          { texto: 'Movilidad y crecimiento del padrón', activa: false }
        ],
        url: 'demografia.html',
        destinoLabel: 'Demografía y padrón'
      },
      {
        numero: '04',
        titulo: 'Participación Electoral',
        estado: 'EN VIVO',
        pregunta: '¿Comportamiento histórico y patrones de asistencia?',
        metodologia: 'Análisis de participación',
        metodologias: ['Análisis de participación', 'Elasticidad de abstencionismo'],
        acciones: [
          { texto: 'Participación y abstención por territorio', activa: true },
          { texto: 'Tendencias y factores asociados', activa: true },
          { texto: 'Comparativo por tipo de elección', activa: false }
        ],
        url: 'historico.html',
        destinoLabel: 'Participación histórica'
      },
      {
        numero: '05',
        titulo: 'Inteligencia Demográfica',
        estado: 'EN VIVO',
        pregunta: '¿Características poblacionales y dinámicas territoriales?',
        metodologia: 'Análisis poblacional y territorial',
        metodologias: ['Análisis poblacional y territorial', 'Censo INEGI por sección'],
        acciones: [
          { texto: 'Evolución de la estructura poblacional', activa: true },
          { texto: 'Concentración urbana y rural', activa: true },
          { texto: 'Dinámicas de movilidad y asentamientos', activa: false }
        ],
        url: 'demografia.html',
        destinoLabel: 'Demografía'
      },
      {
        numero: '06',
        titulo: 'Inteligencia Socioeconómica',
        estado: 'EN VIVO',
        pregunta: '¿Condiciones económicas, sociales e infraestructura?',
        metodologia: 'Análisis socioeconómico territorial',
        metodologias: ['Análisis socioeconómico territorial', 'Índices NSE y carencias'],
        acciones: [
          { texto: 'Condiciones económicas y sociales', activa: true },
          { texto: 'Actividad económica y empleo', activa: true },
          { texto: 'Infraestructura, servicios y conectividad', activa: false }
        ],
        url: 'nse.html',
        destinoLabel: 'NSE y economía'
      },
      {
        numero: '07',
        titulo: 'Inteligencia Geoespacial',
        estado: 'EN VIVO',
        pregunta: '¿Cartografía electoral y análisis territorial?',
        metodologia: 'Cartografía y análisis territorial',
        metodologias: ['Cartografía y análisis territorial', 'Capas seccionales y polígonos'],
        acciones: [
          { texto: 'Mapas de casillas y secciones', activa: true },
          { texto: 'Riesgos y oportunidades territoriales', activa: true },
          { texto: 'Análisis de cobertura y accesibilidad', activa: false }
        ],
        url: 'cartografia.html#mapa-cartografia',
        destinoLabel: 'Cartografía electoral'
      },
      {
        numero: '08',
        titulo: 'Observatorio de la Competencia',
        estado: 'EN VIVO',
        pregunta: '¿Seguimiento integral de actores y su evolución?',
        metodologia: 'Seguimiento de actores y eventos',
        metodologias: ['Seguimiento de actores y eventos', 'Matriz de candidaturas'],
        acciones: [
          { texto: 'Actividad y posicionamiento', activa: true },
          { texto: 'Resultados y desempeño territorial', activa: true },
          { texto: 'Análisis de fortalezas y debilidades', activa: false }
        ],
        url: 'candidaturas.html',
        destinoLabel: 'Candidaturas'
      },
      {
        numero: '09',
        titulo: 'Inteligencia Comparativa',
        estado: 'EN VIVO',
        pregunta: '¿Comparación entre períodos, territorios y actores?',
        metodologia: 'Comparación multiterritorial',
        metodologias: ['Comparación multiterritorial', 'Benchmark entre municipios'],
        acciones: [
          { texto: 'Comparativos multi-elección', activa: true },
          { texto: 'Identificación de cambios y patrones', activa: true },
          { texto: 'Lecciones y mejores prácticas', activa: false }
        ],
        url: 'municipios.html',
        destinoLabel: 'Comparativo municipal'
      },
      {
        numero: '10',
        titulo: 'Inteligencia Predictiva',
        estado: 'EN VIVO',
        pregunta: '¿Proyección de escenarios y necesidades operativas?',
        metodologia: 'Modelación de escenarios',
        metodologias: ['Modelación de escenarios', 'Simulación Monte Carlo electoral'],
        acciones: [
          { texto: 'Proyección de participación', activa: true },
          { texto: 'Modelos con IA y series históricas', activa: true },
          { texto: 'Escenarios operativos y de recursos', activa: false }
        ],
        url: 'prediccion.html',
        destinoLabel: 'Predicción'
      },
      {
        numero: '11',
        titulo: 'Inteligencia Causal',
        estado: 'EN VIVO',
        pregunta: '¿Identificación de factores que explican resultados?',
        metodologia: 'Análisis causal de impacto',
        metodologias: ['Análisis causal de impacto', 'Forensia y sensibilidad de voto'],
        acciones: [
          { texto: 'Identificación de factores explicativos', activa: true },
          { texto: 'Estimación de impacto por variable', activa: true },
          { texto: 'Validación y sensibilidad de resultados', activa: false }
        ],
        url: 'forensia.html',
        destinoLabel: 'Forensia electoral'
      },
      {
        numero: '12',
        titulo: 'Indicadores y Calidad de Datos',
        estado: 'EN VIVO',
        pregunta: '¿Confiabilidad, integridad y actualización del patrimonio de datos?',
        metodologia: 'Validación y depuración de datos',
        metodologias: ['Validación y depuración de datos', 'Auditoría de fuentes y cortes'],
        acciones: [
          { texto: 'Confiabilidad, integridad y consistencia', activa: true },
          { texto: 'Depuración y control de calidad', activa: true },
          { texto: 'Trazabilidad y actualización continua', activa: false }
        ],
        url: 'fuentes.html',
        destinoLabel: 'Fuentes y calidad'
      },
      {
        numero: '13',
        titulo: 'Microsegmentación Territorial',
        estado: 'EN VIVO',
        pregunta: '¿Niveles territoriales, cobertura y segmentos clave?',
        metodologia: 'Segmentación y modelos de perfil',
        metodologias: ['Segmentación y modelos de perfil', 'Priorización por sección'],
        acciones: [
          { texto: 'Segmentación por territorio y perfil', activa: true },
          { texto: 'Identificación de audiencias prioritarias', activa: true },
          { texto: 'Asignación de recursos y acciones', activa: false }
        ],
        url: 'matriz.html',
        destinoLabel: 'Matriz territorial'
      },
      {
        numero: '14',
        titulo: 'Impacto Estratégico',
        estado: 'EN VIVO',
        pregunta: '¿Cuál es el impacto integral en la estrategia?',
        metodologia: 'Evaluación de impacto territorial',
        metodologias: ['Evaluación de impacto territorial', 'Motor de decisión ejecutiva'],
        acciones: [
          { texto: 'Precisión y confiabilidad del análisis', activa: true },
          { texto: 'Impacto en participación y cobertura', activa: true },
          { texto: 'Soporte al avance a la victoria', activa: false }
        ],
        url: 'decision.html',
        anchor: 'dec-interv',
        destinoLabel: 'Decisión e intervenciones'
      },
      {
        numero: '15',
        titulo: 'Seguimiento Operativo',
        estado: 'EN VIVO',
        pregunta: '¿Cómo se asegura la gestión y operación efectiva?',
        metodologia: 'Control y seguimiento operativo',
        metodologias: ['Control y seguimiento operativo', 'Tablero de mando en tiempo real'],
        acciones: [
          { texto: 'Seguimiento de avances y acciones', activa: true },
          { texto: 'Alertas y gestión de incidencias', activa: true },
          { texto: 'Evaluación de desempeño y cierre', activa: false }
        ],
        url: 'mando.html#mapa-ejecutivo',
        destinoLabel: 'Centro de Mando'
      }
    ]
  },
  {
    id: 'inteligencia-medios',
    numero: '02',
    coordinacion: 'Coordinación',
    titulo: 'Sala de Inteligencia Medios',
    resumen: 'Prensa, cobertura mediática, redacción, editorial, discursos, estudio creativo, audiovisual, podcast, en vivo, redes y sentimiento social.',
    tema: 'cian',
    estado: 'EN VIVO',
    disponible: true,
    modulos: [
      {
        numero: '01',
        titulo: 'Sala Nacional de Prensa',
        estado: 'EN VIVO',
        pregunta: '¿Qué está sucediendo?',
        metodologia: 'Comunicación institucional, agenda mediática y transparencia',
        metodologias: [
          'Comunicación institucional, agenda mediática y transparencia',
          'Vocería y boletines oficiales'
        ],
        acciones: [
          { texto: 'Conferencias periódicas', activa: true },
          { texto: 'Atención a medios 24/7', activa: true },
          { texto: 'Agenda de entrevistas estratégicas', activa: false }
        ],
        url: 'medios.html#testigos-cand-filtro',
        destinoLabel: 'MonitorSol · Testigos y prensa'
      },
      {
        numero: '02',
        titulo: 'Sala de Medios',
        estado: 'EN VIVO',
        pregunta: '¿Por qué está sucediendo?',
        metodologia: 'Media Intelligence y análisis de cobertura',
        metodologias: [
          'Media Intelligence y análisis de cobertura',
          'Seguimiento de impacto mediático'
        ],
        acciones: [
          { texto: 'Monitoreo en tiempo real', activa: true },
          { texto: 'Análisis de tono y alcance', activa: true },
          { texto: 'Alertas de riesgos mediáticos', activa: false }
        ],
        url: 'medios.html#emisoras-preset',
        destinoLabel: 'MonitorSol · Radio y medios'
      },
      {
        numero: '03',
        titulo: 'Redacción de Noticias',
        estado: 'EN VIVO',
        pregunta: '¿Qué evidencia sustenta las causas?',
        metodologia: 'Periodismo de datos y verificación documental',
        metodologias: [
          'Periodismo de datos y verificación documental',
          'Mesa de fact-checking y archivo'
        ],
        acciones: [
          { texto: 'Generación diaria de contenidos', activa: true },
          { texto: 'Uso de datos y visualizaciones', activa: true },
          { texto: 'Calendario editorial integrado', activa: false }
        ],
        url: 'campana.html#card-medios',
        destinoLabel: 'Campaña · Medios y temas'
      },
      {
        numero: '04',
        titulo: 'Sala Editorial',
        estado: 'EN VIVO',
        pregunta: '¿Qué problemas públicos se están documentando?',
        metodologia: 'Control editorial y validación factual, jurídica y de estilo',
        metodologias: [
          'Control editorial y validación factual, jurídica y de estilo',
          'Revisión normativa electoral'
        ],
        acciones: [
          { texto: 'Manual de estilo y narrativa', activa: true },
          { texto: 'Validación legal y de marca', activa: true },
          { texto: 'Control de versiones', activa: false }
        ],
        url: 'discursos.html#panel-grafo',
        destinoLabel: 'Mapa editorial y temas'
      },
      {
        numero: '05',
        titulo: 'Sala de Discursos',
        estado: 'EN VIVO',
        pregunta: '¿Qué proyectos e innovación se están desarrollando?',
        metodologia: 'Grafos de conocimiento, evidencia y análisis de aceptación',
        metodologias: [
          'Grafos de conocimiento, evidencia y análisis de aceptación',
          'Laboratorio de narrativa y debates'
        ],
        acciones: [
          { texto: 'Construcción de mensajes clave', activa: true },
          { texto: 'Análisis de aceptación y temas', activa: true },
          { texto: 'Preparación y simulación de debates', activa: false }
        ],
        url: 'discursos.html#disc-form',
        destinoLabel: 'Evaluador de discursos'
      },
      {
        numero: '06',
        titulo: 'Estudio Creativo',
        estado: 'EN VIVO',
        pregunta: '¿Qué alternativas existen?',
        metodologia: 'Design Thinking y storytelling visual',
        metodologias: [
          'Design Thinking y storytelling visual',
          'Sistema de identidad y campañas'
        ],
        acciones: [
          { texto: 'Desarrollo de identidad visual', activa: true },
          { texto: 'Campañas creativas por tema', activa: true },
          { texto: 'Biblioteca de recursos de marca', activa: false }
        ],
        url: 'campana.html#card-imagen',
        destinoLabel: 'Campaña · Imagen creativa'
      },
      {
        numero: '07',
        titulo: 'Sala Audiovisual',
        estado: 'EN VIVO',
        pregunta: '¿Qué consultas y aportaciones se registran?',
        metodologia: 'Producción multiplataforma y narrativa audiovisual',
        metodologias: [
          'Producción multiplataforma y narrativa audiovisual',
          'Formatos cortos para redes y TV'
        ],
        acciones: [
          { texto: 'Producción de videos diarios', activa: true },
          { texto: 'Spots para TV, digital y eventos', activa: true },
          { texto: 'Gestión de derechos y licencias', activa: false }
        ],
        url: 'viral.html',
        destinoLabel: 'Viral · Audiovisual'
      },
      {
        numero: '08',
        titulo: 'Sala de Podcast',
        estado: 'EN VIVO',
        pregunta: '¿Qué acuerdos y concertación se logran?',
        metodologia: 'Entrevista estructurada, conversación profunda y divulgación',
        metodologias: [
          'Entrevista estructurada, conversación profunda y divulgación',
          'Microcápsulas y distribución multiplataforma'
        ],
        acciones: [
          { texto: 'Series temáticas con especialistas', activa: true },
          { texto: 'Distribución en Spotify, YouTube, etc.', activa: true },
          { texto: 'Transcripción y clips para redes', activa: false }
        ],
        url: 'ceMobile-app/index.html?tab=entrevistas',
        destinoLabel: 'ceMobile · Entrevistas y audio'
      },
      {
        numero: '09',
        titulo: 'Sala de Transmisiones en Vivo',
        estado: 'EN VIVO',
        pregunta: '¿Qué información estratégica se gestiona?',
        metodologia: 'Town Hall Meetings y participación ciudadana',
        metodologias: [
          'Town Hall Meetings y participación ciudadana',
          'Producción en vivo multicanal'
        ],
        acciones: [
          { texto: 'Sesiones de preguntas y respuestas', activa: true },
          { texto: 'Transmisión multicanal simultánea', activa: true },
          { texto: 'Integración de preguntas ciudadanas', activa: false }
        ],
        url: 'campana.html#card-comunicacion',
        destinoLabel: 'Campaña · En vivo y redes'
      },
      {
        numero: '10',
        titulo: 'Sala Digital y Redes Sociales',
        estado: 'EN VIVO',
        pregunta: '¿Qué red de contactos estratégicos se activa?',
        metodologia: 'Difusión social, The Tipping Point, ley de los pocos y análisis de redes',
        metodologias: [
          'Difusión social, The Tipping Point, ley de los pocos y análisis de redes',
          'Activación comunitaria digital'
        ],
        acciones: [
          { texto: 'Activación de voceros e influencers', activa: true },
          { texto: 'Retos y campañas participativas', activa: true },
          { texto: 'Live shopping rooms para promociones autorizadas', activa: false }
        ],
        url: 'viral.html',
        destinoLabel: 'Viral Intelligence · Redes'
      },
      {
        numero: '11',
        titulo: 'Monitoreo de Medios y Sentimiento Social',
        estado: 'EN VIVO',
        pregunta: '¿Qué comunidades y metas se impulsan?',
        metodologia: 'Inteligencia de medios, analítica de redes y análisis de sentimiento',
        metodologias: [
          'Inteligencia de medios, analítica de redes y análisis de sentimiento',
          'Escucha social territorial'
        ],
        acciones: [
          { texto: 'Monitoreo de 140 medios y redes', activa: true },
          { texto: 'Detección de temas y narrativas', activa: true },
          { texto: 'Alertas de riesgos y oportunidades', activa: false }
        ],
        url: 'ceNetwork/index.html',
        external: true,
        destinoLabel: 'ceNetwork · Escucha Social'
      },
      {
        numero: '12',
        titulo: 'Monitoreo de la Competencia',
        estado: 'EN VIVO',
        pregunta: '¿Qué procesos administrativos pueden automatizarse?',
        metodologia: 'Inteligencia competitiva, monitoreo de mensajes y análisis de sentimiento',
        metodologias: [
          'Inteligencia competitiva, monitoreo de mensajes y análisis de sentimiento',
          'Benchmark de cobertura y mensajes'
        ],
        acciones: [
          { texto: 'Seguimiento de actividades y mensajes', activa: true },
          { texto: 'Comparativo de cobertura y alcance', activa: true },
          { texto: 'Alertas de movimientos relevantes', activa: false }
        ],
        url: 'candidaturas.html',
        destinoLabel: 'Candidaturas y competencia'
      }
    ]
  },
  {
    id: 'participacion',
    numero: '03',
    coordinacion: 'Coordinación',
    titulo: 'Sala de Participación Ciudadana',
    resumen: 'Co-creación ciudadana, WhatsApp oficial, registro digital con privacidad, comunidades, centro de contacto, integridad digital, voluntariado y legiones por sector.',
    tema: 'rojo',
    estado: 'EN VIVO',
    disponible: true,
    modulos: [
      {
        numero: '01',
        titulo: 'Participación Ciudadana',
        estado: 'EN VIVO',
        pregunta: '¿Qué está sucediendo?',
        metodologia: 'Co-creación y diseño centrado en la ciudadanía',
        metodologias: [
          'Co-creación y diseño centrado en la ciudadanía',
          'Consultas abiertas y mesas temáticas'
        ],
        acciones: [
          { texto: 'Convocatorias temáticas', activa: true },
          { texto: 'Clasificación con IA.', activa: true },
          { texto: 'Mesas de análisis', activa: false }
        ],
        url: 'ceDiscuss/index.html#/participar',
        destinoLabel: 'ceDiscuss · Participación'
      },
      {
        numero: '02',
        titulo: 'WhatsApp Ciudadano',
        estado: 'EN VIVO',
        pregunta: '¿Por qué está sucediendo?',
        metodologia: 'Servicio digital con consentimiento informado',
        metodologias: [
          'Servicio digital con consentimiento informado',
          'Atención ciudadana multicanal'
        ],
        acciones: [
          { texto: 'Canales oficiales verificados', activa: true },
          { texto: 'Bots con IA y atención humana', activa: true },
          { texto: 'Catálogo de servicios', activa: false }
        ],
        url: 'ceNetwork/index.html',
        external: true,
        destinoLabel: 'ceNetwork · Escucha digital'
      },
      {
        numero: '03',
        titulo: 'Registro Digital',
        estado: 'EN VIVO',
        pregunta: '¿Qué evidencia sustenta las causas?',
        metodologia: 'Captura segura de datos con privacidad por diseño',
        metodologias: [
          'Captura segura de datos con privacidad por diseño',
          'Protocolo de datos mínimos y consentimiento'
        ],
        acciones: [
          { texto: 'Códigos QR en eventos', activa: true },
          { texto: 'Formularios con aviso de privacidad', activa: true },
          { texto: 'Datos mínimos y no sensibles', activa: false }
        ],
        url: 'ceDiscuss/index.html#/metodologia',
        destinoLabel: 'ceDiscuss · Registro y privacidad'
      },
      {
        numero: '04',
        titulo: 'Gestión de Comunidades',
        estado: 'EN VIVO',
        pregunta: '¿Qué problemas públicos se están documentando?',
        metodologia: 'Gobernanza y convivencia digital',
        metodologias: [
          'Gobernanza y convivencia digital',
          'Moderación comunitaria por tema'
        ],
        acciones: [
          { texto: 'Reglas de participación', activa: true },
          { texto: 'Moderación y atención de reportes', activa: true },
          { texto: 'Contenidos de valor por tema', activa: false }
        ],
        url: 'ceDiscuss/index.html#/panel',
        external: true,
        destinoLabel: 'ceDiscuss · Panel ciudadano'
      },
      {
        numero: '05',
        titulo: 'Centro de Contacto Ciudadano',
        estado: 'EN VIVO',
        pregunta: '¿Qué proyectos e innovación se están desarrollando?',
        metodologia: 'Omnicanal y gestión de servicios',
        metodologias: [
          'Omnicanal y gestión de servicios',
          'Mesa de atención y CRM ciudadano'
        ],
        acciones: [
          { texto: 'Atención telefónica, chat y correo.', activa: true },
          { texto: 'CRM de seguimiento', activa: true },
          { texto: 'Tiempos de respuesta y calidad', activa: false }
        ],
        url: 'alertas.html#alertas-live-grid',
        destinoLabel: 'Alertas y atención ciudadana'
      },
      {
        numero: '06',
        titulo: 'Integridad Digital',
        estado: 'EN VIVO',
        pregunta: '¿Qué alternativas existen?',
        metodologia: 'Ciberinteligencia y verificación de identidad',
        metodologias: [
          'Ciberinteligencia y verificación de identidad',
          'Detección de bots y suplantaciones'
        ],
        acciones: [
          { texto: 'Detección de suplantaciones', activa: true },
          { texto: 'Análisis de actividad inauténtica', activa: true },
          { texto: 'Bloqueo de fraudes y spam', activa: false }
        ],
        url: 'forensia.html',
        destinoLabel: 'Integridad y forensia'
      },
      {
        numero: '07',
        titulo: 'Retroalimentación Ciudadana',
        estado: 'EN VIVO',
        pregunta: '¿Qué consultas y aportaciones se registran?',
        metodologia: 'Closed Feedback Loop (ciclo de retroalimentación)',
        metodologias: [
          'Closed Feedback Loop (ciclo de retroalimentación)',
          'Seguimiento público de respuestas'
        ],
        acciones: [
          { texto: 'Clasificación por prioridad', activa: true },
          { texto: 'Respuesta y seguimiento', activa: true },
          { texto: 'Publicación de avances', activa: false }
        ],
        url: 'ceDiscuss/index.html#/monitoreo',
        destinoLabel: 'ceDiscuss · Voces y monitoreo'
      },
      {
        numero: '08',
        titulo: 'Gestión de Voluntariado',
        estado: 'EN VIVO',
        pregunta: '¿Qué acuerdos y concertación se logran?',
        metodologia: 'Gestión del talento social y formación',
        metodologias: [
          'Gestión del talento social y formación',
          'Asignación territorial de voluntarios'
        ],
        acciones: [
          { texto: 'Registro y validación segura', activa: true },
          { texto: 'Capacitación en línea y presencial', activa: true },
          { texto: 'Asignación por habilidades y región', activa: false }
        ],
        url: 'ceField/index.html',
        destinoLabel: 'ceField · Brigadas y voluntariado'
      },
      {
        numero: '09',
        titulo: 'Influencers y Ley de Pocos',
        estado: 'EN VIVO',
        pregunta: '¿Qué información estratégica se gestiona?',
        metodologia: 'The Tipping Point: Ley de los pocos, contexto y adhesión del mensaje',
        metodologias: [
          'The Tipping Point: Ley de los pocos, contexto y adhesión del mensaje',
          'Red de conectores y líderes locales'
        ],
        acciones: [
          { texto: 'Identificación de conectores', activa: true },
          { texto: 'Alianzas y co-creación de contenidos', activa: true },
          { texto: 'Activaciones por tema y audiencia', activa: false }
        ],
        url: 'viral.html',
        destinoLabel: 'Viral y conectores'
      },
      {
        numero: '10',
        titulo: 'Repositorio de Datos',
        estado: 'EN VIVO',
        pregunta: '¿Qué red de contactos estratégicos se activa?',
        metodologia: 'Gobierno de datos y calidad de la información',
        metodologias: [
          'Gobierno de datos y calidad de la información',
          'Integración y trazabilidad de registros'
        ],
        acciones: [
          { texto: 'Integración de registros (QR, WhatsApp)', activa: true },
          { texto: 'Normalización, depuración y actualización', activa: true },
          { texto: 'Consentimiento y trazabilidad', activa: false }
        ],
        url: 'matriz.html',
        destinoLabel: 'Matriz Maestro · Data Lake'
      },
      {
        numero: '11',
        titulo: 'Contacto y Networking',
        estado: 'EN VIVO',
        pregunta: '¿Qué comunidades y metas se impulsan?',
        metodologia: 'Gestión de relaciones estratégicas (CRM)',
        metodologias: [
          'Gestión de relaciones estratégicas (CRM)',
          'Agenda de aliados y compromisos'
        ],
        acciones: [
          { texto: 'Directorio de aliados y actores clave', activa: true },
          { texto: 'Gestión de reuniones y eventos', activa: true },
          { texto: 'Seguimiento de compromisos', activa: false }
        ],
        url: 'conocimiento.html#con-equipo-lista',
        destinoLabel: 'Directorio y red de aliados'
      },
      {
        numero: '12',
        titulo: 'Legiones por Sector',
        estado: 'EN VIVO',
        pregunta: '¿Qué procesos administrativos pueden automatizarse?',
        metodologia: 'Organización por sectores, participación y KPIs',
        metodologias: [
          'Organización por sectores, participación y KPIs',
          'Células participativas y sesiones en vivo'
        ],
        acciones: [
          { texto: 'Legiones temáticas por sector', activa: true },
          { texto: 'Grupos participativos (≤150)', activa: true },
          { texto: 'Sesiones LIVE y canal del candidato', activa: false }
        ],
        url: 'campana.html#card-coordinacion',
        destinoLabel: 'Coordinación sectorial'
      }
    ]
  },
  {
    id: 'vinculacion-empresarial',
    numero: '04',
    coordinacion: 'Coordinación',
    titulo: 'Sala de Vinculación Empresarial',
    resumen: 'Relaciones institucionales, mesas empresariales, asociaciones, academia, ciencia y tecnología, cooperación internacional, consulta pública y diálogo social.',
    tema: 'lima',
    estado: 'EN VIVO',
    disponible: true,
    modulos: [
      {
        numero: '01',
        titulo: 'Relaciones Institucionales',
        estado: 'EN VIVO',
        pregunta: '¿Qué está sucediendo?',
        metodologia: 'Stakeholder Governance',
        metodologias: [
          'Stakeholder Governance',
          'Vinculación con cámaras y organismos'
        ],
        acciones: [
          { texto: 'Interlocución transparente', activa: true },
          { texto: 'Registro de reuniones', activa: true },
          { texto: 'Seguimiento y resultados', activa: false }
        ],
        url: 'decisiones.html#acciones-alta',
        destinoLabel: 'Decisiones institucionales'
      },
      {
        numero: '02',
        titulo: 'Mesas Empresariales',
        estado: 'EN VIVO',
        pregunta: '¿Por qué está sucediendo?',
        metodologia: 'Mesas de diálogo, Getting to Yes.',
        metodologias: [
          'Mesas de diálogo, Getting to Yes.',
          'Diagnóstico sectorial e inversión'
        ],
        acciones: [
          { texto: 'Diagnóstico de obstáculos', activa: true },
          { texto: 'Propuestas de inversión', activa: true },
          { texto: 'Generación de empleo', activa: false }
        ],
        url: 'finanzas.html',
        destinoLabel: 'Inversión y finanzas'
      },
      {
        numero: '03',
        titulo: 'Asociaciones',
        estado: 'EN VIVO',
        pregunta: '¿Qué evidencia sustenta las causas?',
        metodologia: 'Participación multisectorial',
        metodologias: [
          'Participación multisectorial',
          'Articulación con gremios y colegios'
        ],
        acciones: [
          { texto: 'Consultas abiertas', activa: true },
          { texto: 'Mesas sectoriales', activa: true },
          { texto: 'Seguimiento de propuestas', activa: false }
        ],
        url: 'conocimiento.html#con-equipo-lista',
        destinoLabel: 'Directorio y asociaciones'
      },
      {
        numero: '04',
        titulo: 'Sala Académica',
        estado: 'EN VIVO',
        pregunta: '¿Qué problemas públicos se están documentando?',
        metodologia: 'Investigación aplicada',
        metodologias: [
          'Investigación aplicada',
          'Evaluación y consejos universitarios'
        ],
        acciones: [
          { texto: 'Consejos académicos', activa: true },
          { texto: 'Evaluación independiente', activa: true },
          { texto: 'Vinculación con centros de estudio', activa: false }
        ],
        url: 'encuestas.html',
        destinoLabel: 'Estudios y encuestas'
      },
      {
        numero: '05',
        titulo: 'Ciencia y Tecnología',
        estado: 'EN VIVO',
        pregunta: '¿Qué proyectos e innovación se están desarrollando?',
        metodologia: 'Innovación abierta',
        metodologias: [
          'Innovación abierta',
          'Transferencia tecnológica y pilotos'
        ],
        acciones: [
          { texto: 'Evaluación de tecnologías', activa: true },
          { texto: 'Proyectos científicos', activa: true },
          { texto: 'Pilotos y casos de uso', activa: false }
        ],
        url: 'roles.html',
        destinoLabel: 'Infraestructura y tecnología'
      },
      {
        numero: '06',
        titulo: 'Relaciones Internacionales',
        estado: 'EN VIVO',
        pregunta: '¿Qué cooperación y experiencias existen?',
        metodologia: 'Cooperación internacional',
        metodologias: [
          'Cooperación internacional',
          'Benchmark y buenas prácticas globales'
        ],
        acciones: [
          { texto: 'Estudios comparativos', activa: true },
          { texto: 'Alianzas estratégicas', activa: true },
          { texto: 'Buenas prácticas aplicables', activa: false }
        ],
        url: 'conocimiento.html#ce-grafo-conocimiento-box',
        destinoLabel: 'Grafo de conocimiento'
      },
      {
        numero: '07',
        titulo: 'Consulta Pública',
        estado: 'EN VIVO',
        pregunta: '¿Qué consultas y aportaciones se registran?',
        metodologia: 'OCDE Deliberative Processes',
        metodologias: [
          'OCDE Deliberative Processes',
          'Sistematización de aportaciones ciudadanas'
        ],
        acciones: [
          { texto: 'Consultas públicas temáticas', activa: true },
          { texto: 'Sistematización de aportaciones', activa: true },
          { texto: 'Publicación de resultados', activa: false }
        ],
        url: 'ceDiscuss/index.html#/participar',
        destinoLabel: 'ceDiscuss · Consulta pública'
      },
      {
        numero: '08',
        titulo: 'Diálogo Social',
        estado: 'EN VIVO',
        pregunta: '¿Qué acuerdos y concertación se logran?',
        metodologia: 'Negociación por intereses',
        metodologias: [
          'Negociación por intereses',
          'Mediación y seguimiento de acuerdos'
        ],
        acciones: [
          { texto: 'Identificación de intereses', activa: true },
          { texto: 'Mediación y concertación', activa: true },
          { texto: 'Seguimiento de cumplimiento', activa: false }
        ],
        url: 'ceDiscuss/index.html#/panel',
        destinoLabel: 'ceDiscuss · Diálogo social'
      },
      {
        numero: '09',
        titulo: 'Repositorio de Datos',
        estado: 'EN VIVO',
        pregunta: '¿Qué información estratégica se gestiona?',
        metodologia: 'Gobierno de datos y calidad de información',
        metodologias: [
          'Gobierno de datos y calidad de información',
          'Control de acceso y estandarización'
        ],
        acciones: [
          { texto: 'Integración y estandarización', activa: true },
          { texto: 'Actualización periódica', activa: true },
          { texto: 'Control de acceso y consentimiento', activa: false }
        ],
        url: 'fuentes.html',
        destinoLabel: 'Repositorio y fuentes'
      },
      {
        numero: '10',
        titulo: 'Contacto y Networking',
        estado: 'EN VIVO',
        pregunta: '¿Qué red de contactos estratégicos se activa?',
        metodologia: 'Gestión de relaciones (CRM) y networking',
        metodologias: [
          'Gestión de relaciones (CRM) y networking',
          'Mapa de aliados estratégicos'
        ],
        acciones: [
          { texto: 'Directorio y mapa de aliados', activa: true },
          { texto: 'Seguimiento de compromisos', activa: true },
          { texto: 'Generación de alianzas de valor', activa: false }
        ],
        url: 'conocimiento.html#con-equipo-lista',
        destinoLabel: 'Mapa de aliados y directorio'
      },
      {
        numero: '11',
        titulo: 'Legiones por Sector',
        estado: 'EN VIVO',
        pregunta: '¿Qué comunidades y metas se impulsan?',
        metodologia: 'Organización por sectores, participación y KPIs.',
        metodologias: [
          'Organización por sectores, participación y KPIs.',
          'Seguimiento de metas y reuniones sectoriales'
        ],
        acciones: [
          { texto: 'Legiones temáticas por sector', activa: true },
          { texto: 'Sesiones LIVE y canal del candidato', activa: true },
          { texto: 'Metas e indicadores (reuniones)', activa: false }
        ],
        url: 'meta.html',
        destinoLabel: 'Metas y sectores'
      }
    ]
  },
  {
    id: 'inteligencia-think-tank',
    numero: '05',
    coordinacion: 'Coordinación',
    titulo: 'Sala de Inteligencia Think Tank',
    resumen: 'Laboratorios de futuro, política económica, seguridad pública, salud, educación, infraestructura y energía, nación digital, desarrollo social, política ambiental y validación.',
    tema: 'magenta',
    estado: 'EN VIVO',
    disponible: true,
    modulos: [
      {
        numero: '01',
        titulo: 'Think Tank Nacional de Futuro',
        estado: 'EN VIVO',
        pregunta: '¿Qué está sucediendo?',
        metodologia: 'Prospectiva, análisis causal y simulación',
        metodologias: [
          'Prospectiva, análisis causal y simulación',
          'Escenarios estratégicos de largo plazo'
        ],
        acciones: [
          { texto: 'Escenarios de futuro', activa: true },
          { texto: 'Evaluación de riesgos', activa: true },
          { texto: 'Rutas de acción', activa: false }
        ],
        url: 'prediccion.html',
        destinoLabel: 'Prospectiva y escenarios'
      },
      {
        numero: '02',
        titulo: 'Laboratorio de Política Económica',
        estado: 'EN VIVO',
        pregunta: '¿Por qué está sucediendo?',
        metodologia: 'Modelación económica y análisis costo-beneficio',
        metodologias: [
          'Modelación económica y análisis costo-beneficio',
          'Productividad y competitividad regional'
        ],
        acciones: [
          { texto: 'Crecimiento sostenible', activa: true },
          { texto: 'Productividad y empleo', activa: true },
          { texto: 'Competitividad regional', activa: false }
        ],
        url: 'nse.html',
        destinoLabel: 'NSE y economía'
      },
      {
        numero: '03',
        titulo: 'Laboratorio de Seguridad Pública',
        estado: 'EN VIVO',
        pregunta: '¿Qué evidencia sustenta las causas?',
        metodologia: 'Análisis criminológico, territorial y de datos',
        metodologias: [
          'Análisis criminológico, territorial y de datos',
          'Prevención territorial y justicia'
        ],
        acciones: [
          { texto: 'Prevención del delito', activa: true },
          { texto: 'Fortalecimiento institucional', activa: true },
          { texto: 'Justicia efectiva', activa: false }
        ],
        url: 'riesgos.html#ce-grafo-conocimiento-box',
        destinoLabel: 'Riesgos y seguridad'
      },
      {
        numero: '04',
        titulo: 'Laboratorio de Salud',
        estado: 'EN VIVO',
        pregunta: '¿Qué problemas públicos se están documentando?',
        metodologia: 'Evaluación de capacidad, cobertura y costo-efectividad',
        metodologias: [
          'Evaluación de capacidad, cobertura y costo-efectividad',
          'Diagnóstico de clínicas y abasto'
        ],
        acciones: [
          { texto: 'Cobertura universal', activa: true },
          { texto: 'Calidad y prevención', activa: true },
          { texto: 'Infraestructura y personal', activa: false }
        ],
        url: 'conocimiento.html#con-necesidades',
        destinoLabel: 'Censo de necesidades · Salud'
      },
      {
        numero: '05',
        titulo: 'Laboratorio de Educación',
        estado: 'EN VIVO',
        pregunta: '¿Qué proyectos e innovación se están desarrollando?',
        metodologia: 'Análisis educativo, evidencia y buenas prácticas',
        metodologias: [
          'Análisis educativo, evidencia y buenas prácticas',
          'Formación para el empleo y talento'
        ],
        acciones: [
          { texto: 'Aprendizaje de calidad', activa: true },
          { texto: 'Formación para el empleo', activa: true },
          { texto: 'Desarrollo del talento', activa: false }
        ],
        url: 'infraestructura.html',
        destinoLabel: 'Infraestructura educativa CCT'
      },
      {
        numero: '06',
        titulo: 'Laboratorio de Infraestructura y Energía',
        estado: 'EN VIVO',
        pregunta: '¿Qué alternativas existen?',
        metodologia: 'Ingeniería de proyectos, viabilidad técnica y financiera',
        metodologias: [
          'Ingeniería de proyectos, viabilidad técnica y financiera',
          'Planeación hídrica, energética y vial'
        ],
        acciones: [
          { texto: 'Agua y saneamiento', activa: true },
          { texto: 'Energía limpia y confiable', activa: true },
          { texto: 'Movilidad e infraestructura', activa: false }
        ],
        url: 'cartografia.html#inventario-capas',
        destinoLabel: 'Capas territoriales e infra.'
      },
      {
        numero: '07',
        titulo: 'Laboratorio de Nación Digital',
        estado: 'EN VIVO',
        pregunta: '¿Qué podría afectar la continuidad?',
        metodologia: 'Arquitectura digital, IA y análisis de madurez tecnológica',
        metodologias: [
          'Arquitectura digital, IA y análisis de madurez tecnológica',
          'Transformación de servicios ciudadanos'
        ],
        acciones: [
          { texto: 'Gobierno digital', activa: true },
          { texto: 'Servicios ciudadanos', activa: true },
          { texto: 'IA para el desarrollo', activa: false }
        ],
        url: 'roles.html',
        destinoLabel: 'Arquitectura digital y RBAC'
      },
      {
        numero: '08',
        titulo: 'Laboratorio de Desarrollo Social',
        estado: 'EN VIVO',
        pregunta: '¿Qué requiere atención inmediata?',
        metodologia: 'Análisis de necesidades, impacto social y focalización',
        metodologias: [
          'Análisis de necesidades, impacto social y focalización',
          'Reducción de brechas por territorio'
        ],
        acciones: [
          { texto: 'Inclusión y equidad', activa: true },
          { texto: 'Reducción de brechas', activa: true },
          { texto: 'Atención prioritaria', activa: false }
        ],
        url: 'conocimiento.html#con-necesidades',
        destinoLabel: 'Censo de necesidades sociales'
      },
      {
        numero: '09',
        titulo: 'Laboratorio de Política Ambiental',
        estado: 'EN VIVO',
        pregunta: '¿Qué tareas documentales pueden asistirse?',
        metodologia: 'Evaluación ambiental, climática y de resiliencia',
        metodologias: [
          'Evaluación ambiental, climática y de resiliencia',
          'Gestión de recursos y economía circular'
        ],
        acciones: [
          { texto: 'Adaptación climática', activa: true },
          { texto: 'Gestión de recursos', activa: true },
          { texto: 'Economía circular', activa: false }
        ],
        url: 'cartografia.html#mapa-cartografia',
        destinoLabel: 'Cartografía y ambiente'
      },
      {
        numero: '10',
        titulo: 'Sala de Validación de Políticas Públicas',
        estado: 'EN VIVO',
        pregunta: '¿Qué procesos administrativos pueden automatizarse?',
        metodologia: 'Evaluación técnica, financiera, jurídica y social',
        metodologias: [
          'Evaluación técnica, financiera, jurídica y social',
          'Dictamen y factibilidad operativa'
        ],
        acciones: [
          { texto: 'Análisis costo-beneficio', activa: true },
          { texto: 'Dictamen jurídico', activa: true },
          { texto: 'Factibilidad operativa', activa: false }
        ],
        url: 'decision.html',
        anchor: 'dec-interv',
        destinoLabel: 'Validación e intervenciones'
      }
    ]
  },
  {
    id: 'ia-juvenil',
    numero: '06',
    coordinacion: 'Coordinación',
    titulo: 'Sala AI Juvenil',
    resumen: 'Clima social juvenil, comunidades, parlamento, universidades, emprendimiento, empleo, ciencia e IA, cultura, deporte, gaming, salud mental, sostenibilidad y banco de ideas.',
    tema: 'purpura',
    estado: 'EN VIVO',
    disponible: true,
    modulos: [
      {
        numero: '01',
        titulo: 'Clima Social Juvenil',
        estado: 'EN VIVO',
        metricas: [
          { label: 'Menciones', valor: '1.8 M' },
          { label: 'Sentimiento', valor: '76%' },
          { label: 'Vs. mes ant.', valor: '+6 pp' }
        ],
        metodologia: 'Percepciones, aspiraciones y temas.',
        metodologias: ['Percepciones, aspiraciones y temas.', 'Escucha social de nuevas generaciones'],
        acciones: [
          { texto: 'Análisis de menciones', activa: true },
          { texto: 'Medición de sentimiento', activa: true },
          { texto: 'Comparativo de variación', activa: false }
        ],
        url: 'ceNetwork/index.html',
        external: true,
        destinoLabel: 'ceNetwork · Clima juvenil'
      },
      {
        numero: '02',
        titulo: 'Comunidades Juveniles',
        estado: 'EN VIVO',
        metricas: [
          { label: 'Comunidades', valor: '186' },
          { label: 'Integrantes', valor: '32,400' },
          { label: 'Satisfacción', valor: '92%' }
        ],
        metodologia: 'Red de participación y colaboración.',
        metodologias: ['Red de participación y colaboración.', 'Activación comunitaria territorial'],
        acciones: [
          { texto: 'Gestión de comunidades', activa: true },
          { texto: 'Medición de satisfacción', activa: true },
          { texto: 'Fomento de colaboración', activa: false }
        ],
        url: 'ceDiscuss/index.html#/monitoreo',
        destinoLabel: 'ceDiscuss · Comunidades'
      },
      {
        numero: '03',
        titulo: 'Parlamento Juvenil',
        estado: 'EN VIVO',
        metricas: [
          { label: 'Sesiones', valor: '32' },
          { label: 'Propuestas', valor: '248' },
          { label: 'En análisis', valor: '64' }
        ],
        metodologia: 'Deliberación y propuestas juveniles.',
        metodologias: ['Deliberación y propuestas juveniles.', 'Agenda legislativa joven'],
        acciones: [
          { texto: 'Coordinación de sesiones', activa: true },
          { texto: 'Gestión de propuestas', activa: true },
          { texto: 'Seguimiento de análisis', activa: false }
        ],
        url: 'ceDiscuss/index.html#/panel',
        destinoLabel: 'ceDiscuss · Parlamento juvenil'
      },
      {
        numero: '04',
        titulo: 'Vinculación Universitaria',
        estado: 'EN VIVO',
        metricas: [
          { label: 'Universidades', valor: '148' },
          { label: 'Convenios', valor: '72' },
          { label: 'Participación', valor: '+18%' }
        ],
        metodologia: 'Alianzas con universidades y grupos.',
        metodologias: ['Alianzas con universidades y grupos.', 'Red estudiantil nacional'],
        acciones: [
          { texto: 'Gestión de convenios', activa: true },
          { texto: 'Vinculación académica', activa: true },
          { texto: 'Impulso de participación', activa: false }
        ],
        url: 'infraestructura.html',
        destinoLabel: 'Planteles educativos CCT'
      },
      {
        numero: '05',
        titulo: 'Emprendimiento Juvenil',
        estado: 'EN VIVO',
        metricas: [
          { label: 'Proyectos', valor: '512' },
          { label: 'Mentorías', valor: '126' },
          { label: 'Viabilidad', valor: '68%' }
        ],
        metodologia: 'Impulso a proyectos e innovación.',
        metodologias: ['Impulso a proyectos e innovación.', 'Incubación y capital semilla'],
        acciones: [
          { texto: 'Acompañamiento de proyectos', activa: true },
          { texto: 'Gestión de mentorías', activa: true },
          { texto: 'Evaluación de viabilidad', activa: false }
        ],
        url: 'finanzas.html',
        destinoLabel: 'Emprendimiento'
      },
      {
        numero: '06',
        titulo: 'Empleo y Futuro Profesional',
        estado: 'EN VIVO',
        metricas: [
          { label: 'Ofertas', valor: '3.8 M' },
          { label: 'Sectores', valor: '24' },
          { label: 'Oportunidades', valor: '+14%' }
        ],
        metodologia: 'Oportunidades laborales y competencias.',
        metodologias: ['Oportunidades laborales y competencias.', 'Vinculación primer empleo'],
        acciones: [
          { texto: 'Monitoreo de ofertas', activa: true },
          { texto: 'Análisis de sectores', activa: true },
          { texto: 'Identificación de oportunidades', activa: false }
        ],
        url: 'nse.html',
        destinoLabel: 'Empleo y economía'
      },
      {
        numero: '07',
        titulo: 'Ciencia, Tecnología e IA',
        estado: 'EN VIVO',
        metricas: [
          { label: 'Proyectos IA', valor: '96' },
          { label: 'Hackatones', valor: '32' },
          { label: 'Participación', valor: '+27%' }
        ],
        metodologia: 'Innovación, talento y adopción de IA.',
        metodologias: ['Innovación, talento y adopción de IA.', 'Laboratorios STEM y hackatones'],
        acciones: [
          { texto: 'Seguimiento de proyectos', activa: true },
          { texto: 'Gestión de hackatones', activa: true },
          { texto: 'Impulso a la participación', activa: false }
        ],
        url: 'conocimiento.html#ce-grafo-conocimiento-box',
        destinoLabel: 'Red de agentes e IA'
      },
      {
        numero: '08',
        titulo: 'Cultura, Arte y Creatividad',
        estado: 'EN VIVO',
        metricas: [
          { label: 'Iniciativas', valor: '286' },
          { label: 'Redes creativas', valor: '18' },
          { label: 'Alcance', valor: '+19%' }
        ],
        metodologia: 'Fortalecimiento del talento creativo.',
        metodologias: ['Fortalecimiento del talento creativo.', 'Industrias culturales juveniles'],
        acciones: [
          { texto: 'Impulso de iniciativas', activa: true },
          { texto: 'Articulación de redes', activa: true },
          { texto: 'Medición de alcance', activa: false }
        ],
        url: 'campana.html#card-imagen',
        destinoLabel: 'Campaña · Creatividad'
      },
      {
        numero: '09',
        titulo: 'Deportes y Bienestar',
        estado: 'EN VIVO',
        metricas: [
          { label: 'Programas', valor: '312' },
          { label: 'Espacios', valor: '64' },
          { label: 'Participación', valor: '76%' }
        ],
        metodologia: 'Actividad física, salud y calidad de vida.',
        metodologias: ['Actividad física, salud y calidad de vida.', 'Activación de espacios deportivos'],
        acciones: [
          { texto: 'Gestión de programas', activa: true },
          { texto: 'Activación de espacios', activa: true },
          { texto: 'Medición de participación', activa: false }
        ],
        url: 'demografia.html',
        destinoLabel: 'Demografía juvenil'
      },
      {
        numero: '10',
        titulo: 'Gaming y Deportes Electrónicos',
        estado: 'EN VIVO',
        metricas: [
          { label: 'Equipos', valor: '420' },
          { label: 'Usuarios', valor: '1.9 M' },
          { label: 'Crecimiento', valor: '+35%' }
        ],
        metodologia: 'Ecosistema gaming y talento digital.',
        metodologias: ['Ecosistema gaming y talento digital.', 'Torneos y comunidades eSports'],
        acciones: [
          { texto: 'Seguimiento de equipos', activa: true },
          { texto: 'Gestión de torneos', activa: true },
          { texto: 'Análisis de crecimiento', activa: false }
        ],
        url: 'viral.html',
        destinoLabel: 'Ecosistema gaming'
      },
      {
        numero: '11',
        titulo: 'Salud Mental Juvenil',
        estado: 'EN VIVO',
        metricas: [
          { label: 'Programas', valor: '48' },
          { label: 'Aliados', valor: '126' },
          { label: 'Riesgo reportado', valor: '-22%' }
        ],
        metodologia: 'Prevención, atención y bienestar emocional.',
        metodologias: ['Prevención, atención y bienestar emocional.', 'Red de apoyo temprano'],
        acciones: [
          { texto: 'Operación de programas', activa: true },
          { texto: 'Vinculación de aliados', activa: true },
          { texto: 'Monitoreo de riesgo', activa: false }
        ],
        url: 'conocimiento.html#con-necesidades',
        destinoLabel: 'Necesidades y bienestar'
      },
      {
        numero: '12',
        titulo: 'Medio Ambiente y Futuro Sostenible',
        estado: 'EN VIVO',
        metricas: [
          { label: 'Iniciativas', valor: '214' },
          { label: 'Proyectos verdes', valor: '36' },
          { label: 'Participación', valor: '+28%' }
        ],
        metodologia: 'Agua, clima, movilidad y sostenibilidad.',
        metodologias: ['Agua, clima, movilidad y sostenibilidad.', 'Acción climática juvenil'],
        acciones: [
          { texto: 'Impulso de iniciativas', activa: true },
          { texto: 'Gestión de proyectos verdes', activa: true },
          { texto: 'Medición de participación', activa: false }
        ],
        url: 'cartografia.html#mapa-cartografia',
        destinoLabel: 'Territorio sostenible'
      },
      {
        numero: '13',
        titulo: 'Banco Nacional de Ideas Juveniles',
        estado: 'EN VIVO',
        metricas: [
          { label: 'Ideas recibidas', valor: '12,480' },
          { label: 'Validadas', valor: '48' },
          { label: 'En piloto', valor: '18' }
        ],
        metodologia: 'Recepción, evaluación y priorización.',
        metodologias: ['Recepción, evaluación y priorización.', 'Incubadora de propuestas ciudadanas'],
        acciones: [
          { texto: 'Gestión de ideas', activa: true },
          { texto: 'Validación de propuestas', activa: true },
          { texto: 'Seguimiento de pilotos', activa: false }
        ],
        url: 'ceDiscuss/index.html#/participar',
        destinoLabel: 'ceDiscuss · Banco de ideas'
      },
      {
        numero: '14',
        titulo: 'Plan de Gobierno para las Nuevas Generaciones',
        estado: 'EN VIVO',
        metricas: [
          { label: 'Ejes juveniles', valor: '20' },
          { label: 'Propuestas', valor: '64' },
          { label: 'En integración', valor: '12' }
        ],
        metodologia: 'Traducción de necesidades en políticas.',
        metodologias: ['Traducción de necesidades en políticas.', 'Ejes estratégicos de gobierno'],
        acciones: [
          { texto: 'Consolidación de propuestas', activa: true },
          { texto: 'Integración por ejes', activa: true },
          { texto: 'Seguimiento de avances', activa: false }
        ],
        url: 'decision.html',
        anchor: 'dec-escenarios',
        destinoLabel: 'Plan y escenarios'
      },
      {
        numero: '15',
        titulo: 'Centro de KPI e Impacto Juvenil',
        estado: 'EN VIVO',
        metricas: [
          { label: 'Cumplimiento', valor: '92%' },
          { label: 'Indicadores', valor: '148' },
          { label: 'Vs. meta', valor: '+14 pp' }
        ],
        metodologia: 'Seguimiento, evaluación y rendición.',
        metodologias: ['Seguimiento, evaluación y rendición.', 'Tablero de metas juveniles'],
        acciones: [
          { texto: 'Monitoreo de indicadores', activa: true },
          { texto: 'Evaluación de cumplimiento', activa: true },
          { texto: 'Reporte de avances', activa: false }
        ],
        url: 'meta.html',
        destinoLabel: 'KPIs y metas'
      }
    ]
  },
  {
    id: 'inteligencia-territorial',
    numero: '07',
    coordinacion: 'Coordinación',
    titulo: 'Sala de Inteligencia Territorial',
    resumen: 'Centro de operaciones territorial, coordinaciones estatales, municipales y seccionales, casas de campaña, infraestructura, eventos, movilidad, suministro, campo y microsegmentación.',
    tema: 'ambar',
    estado: 'EN VIVO',
    disponible: true,
    modulos: [
      {
        numero: '01',
        titulo: 'Centro de Operaciones Territorial',
        subtitulo: 'Control y seguimiento operativo',
        estado: 'EN VIVO',
        pregunta: '¿Qué está sucediendo?',
        metodologia: 'Gestión integral de operaciones territoriales',
        metodologias: ['Gestión integral de operaciones territoriales', 'Control operativo en vivo'],
        acciones: [
          { texto: 'Monitoreo en tiempo real', activa: true },
          { texto: 'Control de incidencias', activa: true },
          { texto: 'Asignación de recursos y apoyo', activa: false }
        ],
        url: 'mando.html#mapa-ejecutivo',
        destinoLabel: 'Centro de Mando'
      },
      {
        numero: '02',
        titulo: 'Coordinaciones Estatales',
        subtitulo: 'Cobertura por entidad',
        estado: 'EN VIVO',
        pregunta: '¿Por qué está sucediendo?',
        metodologia: 'Gestión territorial por entidad (OKR)',
        metodologias: ['Gestión territorial por entidad (OKR)', 'Plan operativo y metas estatales'],
        acciones: [
          { texto: 'Responsables por estado', activa: true },
          { texto: 'Plan operativo estatal', activa: true },
          { texto: 'Seguimiento de metas', activa: false }
        ],
        url: 'meta.html',
        destinoLabel: 'Metas estatales'
      },
      {
        numero: '03',
        titulo: 'Coordinaciones Municipales',
        subtitulo: 'Cobertura municipal',
        estado: 'EN VIVO',
        pregunta: '¿Qué evidencia sustenta las causas?',
        metodologia: 'Administración municipal y gestión local',
        metodologias: ['Administración municipal y gestión local', 'Coordinación territorial local'],
        acciones: [
          { texto: 'Coordinación con líderes locales', activa: true },
          { texto: 'Calendarización de actividades', activa: true },
          { texto: 'Validación de permisos', activa: false }
        ],
        url: 'municipios.html',
        destinoLabel: 'Municipios'
      },
      {
        numero: '04',
        titulo: 'Coordinaciones Seccionales',
        subtitulo: 'Cobertura seccional',
        estado: 'EN VIVO',
        pregunta: '¿Qué problemas públicos se están documentando?',
        metodologia: 'Operación por sección y equipos de territorio',
        metodologias: ['Operación por sección y equipos de territorio', 'Cobertura de brigadas por sección'],
        acciones: [
          { texto: 'Estructura seccional', activa: true },
          { texto: 'Brigadas de contacto', activa: true },
          { texto: 'Control de actividades', activa: false }
        ],
        url: 'cartografia.html#mapa-cartografia',
        destinoLabel: 'Cartografía seccional'
      },
      {
        numero: '05',
        titulo: 'Casas de Campaña',
        subtitulo: 'Instalaciones y operación',
        estado: 'EN VIVO',
        pregunta: '¿Qué problemas públicos se identifican?',
        metodologia: 'Gestión de inmuebles, contratos y permisos',
        metodologias: ['Gestión de inmuebles, contratos y permisos', 'Operación y equipamiento de sedes'],
        acciones: [
          { texto: 'Registro y expediente legal', activa: true },
          { texto: 'Adecuación y equipamiento', activa: true },
          { texto: 'Operación y mantenimiento', activa: false }
        ],
        url: 'campana.html#card-operacion',
        destinoLabel: 'Operación territorial'
      },
      {
        numero: '06',
        titulo: 'Infraestructura',
        subtitulo: 'Mantenimiento y adecuaciones',
        estado: 'EN VIVO',
        pregunta: '¿Qué escenarios operativos podrían ocurrir?',
        metodologia: 'Facility Management y seguridad física',
        metodologias: ['Facility Management y seguridad física', 'Mantenimiento y señalización'],
        acciones: [
          { texto: 'Mantenimiento preventivo', activa: true },
          { texto: 'Adecuaciones autorizadas', activa: true },
          { texto: 'Señalización e imagen', activa: false }
        ],
        url: 'infraestructura.html',
        destinoLabel: 'Infraestructura física CCT'
      },
      {
        numero: '07',
        titulo: 'Gestión de Eventos',
        subtitulo: 'Planeación y ejecución',
        estado: 'EN VIVO',
        pregunta: '¿Qué alternativas existen?',
        metodologia: 'Event Management y protección civil',
        metodologias: ['Event Management y protección civil', 'Logística y seguridad en giras'],
        acciones: [
          { texto: 'Planeación integral', activa: true },
          { texto: 'Gestión de proveedores', activa: true },
          { texto: 'Protocolos de seguridad', activa: false }
        ],
        url: 'campana.html#card-logistica',
        destinoLabel: 'Logística y eventos'
      },
      {
        numero: '08',
        titulo: 'Movilidad y Transporte',
        subtitulo: 'Desplazamientos y logística',
        estado: 'EN VIVO',
        pregunta: '¿Qué podría afectar la movilidad?',
        metodologia: 'Gestión de flota y rutas seguras',
        metodologias: ['Gestión de flota y rutas seguras', 'Ruteo y monitoreo GPS'],
        acciones: [
          { texto: 'Plan de rutas', activa: true },
          { texto: 'Control de unidades', activa: true },
          { texto: 'Monitoreo GPS', activa: false }
        ],
        url: 'mapa.html',
        destinoLabel: 'Rutas y mapa'
      },
      {
        numero: '09',
        titulo: 'Cadena de Suministro',
        subtitulo: 'Inventarios y entregas',
        estado: 'EN VIVO',
        pregunta: '¿Qué requiere atención inmediata?',
        metodologia: 'Supply Chain y control de inventario',
        metodologias: ['Supply Chain y control de inventario', 'Abastecimiento y trazabilidad'],
        acciones: [
          { texto: 'Planeación de abastecimiento', activa: true },
          { texto: 'Control de inventarios', activa: true },
          { texto: 'Trazabilidad de entregas', activa: false }
        ],
        url: 'finanzas.html',
        destinoLabel: 'Recursos y logística'
      },
      {
        numero: '10',
        titulo: 'Operación en Campo',
        subtitulo: 'Actividades y evidencias',
        estado: 'EN VIVO',
        pregunta: '¿Qué tareas documentales se deben realizar?',
        metodologia: 'Gestión de actividades en territorio',
        metodologias: ['Gestión de actividades en territorio', 'Captura móvil georreferenciada'],
        acciones: [
          { texto: 'Registro de actividades', activa: true },
          { texto: 'Evidencia georreferenciada', activa: true },
          { texto: 'Reportes en tiempo real', activa: false }
        ],
        url: 'ceField/index.html',
        destinoLabel: 'ceField · Operación en campo'
      },
      {
        numero: '11',
        titulo: 'Soporte Territorial',
        subtitulo: 'Atención y resolución administrativa',
        estado: 'EN VIVO',
        pregunta: '¿Qué procesos administrativos requieren atención?',
        metodologia: 'Service Desk regional y gestión de solicitudes',
        metodologias: ['Service Desk regional y gestión de solicitudes', 'Escalamiento operativo'],
        acciones: [
          { texto: 'Atención multicanal', activa: true },
          { texto: 'Gestión y escalamiento', activa: true },
          { texto: 'Seguimiento de casos', activa: false }
        ],
        url: 'alertas.html#alertas-live-grid',
        destinoLabel: 'Incidencias y soporte'
      },
      {
        numero: '12',
        titulo: 'Microsegmentación Territorial para la Victoria',
        subtitulo: 'Segmentación y priorización de zonas',
        estado: 'EN VIVO',
        pregunta: '¿Cómo se priorizan las zonas de intervención?',
        metodologia: 'Analítica geoespacial, clústeres y scoring territorial',
        metodologias: ['Analítica geoespacial, clústeres y scoring territorial', 'Priorización de zonas clave'],
        acciones: [
          { texto: 'Identificación de zonas clave', activa: true },
          { texto: 'Asignación de recursos', activa: true },
          { texto: 'Seguimiento de resultados', activa: false }
        ],
        url: 'decision.html',
        anchor: 'dec-segmentos',
        destinoLabel: 'Segmentos y scoring'
      }
    ]
  },
  {
    id: 'dia-d',
    numero: '08',
    coordinacion: 'Coordinación',
    titulo: 'Sala del Día D',
    resumen: 'Casillas prioritarias y secundarias, logística, movilización, mapa operativo, metas por casilla, avance en vivo, alertas críticas, proyección de cierre y consolidación de resultados.',
    tema: 'naranja',
    estado: 'EN VIVO',
    disponible: true,
    modulos: [
      {
        numero: '01',
        titulo: 'Casillas prioritarias para victoria',
        estado: 'EN VIVO',
        pregunta: '¿Qué casillas definen el resultado?',
        metodologia: 'Priorización por impacto electoral',
        metodologias: ['Priorización por impacto electoral', 'Cobertura total de casillas clave'],
        acciones: [
          { texto: 'Meta de participación y votación', activa: true },
          { texto: 'Monitoreo en tiempo real', activa: true },
          { texto: 'Seguimiento de casillas clave', activa: false }
        ],
        url: 'casillas.html',
        destinoLabel: 'Casillas prioritarias'
      },
      {
        numero: '02',
        titulo: 'Casillas secundarias',
        estado: 'EN VIVO',
        pregunta: '¿Qué casillas consolidan el resultado?',
        metodologia: 'Casillas de cobertura y consolidación',
        metodologias: ['Casillas de cobertura y consolidación', 'Refuerzo ante baja afluencia'],
        acciones: [
          { texto: 'Asegurar participación objetivo', activa: true },
          { texto: 'Detección de riesgos de baja afluencia', activa: true },
          { texto: 'Estrategias de refuerzo territorial', activa: false }
        ],
        url: 'casillas.html',
        destinoLabel: 'Casillas secundarias'
      },
      {
        numero: '03',
        titulo: 'Logística',
        estado: 'EN VIVO',
        pregunta: '¿Cómo se coordina la operación en campo?',
        metodologia: 'Coordinación de recursos, materiales y operación',
        metodologias: ['Coordinación de recursos, materiales y operación', 'Centros de acopio y contingencias'],
        acciones: [
          { texto: 'Distribución operativa', activa: true },
          { texto: 'Abastecimiento y contingencias', activa: true },
          { texto: 'Rutas y centros de acopio', activa: false }
        ],
        url: 'dia-d.html#timeline-track',
        destinoLabel: 'Día D · Cronograma y logística'
      },
      {
        numero: '04',
        titulo: 'Movilización del día D',
        estado: 'EN VIVO',
        pregunta: '¿Cómo se ejecuta la movilización de votantes?',
        metodologia: 'Ejecución territorial de la movilización',
        metodologias: ['Ejecución territorial de la movilización', 'Control horario y seguimiento GPS'],
        acciones: [
          { texto: 'Traslados seguros y oportunos', activa: true },
          { texto: 'Puntos de reunión y horarios', activa: true },
          { texto: 'Seguimiento en tiempo real (GPS)', activa: false }
        ],
        url: 'ceField/index.html',
        destinoLabel: 'ceField · Movilización Día D'
      },
      {
        numero: '05',
        titulo: 'Estrategia de movilización',
        estado: 'EN VIVO',
        pregunta: '¿Cómo se activa la operación territorial?',
        metodologia: 'Diseño, coordinación y activación de la operación',
        metodologias: ['Diseño, coordinación y activación de la operación', 'Activación escalonada por horarios'],
        acciones: [
          { texto: 'Asignación de zonas y responsables', activa: true },
          { texto: 'Activación escalonada por horarios', activa: true },
          { texto: 'Control de asistencia y desempeño', activa: false }
        ],
        url: 'campana.html#card-operacion',
        destinoLabel: 'Estrategia territorial'
      },
      {
        numero: '06',
        titulo: 'Campaña y movilización para día D',
        estado: 'EN VIVO',
        pregunta: '¿Cómo se comunica la movilización?',
        metodologia: 'Comunicación y activación final para la participación',
        metodologias: ['Comunicación y activación final para la participación', 'Mensajería de última milla'],
        acciones: [
          { texto: 'Mensajes de última milla', activa: true },
          { texto: 'Activación en comunidades y colonias', activa: true },
          { texto: 'Coordinación con estructura territorial', activa: false }
        ],
        url: 'campana.html#card-coordinacion',
        destinoLabel: 'Coordinación final'
      },
      {
        numero: '07',
        titulo: 'Mapa Operativo del Día D',
        estado: 'EN VIVO',
        pregunta: '¿Cuál es el estatus territorial?',
        metodologia: 'Visualización territorial y priorización operativa',
        metodologias: ['Visualización territorial y priorización operativa', 'Semáforo de casillas en vivo'],
        acciones: [
          { texto: 'Alta prioridad', activa: true },
          { texto: 'Secundaria', activa: true },
          { texto: 'En riesgo / Incidencia', activa: false }
        ],
        url: 'mapa.html',
        destinoLabel: 'Mapa operativo'
      },
      {
        numero: '08',
        titulo: 'Meta por Casilla',
        estado: 'EN VIVO',
        pregunta: '¿Cuál es la meta de participación?',
        metodologia: 'Definición de metas por tipo de casilla',
        metodologias: ['Definición de metas por tipo de casilla', 'Umbrales de participación y voto'],
        acciones: [
          { texto: 'Tipo: Prioritaria', valor: '≥68% · ≥55%', activa: true },
          { texto: 'Tipo: Secundaria', valor: '≥58% · ≥50%', activa: true },
          { texto: 'Meta total', valor: '≥63.4% · ≥52%', activa: false }
        ],
        url: 'meta.html',
        destinoLabel: 'Metas por casilla'
      },
      {
        numero: '09',
        titulo: 'Avance Operativo',
        estado: 'EN VIVO',
        pregunta: '¿Cuál es el avance en tiempo real?',
        metodologia: 'Seguimiento operativo en campo',
        metodologias: ['Seguimiento operativo en campo', 'Instalación y cobertura de rutas'],
        acciones: [
          { texto: 'Instalación de casillas', activa: true },
          { texto: 'Distribución de material', activa: true },
          { texto: 'Cobertura de rutas', activa: false }
        ],
        url: 'ceField/index.html',
        destinoLabel: 'ceField · Cobertura y avance'
      },
      {
        numero: '10',
        titulo: 'Avance a la Meta',
        estado: 'EN VIVO',
        pregunta: '¿Qué tan cerca estamos de la meta?',
        metodologia: 'Medición del avance vs. meta',
        metodologias: ['Medición del avance vs. meta', 'Seguimiento horario de corte'],
        acciones: [
          { texto: 'Meta de victoria', valor: '≥ 52.0%', activa: true },
          { texto: 'Participación actual', valor: '63.1%', activa: true },
          { texto: 'Consolidación', valor: '92%', activa: false }
        ],
        url: 'decision.html',
        anchor: 'dec-kpis',
        destinoLabel: 'Meta y brecha'
      },
      {
        numero: '11',
        titulo: 'KPIs Estratégicos del Día D',
        estado: 'EN VIVO',
        pregunta: '¿Cuáles son los indicadores clave?',
        metodologia: 'Medición y control de KPIs operativos',
        metodologias: ['Medición y control de KPIs operativos', 'Panel ejecutivo de jornada'],
        acciones: [
          { texto: 'Participación', valor: '63.1%', activa: true },
          { texto: 'Votación', valor: '52.8%', activa: true },
          { texto: 'Casillas instaladas', valor: '176,021', activa: false }
        ],
        url: 'dia-d.html',
        destinoLabel: 'KPIs Día D'
      },
      {
        numero: '12',
        titulo: 'Alertas y Situaciones Críticas',
        estado: 'EN VIVO',
        pregunta: '¿Qué riesgos requieren atención?',
        metodologia: 'Monitoreo y gestión de alertas con IA',
        metodologias: ['Monitoreo y gestión de alertas con IA', 'Escalamiento inmediato en jornada'],
        acciones: [
          { texto: 'Crítica: 12 casillas sin instalación', activa: true },
          { texto: 'Alta: 87 casillas con baja afluencia', activa: true },
          { texto: 'Media: 132 zonas con riesgo', activa: false }
        ],
        url: 'dia-d.html#lista-alertas',
        destinoLabel: 'Alertas críticas Día D'
      },
      {
        numero: '13',
        titulo: 'Proyección de Cierre',
        estado: 'EN VIVO',
        pregunta: '¿Cuál es la proyección de resultado?',
        metodologia: 'Simulación de escenarios con IA',
        metodologias: ['Simulación de escenarios con IA', 'Conteo rápido y bandas de confianza'],
        acciones: [
          { texto: 'Proyección de victoria', valor: '52.8%', activa: true },
          { texto: 'Escenario optimista', valor: '≥ 53.0%', activa: true },
          { texto: 'Escenario conservador', valor: '≥ 51.5%', activa: false }
        ],
        url: 'prediccion.html',
        destinoLabel: 'Proyección y cierre'
      },
      {
        numero: '14',
        titulo: 'Flujo Operativo del Día D',
        estado: 'EN VIVO',
        pregunta: '¿Cómo se gestiona el flujo operativo?',
        metodologia: 'Monitoreo, detección y respuesta operativa',
        metodologias: ['Monitoreo, detección y respuesta operativa', 'Protocolo de respuesta en tiempo real'],
        acciones: [
          { texto: 'Monitorear y participación', activa: true },
          { texto: 'Detectar riesgos e incidencias', activa: true },
          { texto: 'Movilizar personas y recursos', activa: false }
        ],
        url: 'mando.html#lista-recomendaciones',
        destinoLabel: 'Flujo operativo'
      },
      {
        numero: '15',
        titulo: 'Consolidación de Resultados',
        estado: 'EN VIVO',
        pregunta: '¿Cómo se consolida el resultado?',
        metodologia: 'Integración y validación de la información',
        metodologias: ['Integración y validación de la información', 'Validación de actas y reporte final'],
        acciones: [
          { texto: 'Ajustar estrategia (tiempo real)', activa: true },
          { texto: 'Consolidar resultados', activa: true },
          { texto: 'Generar reporte final', activa: false }
        ],
        url: 'historico.html',
        destinoLabel: 'Resultados y consolidación'
      }
    ]
  },
  {
    id: 'sala-inteligencia',
    numero: '09',
    coordinacion: 'Coordinación',
    titulo: 'Sala de Inteligencia',
    resumen: 'Inteligencia ejecutiva, diagnóstica, causal, social, predictiva, prescriptiva, de riesgos y alertas, agentes especializados y automatización inteligente.',
    tema: 'lima',
    estado: 'EN VIVO',
    disponible: true,
    modulos: [
      {
        numero: '01',
        titulo: 'Inteligencia Ejecutiva',
        estado: 'EN VIVO',
        pregunta: '¿Qué está sucediendo?',
        metodologia: 'Análisis en tiempo real de datos operativos',
        metodologias: ['Análisis en tiempo real de datos operativos', 'Tablero ejecutivo de mando'],
        acciones: [
          { texto: 'Monitoreo continuo', activa: true },
          { texto: 'Detección de tendencias', activa: true },
          { texto: 'Visualización de resultados', activa: false }
        ],
        url: 'mando.html#mapa-ejecutivo',
        destinoLabel: 'Centro de Mando'
      },
      {
        numero: '02',
        titulo: 'Inteligencia Diagnóstica',
        estado: 'EN VIVO',
        pregunta: '¿Por qué está sucediendo?',
        metodologia: 'Análisis de correlación y segmentación de datos',
        metodologias: ['Análisis de correlación y segmentación de datos', 'Diagnóstico multivariado'],
        acciones: [
          { texto: 'Identificación de causas', activa: true },
          { texto: 'Análisis de relaciones', activa: true },
          { texto: 'Explicación de comportamientos', activa: false }
        ],
        url: 'matriz.html',
        destinoLabel: 'Diagnóstico y matriz'
      },
      {
        numero: '03',
        titulo: 'Inteligencia Causal',
        estado: 'EN VIVO',
        pregunta: '¿Qué evidencia sustenta las causas?',
        metodologia: 'Trazabilidad y análisis de evidencia',
        metodologias: ['Trazabilidad y análisis de evidencia', 'Validación forense de hipótesis'],
        acciones: [
          { texto: 'Validación de evidencias', activa: true },
          { texto: 'Validación de hipótesis', activa: true },
          { texto: 'Sustento confiable de causas', activa: false }
        ],
        url: 'forensia.html',
        destinoLabel: 'Forensia y evidencia'
      },
      {
        numero: '04',
        titulo: 'Inteligencia Social',
        estado: 'EN VIVO',
        pregunta: '¿Qué problemas públicos se están documentando?',
        metodologia: 'Análisis de fuentes públicas y escucha digital',
        metodologias: ['Análisis de fuentes públicas y escucha digital', 'Clasificación de narrativas y temas'],
        acciones: [
          { texto: 'Monitoreo de conversación', activa: true },
          { texto: 'Clasificación de temas', activa: true },
          { texto: 'Detección de problemáticas', activa: false }
        ],
        url: 'ceDiscuss/index.html#/monitoreo',
        external: true,
        destinoLabel: 'ceDiscuss · Inteligencia Social'
      },
      {
        numero: '05',
        titulo: 'Inteligencia Predictiva',
        estado: 'EN VIVO',
        pregunta: '¿Qué escenarios operativos podrían ocurrir?',
        metodologia: 'Modelado predictivo y análisis de escenarios',
        metodologias: ['Modelado predictivo y análisis de escenarios', 'Proyección estadística electoral'],
        acciones: [
          { texto: 'Proyección de escenarios', activa: true },
          { texto: 'Estimación de impactos', activa: true },
          { texto: 'Anticipación de resultados', activa: false }
        ],
        url: 'prediccion.html',
        destinoLabel: 'Predicción'
      },
      {
        numero: '06',
        titulo: 'Inteligencia Prescriptiva',
        estado: 'EN VIVO',
        pregunta: '¿Qué alternativas existen?',
        metodologia: 'Evaluación y priorización de alternativas',
        metodologias: ['Evaluación y priorización de alternativas', 'Motor de recomendación estratégica'],
        acciones: [
          { texto: 'Generación de opciones', activa: true },
          { texto: 'Análisis de factibilidad', activa: true },
          { texto: 'Recomendación de acciones', activa: false }
        ],
        url: 'decision.html',
        anchor: 'dec-interv',
        destinoLabel: 'Centro de decisión'
      },
      {
        numero: '07',
        titulo: 'Inteligencia de Riesgos',
        estado: 'EN VIVO',
        pregunta: '¿Qué podría afectar la continuidad?',
        metodologia: 'Análisis de riesgos y evaluación de impacto',
        metodologias: ['Análisis de riesgos y evaluación de impacto', 'Grafo de vulnerabilidades'],
        acciones: [
          { texto: 'Identificación de amenazas', activa: true },
          { texto: 'Valoración de probabilidad', activa: true },
          { texto: 'Priorización de riesgos', activa: false }
        ],
        url: 'riesgos.html#ce-grafo-conocimiento-box',
        destinoLabel: 'Grafo y riesgos'
      },
      {
        numero: '08',
        titulo: 'Inteligencia de Alertas',
        estado: 'EN VIVO',
        pregunta: '¿Qué requiere atención inmediata?',
        metodologia: 'Monitoreo en tiempo real y reglas de alerta',
        metodologias: ['Monitoreo en tiempo real y reglas de alerta', 'Escalamiento automático'],
        acciones: [
          { texto: 'Detección de eventos críticos', activa: true },
          { texto: 'Notificación inmediata', activa: true },
          { texto: 'Escalamiento automatizado', activa: false }
        ],
        url: 'alertas.html#alertas-live-grid',
        destinoLabel: 'Tablero de alertas'
      },
      {
        numero: '09',
        titulo: 'Agentes Especializados',
        estado: 'EN VIVO',
        pregunta: '¿Qué tareas documentales pueden asistirse?',
        metodologia: 'Clasificación automatizada por especialización',
        metodologias: ['Clasificación automatizada por especialización', 'Síntesis y grafo de conocimiento'],
        acciones: [
          { texto: 'Búsqueda y síntesis documental', activa: true },
          { texto: 'Clasificación automática', activa: true },
          { texto: 'Asistencia en elaboración', activa: false }
        ],
        url: 'conocimiento.html#ce-grafo-conocimiento-box',
        destinoLabel: 'Red de agentes y grafo'
      },
      {
        numero: '10',
        titulo: 'Automatización Inteligente',
        estado: 'EN VIVO',
        pregunta: '¿Qué procesos administrativos pueden automatizarse?',
        metodologia: 'Ejecución de flujos y orquestación de tareas',
        metodologias: ['Ejecución de flujos y orquestación de tareas', 'Pipelines y seguimiento operativo'],
        acciones: [
          { texto: 'Diseño de flujos automatizados', activa: true },
          { texto: 'Ejecución de tareas repetitivas', activa: true },
          { texto: 'Control y seguimiento de procesos', activa: false }
        ],
        url: 'alertas.html#live-agents-feed',
        destinoLabel: 'Monitor de agentes en vivo'
      }
    ]
  },
  {
    id: 'war-room-crisis',
    numero: '10',
    coordinacion: 'Coordinación',
    titulo: 'Sala de War Room y Crisis',
    resumen: 'Coordinación estratégica de incidentes, comunicación de crisis, respuesta de emergencias 24/7, investigación de causa raíz y reputación e integridad.',
    tema: 'naranja',
    estado: 'EN VIVO',
    disponible: true,
    modulos: [
      {
        numero: '01',
        titulo: '91. War Room',
        subtitulo: '(Sala de Coordinación Estratégica)',
        estado: 'EN VIVO',
        pregunta: 'Coordinación y control de incidentes',
        metricas: [
          { label: 'Incidentes', valor: '468' },
          { label: 'Activos', valor: '38' },
          { label: 'Contención', valor: '96%' }
        ],
        metodologia: 'Incident Command System (ICS).',
        metodologias: ['Incident Command System (ICS).', 'Comando unificado de crisis'],
        acciones: [
          { texto: 'Clasificación de incidentes.', activa: true },
          { texto: 'Coordinación multisectorial.', activa: true },
          { texto: 'Registro y trazabilidad de decisiones.', activa: true },
          { texto: 'Escalamiento y cierre.', activa: false }
        ],
        url: 'mando.html#mapa-ejecutivo',
        destinoLabel: 'Centro de Mando · War Room'
      },
      {
        numero: '02',
        titulo: '92. Sala de Comunicación de Crisis',
        subtitulo: '(Crisis Communication Room)',
        estado: 'EN VIVO',
        pregunta: 'Comunicación oportuna y verificada',
        metricas: [
          { label: 'Comunicados', valor: '142' },
          { label: 'Verificados', valor: '98%' },
          { label: 'Tiempo prom.', valor: '8 min' }
        ],
        metodologia: 'WHO RCCE, SCCT.',
        metodologias: ['WHO RCCE, SCCT.', 'Protocolo de vocería verificada'],
        acciones: [
          { texto: 'Información clara y verificada.', activa: true },
          { texto: 'Reconocimiento de incertidumbre.', activa: true },
          { texto: 'Rectificaciones oportunas.', activa: true },
          { texto: 'Mensajes por canal y audiencias.', activa: false }
        ],
        url: 'discursos.html#disc-form',
        destinoLabel: 'Comunicación y discursos'
      },
      {
        numero: '03',
        titulo: '93. Sala de Respuesta de Emergencias',
        subtitulo: '(Emergency Response Room)',
        estado: 'EN VIVO',
        pregunta: 'Coordinación y atención inmediata',
        metricas: [
          { label: 'Emergencias', valor: '62' },
          { label: 'Atendidas', valor: '100%' },
          { label: 'Operación', valor: '24/7' }
        ],
        metodologia: 'Incident Management.',
        metodologias: ['Incident Management.', 'Continuidad operativa 24/7'],
        acciones: [
          { texto: 'Coordinación con servicios de emergencia.', activa: true },
          { texto: 'Protección de personas.', activa: true },
          { texto: 'Continuidad operativa.', activa: true },
          { texto: 'Gestión de recursos críticos.', activa: false }
        ],
        url: 'alertas.html#alertas-live-grid',
        destinoLabel: 'Alertas y emergencias'
      },
      {
        numero: '04',
        titulo: '94. Sala de Investigación de Incidentes',
        subtitulo: '(Incident Investigation Room)',
        estado: 'EN VIVO',
        pregunta: 'Análisis de causa y acciones correctivas',
        metricas: [
          { label: 'Investigaciones', valor: '38' },
          { label: 'Con evidencia', valor: '100%' },
          { label: 'Cierre', valor: '96%' }
        ],
        metodologia: 'Root Cause Analysis (RCA).',
        metodologias: ['Root Cause Analysis (RCA).', 'Cadena de custodia y evidencia'],
        acciones: [
          { texto: 'Preservación de evidencias.', activa: true },
          { texto: 'Análisis causal (causa raíz).', activa: true },
          { texto: 'Investigaciones técnicas y de gestión.', activa: true },
          { texto: 'Acciones correctivas y preventivas.', activa: false }
        ],
        url: 'forensia.html',
        destinoLabel: 'Forensia e investigación'
      },
      {
        numero: '05',
        titulo: '95. Sala de Reputación e Integridad',
        subtitulo: '(Reputation & Integrity Room)',
        estado: 'EN VIVO',
        pregunta: 'Confianza, rendición de cuentas y credibilidad',
        metricas: [
          { label: 'Solicitudes', valor: '1,326' },
          { label: 'Atendidas', valor: '94%' },
          { label: 'Percepción', valor: '+14 pp' }
        ],
        metodologia: 'Accountability (Rendición de cuentas).',
        metodologias: ['Accountability (Rendición de cuentas).', 'Monitoreo de confianza y hechos'],
        acciones: [
          { texto: 'Atención de reclamaciones.', activa: true },
          { texto: 'Correcciones públicas.', activa: true },
          { texto: 'Documentación de hechos.', activa: true },
          { texto: 'Monitoreo de percepción y confianza.', activa: false }
        ],
        url: 'riesgos.html#auditoria',
        destinoLabel: 'Riesgos, reputación y auditoría'
      }
    ]
  },
  {
    id: 'datos-nube',
    numero: '11',
    coordinacion: 'Coordinación',
    titulo: 'Sala de Datos y Nube',
    resumen: 'Comando de IA, gobierno y arquitectura de datos, operación de red 24/7, automatización, conocimiento, simulación, IA responsable, nube privada, estándares ISO y capacidad GPU.',
    tema: 'azul',
    estado: 'EN VIVO',
    disponible: true,
    modulos: [
      {
        numero: '01',
        titulo: 'Sala de Comando de IA',
        estado: 'EN VIVO',
        metricas: [
          { label: 'Modelos', valor: '32' },
          { label: 'Agentes', valor: '216' },
          { label: 'Operativos', valor: '98%' }
        ],
        metodologia: 'Gobierno y operación de IA',
        metodologias: ['Gobierno y operación de IA', 'Supervisión humana (HITL)'],
        acciones: [
          { texto: 'Gobierno de IA y lineamientos', activa: true },
          { texto: 'Agentes documentales', activa: true },
          { texto: 'Supervisión humana (HITL)', activa: false }
        ],
        url: 'conocimiento.html#ce-grafo-conocimiento-box',
        destinoLabel: 'Red de Agentes IA'
      },
      {
        numero: '02',
        titulo: 'Gobierno de Datos',
        estado: 'EN VIVO',
        metricas: [
          { label: 'Registros', valor: '12.8 M' },
          { label: 'Calidad', valor: '98%' },
          { label: 'Trazabilidad', valor: '100%' }
        ],
        metodologia: 'ISO 42001 (Gestión de IA)',
        metodologias: ['ISO 42001 (Gestión de IA)', 'Linaje y glosario maestro'],
        acciones: [
          { texto: 'Catálogo y glosario de datos', activa: true },
          { texto: 'Calidad y normalización', activa: true },
          { texto: 'Linaje y trazabilidad', activa: true }
        ],
        url: 'fuentes.html',
        destinoLabel: 'Gobierno y fuentes'
      },
      {
        numero: '03',
        titulo: 'Sala Nacional de Datos',
        estado: 'EN VIVO',
        metricas: [
          { label: 'Fuentes', valor: '148' },
          { label: 'APIs', valor: '42' },
          { label: 'Integración', valor: '99%' }
        ],
        metodologia: 'Arquitectura de Datos',
        metodologias: ['Arquitectura de Datos', 'Repositorios y APIs seguras'],
        acciones: [
          { texto: 'Integración de fuentes autorizadas', activa: true },
          { texto: 'APIs seguras y estandarizadas', activa: true },
          { texto: 'Repositorios centralizados', activa: false }
        ],
        url: 'matriz.html',
        destinoLabel: 'Data Lake · 28 Hojas'
      },
      {
        numero: '04',
        titulo: 'Centro de Operación de Red',
        estado: 'EN VIVO',
        metricas: [
          { label: 'Disponibilidad', valor: '99.98%' },
          { label: 'Latencia', valor: '42 ms' },
          { label: 'Operación', valor: '24/7' }
        ],
        metodologia: 'ITIL (Gestión de servicios TI)',
        metodologias: ['ITIL (Gestión de servicios TI)', 'Monitoreo NOC 24/7'],
        acciones: [
          { texto: 'Monitoreo proactivo 24/7', activa: true },
          { texto: 'Gestión de incidentes y cambios', activa: true },
          { texto: 'Continuidad operativa', activa: true }
        ],
        url: 'alertas.html#live-agents-feed',
        destinoLabel: 'Salud del sistema y red'
      },
      {
        numero: '05',
        titulo: 'Automatización',
        estado: 'EN VIVO',
        metricas: [
          { label: 'Procesos', valor: '128' },
          { label: 'Automatizados', valor: '86%' },
          { label: 'Tiempo', valor: '-42%' }
        ],
        metodologia: 'BPM, RPA',
        metodologias: ['BPM, RPA', 'Flujos y validación OCR'],
        acciones: [
          { texto: 'Automatización administrativa', activa: true },
          { texto: 'Flujos de aprobación y control', activa: true },
          { texto: 'Validación documental (OCR)', activa: false }
        ],
        url: 'decision.html',
        anchor: 'dec-tareas',
        destinoLabel: 'Flujos y bitácora'
      },
      {
        numero: '06',
        titulo: 'Gestión del Conocimiento',
        estado: 'EN VIVO',
        metricas: [
          { label: 'Documentos', valor: '256 K' },
          { label: 'Consulta exitosa', valor: '92%' },
          { label: 'Satisfacción', valor: '4.8/5' }
        ],
        metodologia: 'Knowledge Management',
        metodologias: ['Knowledge Management', 'Repositorio con citas y referencias'],
        acciones: [
          { texto: 'Asistente institucional con IA', activa: true },
          { texto: 'Repositorio documental seguro', activa: true },
          { texto: 'Consultas con referencias', activa: false }
        ],
        url: 'conocimiento.html',
        destinoLabel: 'Base de conocimiento'
      },
      {
        numero: '07',
        titulo: 'Simulación',
        estado: 'EN VIVO',
        metricas: [
          { label: 'Modelos', valor: '24' },
          { label: 'Escenarios', valor: '120' },
          { label: 'Precisión', valor: '96%' }
        ],
        metodologia: 'Gemelos digitales, Monte Carlo',
        metodologias: ['Gemelos digitales, Monte Carlo', 'Escenarios de infraestructura y riesgo'],
        acciones: [
          { texto: 'Simulación de recursos y costos', activa: true },
          { texto: 'Escenarios de infraestructura', activa: true },
          { texto: 'Análisis de contingencias y riesgos', activa: false }
        ],
        url: 'decisiones.html#tabla-escenarios',
        destinoLabel: 'Simulación de escenarios'
      },
      {
        numero: '08',
        titulo: 'IA Responsable',
        estado: 'EN VIVO',
        metricas: [
          { label: 'Evaluaciones', valor: '100%' },
          { label: 'Incidentes', valor: '0' },
          { label: 'Cumplimiento', valor: '98%' }
        ],
        metodologia: 'AI Risk Management',
        metodologias: ['AI Risk Management', 'Auditoría de ética y sesgos'],
        acciones: [
          { texto: 'Evaluación de riesgos de IA', activa: true },
          { texto: 'Ética, transparencia y sesgos', activa: true },
          { texto: 'Privacidad y protección de datos', activa: true }
        ],
        url: 'riesgos.html#auditoria',
        destinoLabel: 'Auditoría y ética IA'
      },
      {
        numero: '09',
        titulo: 'Infraestructura y Nube',
        estado: 'EN VIVO',
        metricas: [
          { label: 'Centros', valor: '30' },
          { label: 'Desempeño', valor: 'Alto' },
          { label: 'Disponibilidad', valor: '99.98%' }
        ],
        metodologia: 'Nube privada (FLA)',
        metodologias: ['Nube privada (FLA)', 'Edge distribuido y DRP'],
        acciones: [
          { texto: 'Edge en 30 centros de datos', activa: true },
          { texto: 'Escalabilidad y seguridad', activa: true },
          { texto: 'Respaldo y recuperación (DRP)', activa: false }
        ],
        url: 'roles.html',
        destinoLabel: 'Infraestructura y seguridad'
      },
      {
        numero: '10',
        titulo: 'Flujo Integral de Datos e IA',
        estado: 'EN VIVO',
        flujo: ['Fuentes', 'Ingesta', 'Gobierno', 'IA analítica', 'Simulación', 'Operación'],
        metodologia: 'Integración de datos e IA',
        metodologias: ['Integración de datos e IA', 'Pipeline extremo a extremo'],
        acciones: [],
        url: 'mando.html#seccion-trazabilidad',
        destinoLabel: 'Trazabilidad de capas'
      },
      {
        numero: '11',
        titulo: 'Estándares y Cumplimiento',
        estado: 'EN VIVO',
        certificaciones: [
          { codigo: 'ISO 42001', nombre: 'IA responsable' },
          { codigo: 'ISO 27001', nombre: 'Seguridad de la información' },
          { codigo: 'ISO 27017', nombre: 'Seguridad en la nube' },
          { codigo: 'ISO 27018', nombre: 'Datos personales en la nube' },
          { codigo: 'ISO 27034', nombre: 'Seguridad de aplicaciones' },
          { codigo: 'ISO 27032', nombre: 'Ciberseguridad' }
        ],
        acciones: [],
        url: 'roles.html',
        destinoLabel: 'Cumplimiento RBAC / ISO'
      },
      {
        numero: '12',
        titulo: 'KPIs e Impacto',
        estado: 'EN VIVO',
        barras: [
          { label: 'Disponibilidad', valor: '99.98%', pct: 99 },
          { label: 'Procesos automatizados', valor: '86%', pct: 86 },
          { label: 'Calidad de datos', valor: '98%', pct: 98 },
          { label: 'Tiempo de respuesta', valor: '-42%', pct: 68 },
          { label: 'Simulación de propuestas', valor: '96%', pct: 96 },
          { label: 'Cumplimiento normativo', valor: '98%', pct: 98 }
        ],
        acciones: [],
        url: 'meta.html',
        destinoLabel: 'KPIs e impacto'
      },
      {
        numero: '13',
        titulo: 'Fuentes de Datos',
        estado: 'EN VIVO',
        metricas: [
          { label: 'Total de fuentes', valor: '148' },
          { label: 'Sistemas', valor: '32' },
          { label: 'Dominios', valor: '12' }
        ],
        metodologia: 'Integración y catalogación',
        metodologias: ['Integración y catalogación', 'Control de acceso y calidad'],
        acciones: [
          { texto: 'Identificación y registro de fuentes', activa: true },
          { texto: 'Actualización y calidad de datos', activa: true },
          { texto: 'Control de acceso y uso', activa: false }
        ],
        url: 'fuentes.html',
        destinoLabel: 'Catálogo de fuentes'
      },
      {
        numero: '14',
        titulo: 'Modelos de IA',
        estado: 'EN VIVO',
        metricas: [
          { label: 'Modelos', valor: '32' },
          { label: 'En producción', valor: '28' },
          { label: 'Precisión', valor: '96%' }
        ],
        metodologia: 'Ciclo de vida de modelos',
        metodologias: ['Ciclo de vida de modelos', 'MLOps y monitoreo de deriva'],
        acciones: [
          { texto: 'Desarrollo y entrenamiento', activa: true },
          { texto: 'Evaluación y validación', activa: true },
          { texto: 'Monitoreo de desempeño', activa: true }
        ],
        url: 'prediccion.html',
        destinoLabel: 'Modelos en producción'
      },
      {
        numero: '15',
        titulo: 'Capacidad de Cómputo',
        estado: 'EN VIVO',
        metricas: [
          { label: 'GPU', valor: '23,000' },
          { label: 'Escalabilidad', valor: 'Alta' },
          { label: 'Utilización', valor: '78%' }
        ],
        metodologia: 'Infraestructura de alto desempeño',
        metodologias: ['Infraestructura de alto desempeño', 'Clúster GPU elástico'],
        acciones: [
          { texto: 'Gestión de capacidad (GPU)', activa: true },
          { texto: 'Escalamiento bajo demanda', activa: true },
          { texto: 'Optimización de recursos', activa: false }
        ],
        url: 'roles.html',
        destinoLabel: 'Infraestructura y monitoreo'
      }
    ]
  },
  {
    id: 'inteligencia-candidato',
    numero: '12',
    coordinacion: 'Candidato',
    titulo: 'Inteligencia de Candidato',
    resumen: 'Inteligencia ejecutiva, copiloto IA, clima social, medios, discursos, plan de gobierno, agenda, KPIs estratégicos, prioridades y flujo ejecutivo de decisión.',
    tema: 'rojo',
    estado: 'EN VIVO',
    disponible: true,
    modulos: [
      {
        numero: '01',
        titulo: 'Inteligencia Ejecutiva',
        estado: 'EN VIVO',
        filas: [
          { label: 'Índice de contexto', valor: '76/100' },
          { label: 'Riesgo político', valor: 'Bajo' },
          { label: 'Oportunidades', valor: '5' },
          { label: 'Focos del día', valor: '3' }
        ],
        semaforo: { label: 'Semáforo general', estado: 'Estable' },
        metodologiaTexto: 'Análisis integrado de datos políticos, sociales y mediáticos en tiempo real.',
        estrategias: [
          'Priorizar 3 temas de mayor impacto.',
          'Aprovechar oportunidades de agenda.',
          'Anticipar riesgos y escenarios.'
        ],
        acciones: [],
        url: 'mando.html#mun-prediccion-grid',
        destinoLabel: 'Centro de Mando Ejecutivo'
      },
      {
        numero: '02',
        titulo: 'Copiloto Ejecutivo',
        estado: 'EN VIVO',
        filas: [
          { label: 'Consultas hoy', valor: '28' },
          { label: 'Briefs generados', valor: '6' },
          { label: 'Recomendaciones', valor: '4' },
          { label: 'Preguntas clave', valor: '5' }
        ],
        metodologiaTexto: 'IA entrenada con datos de campaña, contexto territorial y objetivos estratégicos.',
        estrategias: [
          'Realizar consultas estratégicas en tiempo real.',
          'Solicitar briefs antes de cada evento.',
          'Evaluar recomendaciones y preguntas clave.'
        ],
        acciones: [],
        url: 'ceMobile-app/index.html?tab=agente',
        destinoLabel: 'ceMobile · Copiloto IA'
      },
      {
        numero: '03',
        titulo: 'Clima Social',
        estado: 'EN VIVO',
        filas: [
          { label: 'Sentimiento positivo', valor: '52%', sub: '+5 pp' },
          { label: 'Sentimiento neutro', valor: '23%' },
          { label: 'Sentimiento negativo', valor: '25%', sub: '-5 pp' },
          { label: 'Temas emergentes', valor: '3' }
        ],
        metodologiaTexto: 'Análisis de redes sociales, medios digitales y temas de conversación (NLP).',
        estrategias: [
          'Capitalizar temas de percepción positiva.',
          'Atender preocupaciones en crecimiento.',
          'Incorporar temas emergentes en la agenda.'
        ],
        acciones: [],
        url: 'ceNetwork/index.html',
        external: true,
        destinoLabel: 'ceNetwork · Clima Social'
      },
      {
        numero: '04',
        titulo: 'Medios',
        estado: 'EN VIVO',
        filas: [
          { label: 'Menciones totales', valor: '4,320', sub: '+12%' },
          { label: 'Cobertura (notas)', valor: '876' },
          { label: 'Tono positivo', valor: '58%' },
          { label: 'Tendencia de cobertura', valor: 'Al alza' }
        ],
        metodologiaTexto: 'Monitoreo 24/7 de medios (TV, radio, prensa y digitales), clasificación de tono y análisis de tendencias.',
        estrategias: [
          'Aprovechar ventanas de alta cobertura.',
          'Proponer temas y vocerías estratégicas.',
          'Corregir narrativa y cobertura negativa.'
        ],
        acciones: [],
        url: 'medios.html#emisoras-preset',
        destinoLabel: 'MonitorSol · Medios'
      },
      {
        numero: '05',
        titulo: 'Discursos',
        estado: 'EN VIVO',
        filas: [
          { label: 'Discursos en preparación', valor: '3' },
          { label: 'Mensajes clave activos', valor: '5' },
          { label: 'Validación factual', valor: '100%' },
          { label: 'Alineación temática', valor: '94%' }
        ],
        metodologiaTexto: 'Modelos de IA y curaduría de audiencias y coherencia narrativa.',
        estrategias: [
          'Ajustar mensajes por audiencia y territorio.',
          'Validar datos y cifras antes de cada discurso.',
          'Mantener consistencia narrativa de campaña.'
        ],
        acciones: [],
        url: 'discursos.html#disc-form',
        destinoLabel: 'Sala de Discursos'
      },
      {
        numero: '06',
        titulo: 'Plan de Gobierno',
        estado: 'EN VIVO',
        filas: [
          { label: 'Propuestas priorizadas', valor: '10' },
          { label: 'Viabilidad promedio', valor: '82%' },
          { label: 'Avance de diseño', valor: '68%' },
          { label: 'Agendas clave', valor: '4' }
        ],
        barras: [
          { label: 'Economía', valor: '85%', pct: 85 },
          { label: 'Seguridad', valor: '78%', pct: 78 },
          { label: 'Salud', valor: '72%', pct: 72 },
          { label: 'Educación', valor: '70%', pct: 70 }
        ],
        metodologiaTexto: 'Análisis técnico, de viabilidad, impacto y alineación con necesidades ciudadanas.',
        estrategias: [
          'Avanzar en el diseño de propuestas clave.',
          'Consolidar recursos y viabilidad.',
          'Vincular el plan con las principales demandas.'
        ],
        acciones: [],
        url: 'decision.html',
        anchor: 'dec-escenarios',
        destinoLabel: 'Plan y escenarios'
      },
      {
        numero: '07',
        titulo: 'Agenda',
        estado: 'EN VIVO',
        filas: [
          { label: 'Eventos del día', valor: '7' },
          { label: 'Reuniones clave', valor: '4' },
          { label: 'Traslados', valor: '2' },
          { label: 'Puntualidad', valor: '96%' }
        ],
        calendario: {
          titulo: 'Hoy',
          dias: [
            { dow: 'L', num: '20' },
            { dow: 'M', num: '21' },
            { dow: 'X', num: '22' },
            { dow: 'J', num: '23', activo: true },
            { dow: 'V', num: '24' },
            { dow: 'S', num: '25' },
            { dow: 'D', num: '26' }
          ]
        },
        metodologiaTexto: 'Gestión integral de agenda, logística, tiempos y coordinación en tiempo real.',
        estrategias: [
          'Confirmar y blindar eventos clave del día.',
          'Optimizar traslados y tiempos.',
          'Asegurar organización y materiales por evento.'
        ],
        acciones: [],
        url: 'ceMobile-app/index.html?tab=mia',
        destinoLabel: 'ceMobile · Mi Día / Agenda'
      },
      {
        numero: '08',
        titulo: 'KPIs Estratégicos del Candidato',
        estado: 'EN VIVO',
        filas: [
          { label: 'Agenda del día', valor: '7 eventos', sub: '85% cumplido' },
          { label: 'Compromisos', valor: '48', sub: '+6 esta semana' },
          { label: 'Alertas críticas', valor: '3', sub: '-2 vs. ayer' },
          { label: 'Aprobación narrativa', valor: '56%', sub: '+4 pp / 7 días' },
          { label: 'Entidades críticas', valor: '32', sub: '100% del país' }
        ],
        metodologiaTexto: 'Monitoreo ejecutivo en tiempo real.',
        acciones: [],
        url: 'meta.html',
        destinoLabel: 'KPIs y metas'
      },
      {
        numero: '09',
        titulo: 'Prioridades y Estado Ejecutivo',
        estado: 'EN VIVO',
        filas: [
          { label: 'Estado general', valor: 'Estable' },
          { label: 'Prioridades activas', valor: '3' },
          { label: 'Oportunidades activas', valor: '5' },
          { label: 'Compromisos activos', valor: '48' },
          { label: 'Narrativa favorable', valor: '56%' }
        ],
        estrategiasTitulo: 'Enfoque inmediato',
        estrategias: ['Narrativa', 'Agenda', 'Cobertura', 'Clima social'],
        acciones: [],
        url: 'candidaturas.html',
        destinoLabel: 'Tablero de candidato'
      },
      {
        numero: '10',
        titulo: 'Flujo de Trabajo Ejecutivo',
        estado: 'EN VIVO',
        pasos: [
          { titulo: 'Escuchar', desc: 'captar la voz ciudadana y el entorno.' },
          { titulo: 'Analizar', desc: 'convertir datos en información estratégica.' },
          { titulo: 'Decidir', desc: 'elegir la mejor ruta con evidencia.' },
          { titulo: 'Actuar', desc: 'ejecutar en territorio.' },
          { titulo: 'Medir', desc: 'evaluar resultados.' },
          { titulo: 'Ajustar', desc: 'corregir, optimizar y volver a impulsar.' }
        ],
        acciones: [],
        url: 'decision.html',
        anchor: 'dec-demo-banner',
        destinoLabel: 'Ciclo de decisión ejecutivo'
      }
    ]
  },
];
