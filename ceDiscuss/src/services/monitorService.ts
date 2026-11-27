import type { Urgency, VoiceCategory } from '../types';

export type SourceKind = 'medio' | 'red-social' | 'radio';
export type MediaKind = 'texto' | 'foto' | 'video' | 'audio';
export type MonitorTopic = Exclude<VoiceCategory, 'otro'>;
export type RegionId = 'noroeste' | 'noreste' | 'occidente' | 'centro' | 'sur';

export interface RegionDef {
  id: RegionId;
  name: string;
  states: string[];
}

export const REGIONS: RegionDef[] = [
  { id: 'noroeste', name: 'Noroeste', states: ['02', '03', '08', '10', '25', '26'] },
  { id: 'noreste', name: 'Noreste', states: ['05', '19', '24', '28', '32'] },
  { id: 'occidente', name: 'Occidente y Bajío', states: ['01', '06', '11', '14', '16', '18', '22'] },
  { id: 'centro', name: 'Centro', states: ['09', '13', '15', '17', '21', '29'] },
  { id: 'sur', name: 'Sur y Sureste', states: ['04', '07', '12', '20', '23', '27', '30', '31'] },
];

export const stateRegion = (stateId: string): RegionId =>
  REGIONS.find((r) => r.states.includes(stateId))?.id ?? 'centro';

export interface MonitorMention {
  id: string;
  isExample: boolean;
  sourceKind: SourceKind;
  sourceName: string;
  sourceUrl: string;
  mediaKind: MediaKind;
  stateId: string;
  municipalityId: string;
  regionId: RegionId;
  topic: MonitorTopic;
  urgency: Urgency;
  title: string;
  excerpt: string;
  detailText: string;           // transcripción (audio/video), descripción visual o nota ampliada
  captureNote: string;          // metadato de ingesta (p. ej. "Transcripción automática · 00:42" o "Análisis visual")
  durationSec?: number;         // para video o audio
  visualSvg?: string;           // ilustración SVG generada en código (sin fotos reales ni derechos)
  framesSvg?: string[];         // fotogramas SVG para el reproductor de video
  createdAt: string;            // ISO 8601
}

export interface MonitorFilter {
  regionId?: string;
  stateId?: string;
  municipalityId?: string;
  topic?: string;
  mediaKind?: string;
  sourceKind?: string;
  from?: string;                // AAAA-MM-DD
  to?: string;                  // AAAA-MM-DD
}

export interface RisingTopic {
  topic: MonitorTopic;
  count: number;
  prevCount: number;
  deltaPct: number | null;
}

export interface ActiveState {
  stateId: string;
  count: number;
  topTopic: MonitorTopic;
  highUrgencyPct: number;
}

export interface RegionSummary {
  id: RegionId;
  name: string;
  totalStates: number;
  coveredStates: number;
  count: number;
  topTopic: MonitorTopic;
  highUrgencyPct: number;
}

export interface MonitorAggregate {
  total: number;
  highUrgencyCount: number;
  highUrgencyPct: number;
  statesCovered: number;
  bySource: Record<SourceKind, number>;
  byMedia: Record<MediaKind, number>;
  byState: Record<string, { count: number; highUrgencyPct: number; topTopic: MonitorTopic }>;
  byMunicipality: Record<string, { count: number; highUrgencyPct: number; topTopic: MonitorTopic }>;
  byRegion: RegionSummary[];
  risingTopics: RisingTopic[];
  topStates: ActiveState[];
}

/**
 * Servicio de Monitoreo Nacional (México Escucha).
 * HOY: devuelve un conjunto sintético determinista con cobertura en los 32 estados, etiquetado como ejemplo (isExample = true).
 * MAÑANA: conecta con la ingesta real (conectores de prensa/RSS, APIs de redes, transcripción de radio/video con Whisper
 * y clasificación multimodal con Gemini) conservando exactamente list() y aggregate().
 */
export interface MonitorService {
  list(filter?: MonitorFilter): Promise<MonitorMention[]>;
  aggregate(filter?: MonitorFilter): Promise<MonitorAggregate>;
}

const DAY = 86_400_000;
const startOf = (d: string): number => Date.parse(`${d}T00:00:00`);
const endOf = (d: string): number => Date.parse(`${d}T23:59:59.999`);

/* ───── Generador de miniaturas y fotogramas SVG planos (sin fotos de personas ni material con derechos) ───── */
const PALETTE: Record<MonitorTopic, { bg: string; fg: string; accent: string; tag: string }> = {
  agua: { bg: '#E1EDE4', fg: '#245640', accent: '#2F6B4F', tag: 'Hídrico' },
  seguridad: { bg: '#F6E1E8', fg: '#7D2944', accent: '#B23F63', tag: 'Seguridad' },
  salud: { bg: '#E5EFE8', fg: '#245640', accent: '#3F8A61', tag: 'Salud' },
  educacion: { bg: '#FBF0D2', fg: '#6F4A00', accent: '#E2A62B', tag: 'Educación' },
  transporte: { bg: '#EFE7D6', fg: '#2A251F', accent: '#675D50', tag: 'Movilidad' },
  'medio-ambiente': { bg: '#D4E7D9', fg: '#245640', accent: '#2F6B4F', tag: 'Ambiente' },
  servicios: { bg: '#FBF0D2', fg: '#6F4A00', accent: '#D0941F', tag: 'Servicios' },
  economia: { bg: '#F3ECDF', fg: '#2A251F', accent: '#2F6B4F', tag: 'Economía' },
};

const TOPIC_SHAPES: Record<MonitorTopic, string> = {
  agua: '<path d="M160 44c0 0 38 40 38 66a38 38 0 0 1-76 0c0-26 38-66 38-66z" fill="none" stroke="currentColor" stroke-width="5"/><path d="M40 148c28-10 56 10 84 0s56-10 84 0 56 10 72 0" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>',
  seguridad: '<path d="M160 36l-46 18v34c0 30 20 52 46 64 26-12 46-34 46-64V54l-46-18z" fill="none" stroke="currentColor" stroke-width="5"/><circle cx="160" cy="92" r="14" fill="none" stroke="currentColor" stroke-width="4"/>',
  salud: '<rect x="114" y="42" width="92" height="92" rx="14" fill="none" stroke="currentColor" stroke-width="5"/><path d="M160 64v48M136 88h48" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>',
  educacion: '<path d="M92 80l68-30 68 30-68 30-68-30z" fill="none" stroke="currentColor" stroke-width="5"/><path d="M116 94v32c0 8 20 18 44 18s44-10 44-18V94" fill="none" stroke="currentColor" stroke-width="4"/>',
  transporte: '<rect x="108" y="42" width="104" height="84" rx="12" fill="none" stroke="currentColor" stroke-width="5"/><path d="M108 92h104M126 146v-20M194 146v-20" stroke="currentColor" stroke-width="5"/><circle cx="132" cy="110" r="5" fill="currentColor"/><circle cx="188" cy="110" r="5" fill="currentColor"/>',
  'medio-ambiente': '<path d="M112 142c0-54 34-88 96-94 0 60-34 94-90 94" fill="none" stroke="currentColor" stroke-width="5"/><path d="M112 142l56-56" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>',
  servicios: '<path d="M168 36l-48 62h38l-8 50 52-64h-38l4-48z" fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/>',
  economia: '<path d="M104 144V92M142 144V64M180 144V104M218 144V52M84 144h152" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>',
};

function buildVisualSvg(topic: MonitorTopic, mediaKind: MediaKind, code: string, caption: string, step = 0): string {
  const p = PALETTE[topic];
  const shift = step * 18;
  const waveBars = Array.from({ length: 24 }, (_, i) => {
    const h = 14 + ((i * 17 + step * 11 + code.charCodeAt(1)) % 48);
    const y = 96 - Math.floor(h / 2);
    const active = step > 0 && i <= step * 6;
    return `<rect x="${44 + i * 10}" y="${y}" width="6" height="${h}" rx="3" fill="${active ? p.accent : p.fg}" opacity="${active ? '1' : '0.55'}"/>`;
  }).join('');

  const body = mediaKind === 'audio'
    ? `<g>${waveBars}</g>`
    : `<g transform="translate(${shift}, 0)" style="color:${p.fg}">${TOPIC_SHAPES[topic]}</g>`;

  const badge = mediaKind === 'video' ? `VIDEO · CUADRO ${step + 1}/4` : mediaKind === 'audio' ? 'AUDIO · ESPECTRO' : 'FOTO SINTÉTICA · DEMO';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180" role="img" aria-label="${caption}">
    <rect width="320" height="180" fill="${p.bg}"/>
    <path d="M0 154h320" stroke="${p.accent}" stroke-opacity="0.25" stroke-width="1"/>
    <rect x="12" y="12" width="148" height="22" rx="4" fill="#FFFFFF" stroke="${p.accent}" stroke-opacity="0.4"/>
    <text x="20" y="27" font-family="Inter, system-ui, sans-serif" font-size="10" font-weight="700" fill="${p.fg}">${badge}</text>
    <text x="306" y="27" text-anchor="end" font-family="Inter, system-ui, sans-serif" font-size="10" font-weight="700" fill="${p.fg}">${p.tag.toUpperCase()} · ${code}</text>
    ${body}
    <text x="14" y="170" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="600" fill="${p.fg}">${caption.slice(0, 28)}</text>
  </svg>`;
}

interface SeedRow {
  stateId: string;
  municipalityId: string;
  placeLabel: string;
  topic: MonitorTopic;
  sourceKind: SourceKind;
  sourceName: string;
  mediaKind: MediaKind;
  urgency: Urgency;
  title: string;
  excerpt: string;
  detailText: string;
  daysAgo: number;
  weight: number;
}

/** Semillas en los 32 estados de la República (claves INEGI 01 a 32). */
const BASE_ROWS: SeedRow[] = [
  {
    stateId: '09', municipalityId: '09007', placeLabel: 'Iztapalapa, CDMX', topic: 'agua',
    sourceKind: 'medio', sourceName: 'Crónica Metropolitana (Ejemplo)', mediaKind: 'video', urgency: 'alta',
    title: 'Vecinos reportan baja presión y cortes de agua en colonias del oriente',
    excerpt: 'Cobertura en video sobre operativos de distribución con pipas gratuitas y puntos de abasto emergente en Iztapalapa.',
    detailText: 'Transcripción sintética de ejemplo (00:48): "Vecinos de tres colonias del oriente de Iztapalapa señalaron que el suministro por red lleva diez días intermitente. Se instalaron mesas de registro para solicitar pipas sin costo mientras concluye la reparación de la válvula secundaria."',
    daysAgo: 1, weight: 5,
  },
  {
    stateId: '09', municipalityId: '09012', placeLabel: 'Tlalpan, CDMX', topic: 'agua',
    sourceKind: 'red-social', sourceName: 'Red Vecinal Tlalpan (Ejemplo)', mediaKind: 'foto', urgency: 'alta',
    title: 'Reporte gráfico de fuga de agua potable en vialidad secundaria de Tlalpan',
    excerpt: 'Publicación vecinal con fotografía del escurrimiento en pavimento y solicitud de cuadrilla hidráulica.',
    detailText: 'Descripción visual sintética (ejemplo): Se observa escurrimiento continuo en junta de banqueta sobre calle secundaria. Sin datos personales ni rostros; reporte geolocalizado a nivel alcaldía Tlalpan.',
    daysAgo: 1, weight: 4,
  },
  {
    stateId: '15', municipalityId: '15044', placeLabel: 'Jaltenco, Estado de México', topic: 'seguridad',
    sourceKind: 'red-social', sourceName: 'Alerta Vecinal Oriente (Ejemplo)', mediaKind: 'video', urgency: 'alta',
    title: 'Video ciudadano solicita botones de auxilio e iluminación en paraderos de transporte',
    excerpt: 'Grabación en paradero modal donde usuarios piden presencia permanente en horarios de madrugada.',
    detailText: 'Transcripción sintética de ejemplo (00:36): "Quienes salimos antes de las seis de la mañana hacia la terminal necesitamos iluminación completa y patrullaje fijo en las escaleras de acceso."',
    daysAgo: 1, weight: 5,
  },
  {
    stateId: '19', municipalityId: '19039', placeLabel: 'Monterrey, Nuevo León', topic: 'transporte',
    sourceKind: 'medio', sourceName: 'Pulso Regio TV (Ejemplo)', mediaKind: 'video', urgency: 'alta',
    title: 'Cápsula en video: tiempos de espera mayores a 40 minutos en rutas alimentadoras',
    excerpt: 'Reporte matutino con imágenes de filas en corredores industriales y estudiantiles de Monterrey.',
    detailText: 'Transcripción sintética de ejemplo (00:52): "En el corte de las siete de la mañana, usuarios de rutas periféricas en Monterrey reportan filas extensas y unidades que pasan a máxima capacidad en hora pico."',
    daysAgo: 1, weight: 5,
  },
  {
    stateId: '14', municipalityId: '14113', placeLabel: 'Jalisco', topic: 'seguridad',
    sourceKind: 'red-social', sourceName: 'Observatorio Tapatío (Ejemplo)', mediaKind: 'foto', urgency: 'media',
    title: 'Comités vecinales comparten diagnóstico gráfico de luminarias y corredores seguros',
    excerpt: 'Mapa fotográfico de tramos comerciales donde vecinos proponen ampliar alumbrado peatonal.',
    detailText: 'Descripción visual sintética (ejemplo): Registro de cuatro puntos comerciales con luminarias apagadas y croquis de rondines preventivos propuestos por vecinos.',
    daysAgo: 2, weight: 5,
  },
  {
    stateId: '21', municipalityId: '21169', placeLabel: 'Puebla', topic: 'servicios',
    sourceKind: 'red-social', sourceName: 'Observatorio Urbano Puebla (Ejemplo)', mediaKind: 'foto', urgency: 'media',
    title: 'Vecinos documentan luminarias fuera de servicio y baches tras lluvias recientes',
    excerpt: 'Hilo ciudadano con ubicación por colonia para priorizar bacheo y mantenimiento eléctrico.',
    detailText: 'Descripción visual sintética (ejemplo): Registro de puntos con baches profundos y dos cuadras sin alumbrado público tras lluvias; agrupado a nivel municipal.',
    daysAgo: 2, weight: 4,
  },
  {
    stateId: '30', municipalityId: '30080', placeLabel: 'Veracruz', topic: 'salud',
    sourceKind: 'medio', sourceName: 'Diario del Golfo (Ejemplo)', mediaKind: 'video', urgency: 'alta',
    title: 'Brigadas de salud y vecinos coordinan jornadas preventivas contra dengue',
    excerpt: 'Video informativo sobre nebulización, descacharrización y abasto en clínicas locales.',
    detailText: 'Transcripción sintética de ejemplo (00:46): "Centros de salud registraron incremento de consultas; comités comunitarios piden calendarizar fumigación antes del fin de semana."',
    daysAgo: 2, weight: 4,
  },
  {
    stateId: '11', municipalityId: '11037', placeLabel: 'Silao, Guanajuato', topic: 'economia',
    sourceKind: 'medio', sourceName: 'Pulso del Bajío (Ejemplo)', mediaKind: 'foto', urgency: 'media',
    title: 'Talleres familiares piden microcréditos y ferias de proveeduría local en el Bajío',
    excerpt: 'Fotorreportaje sobre pequeños productores que buscan canales de venta directa sin intermediarios.',
    detailText: 'Descripción visual sintética (ejemplo): Infografía de talleres locales y costos de insumos; señala la propuesta de abrir mercados itinerantes municipales.',
    daysAgo: 2, weight: 4,
  },
  {
    stateId: '02', municipalityId: '02007', placeLabel: 'San Felipe, Baja California', topic: 'transporte',
    sourceKind: 'red-social', sourceName: 'Movilidad Frontera (Ejemplo)', mediaKind: 'foto', urgency: 'alta',
    title: 'Usuarios comparten mapa de cruces peatonales sin semáforo cerca de zonas escolares',
    excerpt: 'Publicación con croquis ciudadano que pide reductores de velocidad y señalización.',
    detailText: 'Descripción visual sintética (ejemplo): Croquis vectorial de intersección vial con flujo pesado y señalización desgastada frente a plantel escolar.',
    daysAgo: 2, weight: 4,
  },
  {
    stateId: '26', municipalityId: '26023', placeLabel: 'Sonora', topic: 'agua',
    sourceKind: 'medio', sourceName: 'Norte Sonorense (Ejemplo)', mediaKind: 'video', urgency: 'alta',
    title: 'Especial en video: monitoreo de presión de agua y programa de detección de fugas',
    excerpt: 'Reportaje sobre sectores con tandeo vespertino y rehabilitación de tuberías principales en Sonora.',
    detailText: 'Transcripción sintética de ejemplo (00:50): "Técnicos y comités de vecinos revisan la presión en válvulas de sector para reducir pérdidas en líneas de conducción."',
    daysAgo: 3, weight: 4,
  },
  {
    stateId: '07', municipalityId: '07078', placeLabel: 'San Cristóbal, Chiapas', topic: 'servicios',
    sourceKind: 'radio', sourceName: 'La Voz de los Altos (Ejemplo)', mediaKind: 'audio', urgency: 'media',
    title: 'Reporte en radio comunitaria sobre ampliación de rutas de recolección de residuos',
    excerpt: 'Llamadas del auditorio solicitan contenedores cerrados y paso dos veces por semana.',
    detailText: 'Transcripción sintética de ejemplo (00:49): "Habitantes de tres barrios pidieron duplicar la frecuencia del camión recolector para evitar acumulación en esquinas."',
    daysAgo: 3, weight: 3,
  },
  {
    stateId: '12', municipalityId: '12080', placeLabel: 'Guerrero', topic: 'salud',
    sourceKind: 'radio', sourceName: 'Costa Informativa 98.5 (Ejemplo)', mediaKind: 'audio', urgency: 'alta',
    title: 'Solicitan unidades médicas móviles y abasto de electrolitos e insulina en localidades',
    excerpt: 'Reporte radiofónico desde comunidades alejadas que piden visitas médicas semanales.',
    detailText: 'Transcripción sintética de ejemplo (01:02): "Vecinos piden que la caravana de salud suba todas las semanas con medicamento para diabetes, hipertensión y consulta general."',
    daysAgo: 3, weight: 3,
  },
  {
    stateId: '20', municipalityId: '20084', placeLabel: 'San Agustín Etla, Oaxaca', topic: 'educacion',
    sourceKind: 'medio', sourceName: 'Correo de Antequera (Ejemplo)', mediaKind: 'foto', urgency: 'media',
    title: 'Comités escolares gestionan conectividad y mobiliario para planteles periféricos',
    excerpt: 'Fotorreportaje sobre padres de familia y docentes que solicitan internet gratuito y mantenimiento de aulas.',
    detailText: 'Descripción visual sintética (ejemplo): Esquema de tres aulas comunitarias que requieren impermeabilización y antena de conectividad abierta.',
    daysAgo: 3, weight: 3,
  },
  {
    stateId: '31', municipalityId: '31068', placeLabel: 'Yucatán', topic: 'medio-ambiente',
    sourceKind: 'red-social', sourceName: 'Colectivo Monte Verde (Ejemplo)', mediaKind: 'video', urgency: 'baja',
    title: 'Proponen corredores arbolados y rescate de predios baldíos como parques de bolsillo',
    excerpt: 'Cápsula en video con mapa de islas de calor urbanas y propuesta de reforestación con especies nativas.',
    detailText: 'Transcripción sintética de ejemplo (00:41): "Plantar árboles nativos en banquetas anchas y convertir terrenos en desuso en áreas verdes reduce la sensación térmica."',
    daysAgo: 3, weight: 3,
  },
  {
    stateId: '08', municipalityId: '08018', placeLabel: 'Chihuahua', topic: 'educacion',
    sourceKind: 'medio', sourceName: 'El Heraldo del Norte (Ejemplo)', mediaKind: 'texto', urgency: 'baja',
    title: 'Estudiantes y docentes proponen horario extendido en bibliotecas y centros comunitarios',
    excerpt: 'Nota sobre espacios de estudio vespertino con computadoras de acceso libre para jóvenes.',
    detailText: 'Resumen de nota (ejemplo): La propuesta plantea abrir bibliotecas municipales hasta las 20:00 horas y los sábados, con tutorías gratuitas.',
    daysAgo: 4, weight: 3,
  },
  {
    stateId: '01', municipalityId: '01008', placeLabel: 'San José de Gracia, Aguascalientes', topic: 'agua',
    sourceKind: 'medio', sourceName: 'Hidrocálido Digital (Ejemplo)', mediaKind: 'foto', urgency: 'media',
    title: 'Productores y vecinos piden modernizar líneas de distribución y captación pluvial',
    excerpt: 'Reporte gráfico sobre niveles de almacenamiento y obras de eficiencia hídrica municipal.',
    detailText: 'Descripción visual sintética (ejemplo): Diagrama de niveles de captación y red municipal con puntos propuestos para rehabilitación de válvulas.',
    daysAgo: 4, weight: 2,
  },
  {
    stateId: '03', municipalityId: '03008', placeLabel: 'Los Cabos, Baja California Sur', topic: 'agua',
    sourceKind: 'red-social', sourceName: 'Vigía Peninsular (Ejemplo)', mediaKind: 'video', urgency: 'alta',
    title: 'Video vecinal sobre calendario de tandeo y ampliación de red potable en colonias en crecimiento',
    excerpt: 'Habitantes documentan horarios de abasto y piden puntos fijos de llenado comunitario.',
    detailText: 'Transcripción sintética de ejemplo (00:44): "Con el crecimiento de las colonias altas necesitamos que el calendario de distribución se cumpla con presión suficiente."',
    daysAgo: 2, weight: 2,
  },
  {
    stateId: '04', municipalityId: '04011', placeLabel: 'Candelaria, Campeche', topic: 'transporte',
    sourceKind: 'radio', sourceName: 'Radio Maya 96.7 (Ejemplo)', mediaKind: 'audio', urgency: 'media',
    title: 'Solicitan rehabilitación de caminos sacacosechas y puentes rurales antes de lluvias',
    excerpt: 'Productores locales reportan tramos con deslaves que dificultan el traslado de alimentos.',
    detailText: 'Transcripción sintética de ejemplo (00:51): "Los caminos rurales que conectan diez comunidades requieren revestimiento y limpieza de cunetas para no quedar incomunicados."',
    daysAgo: 4, weight: 2,
  },
  {
    stateId: '05', municipalityId: '05010', placeLabel: 'Frontera, Coahuila', topic: 'economia',
    sourceKind: 'medio', sourceName: 'Vanguardia del Norte (Ejemplo)', mediaKind: 'texto', urgency: 'media',
    title: 'PyMEs metalmecánicas y comercios proponen bolsa de empleo joven y capacitación técnica',
    excerpt: 'Cobertura sobre mesas de vinculación entre escuelas técnicas y talleres de la región centro.',
    detailText: 'Resumen de nota (ejemplo): Talleres locales plantean becas de aprendizaje práctico para egresados de bachillerato tecnológico.',
    daysAgo: 4, weight: 2,
  },
  {
    stateId: '06', municipalityId: '06007', placeLabel: 'Manzanillo, Colima', topic: 'transporte',
    sourceKind: 'red-social', sourceName: 'Puerto Vial Colima (Ejemplo)', mediaKind: 'foto', urgency: 'media',
    title: 'Vecinos piden ordenar horarios de carga pesada y mejorar banquetas en accesos urbanos',
    excerpt: 'Fotografía sintética de corredor vial donde conviven tránsito portuario y transporte público.',
    detailText: 'Descripción visual sintética (ejemplo): Esquema de flujo vehicular en avenida de ingreso con propuesta de carril exclusivo para transporte urbano.',
    daysAgo: 5, weight: 2,
  },
  {
    stateId: '10', municipalityId: '10011', placeLabel: 'Durango', topic: 'medio-ambiente',
    sourceKind: 'medio', sourceName: 'El Siglo de la Sierra (Ejemplo)', mediaKind: 'video', urgency: 'media',
    title: 'Brigadas comunitarias refuerzan brechas cortafuego y vigilancia forestal',
    excerpt: 'Cápsula en video sobre prevención de incendios y reforestación en zonas serranas de Durango.',
    detailText: 'Transcripción sintética de ejemplo (00:47): "Voluntarios y ejidatarios limpian brechas cortafuego y piden equipamiento de radiocomunicación para respuesta temprana."',
    daysAgo: 3, weight: 2,
  },
  {
    stateId: '13', municipalityId: '13030', placeLabel: 'Ixmiquilpan, Hidalgo', topic: 'salud',
    sourceKind: 'radio', sourceName: 'Radio Mezquital (Ejemplo)', mediaKind: 'audio', urgency: 'media',
    title: 'Comunidades del Valle del Mezquital solicitan guardias médicas de 24 horas en centros de salud',
    excerpt: 'Auditorio reporta necesidad de personal de enfermería y ambulancia disponible en fines de semana.',
    detailText: 'Transcripción sintética de ejemplo (00:53): "Las clínicas rurales atienden entre semana, pero los sábados y domingos hace falta guardia médica para urgencias."',
    daysAgo: 5, weight: 2,
  },
  {
    stateId: '16', municipalityId: '16088', placeLabel: 'Tarímbaro, Michoacán', topic: 'servicios',
    sourceKind: 'red-social', sourceName: 'Red Ciudadana Morelia-Norte (Ejemplo)', mediaKind: 'foto', urgency: 'media',
    title: 'Fraccionamientos conurbados piden regularizar recolección de basura y alumbrado solar',
    excerpt: 'Reporte visual sobre calles que requieren contenedores comunitarios y luminarias LED.',
    detailText: 'Descripción visual sintética (ejemplo): Plano vecinal con ubicación de seis puntos propuestos para contenedores diferenciados y postes solares.',
    daysAgo: 4, weight: 2,
  },
  {
    stateId: '17', municipalityId: '17006', placeLabel: 'Cuautla, Morelos', topic: 'seguridad',
    sourceKind: 'medio', sourceName: 'El Sol de Morelos (Ejemplo)', mediaKind: 'texto', urgency: 'alta',
    title: 'Comerciantes y vecinos acuerdan red de alarmas vecinales y corredores iluminados',
    excerpt: 'Nota sobre instalación de cámaras comunitarias y poda de árboles que cubren luminarias.',
    detailText: 'Resumen de nota (ejemplo): Ocho colonias de Cuautla integraron comités de cuadra para conectar alarmas sonoras y reportar fallas de alumbrado.',
    daysAgo: 3, weight: 2,
  },
  {
    stateId: '18', municipalityId: '18014', placeLabel: 'Nayarit', topic: 'economia',
    sourceKind: 'radio', sourceName: 'Frecuencia Cora (Ejemplo)', mediaKind: 'audio', urgency: 'baja',
    title: 'Cooperativas agrícolas solicitan centros de acopio en frío y transporte directo a mercados',
    excerpt: 'Productores locales proponen infraestructura compartida para reducir merma en cosechas.',
    detailText: 'Transcripción sintética de ejemplo (00:50): "Contar con una cámara fría comunitaria permitiría conservar la fruta y negociar precios justos sin desperdicio."',
    daysAgo: 5, weight: 2,
  },
  {
    stateId: '22', municipalityId: '22015', placeLabel: 'Querétaro', topic: 'transporte',
    sourceKind: 'red-social', sourceName: 'Movilidad QRO (Ejemplo)', mediaKind: 'video', urgency: 'media',
    title: 'Usuarios documentan frecuencias de transporte vespertino y piden ciclovías conectadas',
    excerpt: 'Video corto sobre paradas con alta afluencia de trabajadores y estudiantes al cierre de turno.',
    detailText: 'Transcripción sintética de ejemplo (00:39): "Entre las seis y las ocho de la noche necesitamos unidades articuladas adicionales y conexión segura con la ciclovía."',
    daysAgo: 2, weight: 2,
  },
  {
    stateId: '23', municipalityId: '23004', placeLabel: 'Othón P. Blanco, Quintana Roo', topic: 'medio-ambiente',
    sourceKind: 'medio', sourceName: 'Caribe Informativo (Ejemplo)', mediaKind: 'foto', urgency: 'media',
    title: 'Colectivos ciudadanos vigilan drenaje pluvial y limpieza de humedales urbanos',
    excerpt: 'Reporte fotográfico sobre jornadas de limpieza y desazolve preventivo antes de lluvias.',
    detailText: 'Descripción visual sintética (ejemplo): Esquema de canales pluviales despejados por brigadas vecinales para evitar encharcamientos.',
    daysAgo: 3, weight: 2,
  },
  {
    stateId: '24', municipalityId: '24042', placeLabel: 'San Luis Potosí', topic: 'agua',
    sourceKind: 'medio', sourceName: 'Pulso Potosino (Ejemplo)', mediaKind: 'texto', urgency: 'alta',
    title: 'Colonias periféricas piden reparación de ductos y calendario fijo de abasto por red',
    excerpt: 'Nota informativa sobre mesas técnicas para recuperar caudal y reparar fugas en líneas principales.',
    detailText: 'Resumen de nota (ejemplo): Habitantes entregaron un listado de fugas detectadas para acelerar la rehabilitación y estabilizar la presión en hogares.',
    daysAgo: 4, weight: 2,
  },
  {
    stateId: '25', municipalityId: '25009', placeLabel: 'Escuinapa, Sinaloa', topic: 'economia',
    sourceKind: 'radio', sourceName: 'Radio Costa Sur (Ejemplo)', mediaKind: 'audio', urgency: 'media',
    title: 'Pescadores y comerciantes plantean rehabilitación de mercado y apoyos para motores limpios',
    excerpt: 'Programa radiofónico con propuestas para fortalecer la cadena de frío y venta local.',
    detailText: 'Transcripción sintética de ejemplo (00:56): "Modernizar el área de hieleras y los locales del mercado municipal beneficiaría a más de doscientas familias."',
    daysAgo: 5, weight: 2,
  },
  {
    stateId: '27', municipalityId: '27011', placeLabel: 'Jonuta, Tabasco', topic: 'servicios',
    sourceKind: 'red-social', sourceName: 'Observatorio del Usumacinta (Ejemplo)', mediaKind: 'foto', urgency: 'alta',
    title: 'Vecinos solicitan cárcamos de bombeo con respaldo eléctrico y desazolve de drenes',
    excerpt: 'Imagen sintética de cárcamo pluvial donde habitantes piden planta generadora de emergencia.',
    detailText: 'Descripción visual sintética (ejemplo): Diagrama técnico de estación de bombeo municipal con propuesta de respaldo eléctrico ante apagones por tormenta.',
    daysAgo: 2, weight: 2,
  },
  {
    stateId: '28', municipalityId: '28012', placeLabel: 'González, Tamaulipas', topic: 'salud',
    sourceKind: 'medio', sourceName: 'Expreso Tamaulipeco (Ejemplo)', mediaKind: 'texto', urgency: 'media',
    title: 'Solicitan ampliar abasto de medicamentos crónicos y laboratorio clínico en hospital regional',
    excerpt: 'Cobertura sobre pacientes que viajan a otros municipios para estudios de sangre y ultrasonido.',
    detailText: 'Resumen de nota (ejemplo): Familias de la zona sur pidieron reactivar el turno vespertino de laboratorio para evitar traslados de más de una hora.',
    daysAgo: 4, weight: 2,
  },
  {
    stateId: '29', municipalityId: '29030', placeLabel: 'Terrenate, Tlaxcala', topic: 'educacion',
    sourceKind: 'red-social', sourceName: 'Comunidad Escolar Tlaxcala (Ejemplo)', mediaKind: 'foto', urgency: 'baja',
    title: 'Escuelas rurales comparten proyecto de techumbre en patios y talleres de cómputo',
    excerpt: 'Publicación con plano comunitario para proteger áreas deportivas de la radiación solar.',
    detailText: 'Descripción visual sintética (ejemplo): Ilustración de patio escolar con domo ligero y aula de medios equipada con veinte estaciones.',
    daysAgo: 5, weight: 2,
  },
  {
    stateId: '32', municipalityId: '32010', placeLabel: 'Fresnillo, Zacatecas', topic: 'seguridad',
    sourceKind: 'medio', sourceName: 'Imagen Zacatecana (Ejemplo)', mediaKind: 'video', urgency: 'alta',
    title: 'Habitantes piden transporte seguro nocturno e iluminación en accesos a turnos industriales',
    excerpt: 'Reportaje en video sobre rutas de personal y alumbrado en paradas de carretera y colonias.',
    detailText: 'Transcripción sintética de ejemplo (00:45): "Trabajadores del turno nocturno proponen paradas iluminadas con cámaras conectadas y horarios coordinados con las plantas."',
    daysAgo: 2, weight: 2,
  },
];

function buildDataset(): MonitorMention[] {
  const out: MonitorMention[] = [];
  const now = Date.now();
  let seq = 1;

  const pushMention = (row: SeedRow, daysAgo: number, variant: number): void => {
    const id = `ejemplo-mon-${String(seq++).padStart(3, '0')}`;
    const code = `#${String(seq - 1).padStart(3, '0')}`;
    const hasVisual = row.mediaKind !== 'texto';
    const visualSvg = hasVisual ? buildVisualSvg(row.topic, row.mediaKind, code, `${row.placeLabel} · ${row.sourceName}`, 0) : undefined;
    const framesSvg = row.mediaKind === 'video'
      ? [0, 1, 2, 3].map((step) => buildVisualSvg(row.topic, 'video', code, `${row.placeLabel} · Cuadro ${step + 1}`, step))
      : undefined;
    const hourOffset = ((seq * 5 + variant * 3) % 18) * 3_600_000;
    const createdAt = new Date(now - daysAgo * DAY - hourOffset).toISOString();
    const captureNote = row.mediaKind === 'video'
      ? 'Video sintético de ejemplo · Transcripción simulada (00:48)'
      : row.mediaKind === 'audio'
        ? 'Audio sintético de ejemplo · Transcripción de cabina (00:55)'
        : row.mediaKind === 'foto'
          ? 'Ilustración vectorial de ejemplo · Ficha visual sin datos personales'
          : 'Nota de prensa/portal de ejemplo · Resumen estructurado';

    out.push({
      id,
      isExample: true,
      sourceKind: row.sourceKind,
      sourceName: row.sourceName,
      sourceUrl: `https://ejemplo.mexicoescucha.mx/monitoreo/${id}`,
      mediaKind: row.mediaKind,
      stateId: row.stateId,
      municipalityId: row.municipalityId,
      regionId: stateRegion(row.stateId),
      topic: row.topic,
      urgency: row.urgency,
      title: variant === 0 ? row.title : `${row.title} (seguimiento #${variant + 1})`,
      excerpt: row.excerpt,
      detailText: row.detailText,
      captureNote,
      ...(row.mediaKind === 'video' ? { durationSec: 48 } : row.mediaKind === 'audio' ? { durationSec: 55 } : {}),
      ...(visualSvg ? { visualSvg } : {}),
      ...(framesSvg ? { framesSvg } : {}),
      createdAt,
    });
  };

  BASE_ROWS.forEach((row, idx) => {
    pushMention(row, row.daysAgo, 0);
    for (let k = 1; k < row.weight; k++) {
      pushMention(row, ((row.daysAgo + k * 2 + idx) % 6) + 1, k);
    }
    // Menciones del periodo anterior (hace 32-55 días) para cálculo de variación %
    pushMention(row, 34 + (idx % 18), row.weight + 1);
  });

  return out.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

const DATASET: MonitorMention[] = buildDataset();

function applyFilter(items: MonitorMention[], f: MonitorFilter = {}, ignoreDate = false): MonitorMention[] {
  const lo = !ignoreDate && f.from ? startOf(f.from) : -Infinity;
  const hi = !ignoreDate && f.to ? endOf(f.to) : Infinity;
  return items.filter((m) => {
    const t = Date.parse(m.createdAt);
    return t >= lo && t <= hi
      && (!f.regionId || m.regionId === f.regionId)
      && (!f.stateId || m.stateId === f.stateId)
      && (!f.municipalityId || m.municipalityId === f.municipalityId)
      && (!f.topic || m.topic === f.topic)
      && (!f.mediaKind || m.mediaKind === f.mediaKind)
      && (!f.sourceKind || m.sourceKind === f.sourceKind);
  });
}

function topTopicOf(items: MonitorMention[]): MonitorTopic {
  const counts = new Map<MonitorTopic, number>();
  items.forEach((m) => counts.set(m.topic, (counts.get(m.topic) ?? 0) + 1));
  let best: MonitorTopic = 'agua', max = -1;
  counts.forEach((n, topic) => { if (n > max) { max = n; best = topic; } });
  return best;
}

const pct = (part: number, total: number): number => (total ? Math.round((100 * part) / total) : 0);

export const monitorService: MonitorService = {
  async list(filter = {}) {
    return applyFilter(DATASET, filter);
  },

  async aggregate(filter = {}) {
    const cur = applyFilter(DATASET, filter);
    const now = Date.now();
    const lo = filter.from ? startOf(filter.from) : now - 30 * DAY;
    const hi = filter.to ? endOf(filter.to) : now;
    const span = Math.max(DAY, hi - lo);

    const curForTopics = applyFilter(DATASET, { ...filter, topic: '' });
    const prevPool = applyFilter(DATASET, { ...filter, topic: '' }, true)
      .filter((m) => { const t = Date.parse(m.createdAt); return t >= lo - span - 1 && t < lo; });

    const bySource: Record<SourceKind, number> = { medio: 0, 'red-social': 0, radio: 0 };
    const byMedia: Record<MediaKind, number> = { texto: 0, foto: 0, video: 0, audio: 0 };
    const stateGroups = new Map<string, MonitorMention[]>();
    const munGroups = new Map<string, MonitorMention[]>();

    cur.forEach((m) => {
      bySource[m.sourceKind]++;
      byMedia[m.mediaKind]++;
      stateGroups.set(m.stateId, [...(stateGroups.get(m.stateId) ?? []), m]);
      munGroups.set(m.municipalityId, [...(munGroups.get(m.municipalityId) ?? []), m]);
    });

    const byState: MonitorAggregate['byState'] = {};
    stateGroups.forEach((group, id) => {
      byState[id] = {
        count: group.length,
        highUrgencyPct: pct(group.filter((x) => x.urgency === 'alta').length, group.length),
        topTopic: topTopicOf(group),
      };
    });

    const byMunicipality: MonitorAggregate['byMunicipality'] = {};
    munGroups.forEach((group, id) => {
      byMunicipality[id] = {
        count: group.length,
        highUrgencyPct: pct(group.filter((x) => x.urgency === 'alta').length, group.length),
        topTopic: topTopicOf(group),
      };
    });

    // Resumen por región (calculado sin el filtro de región para permitir comparar y cambiar entre las 5 regiones)
    const curForRegions = applyFilter(DATASET, { ...filter, regionId: '', stateId: '' });
    const byRegion: RegionSummary[] = REGIONS.map((reg) => {
      const regItems = curForRegions.filter((m) => reg.states.includes(m.stateId));
      const coveredStates = new Set(regItems.map((m) => m.stateId)).size;
      return {
        id: reg.id,
        name: reg.name,
        totalStates: reg.states.length,
        coveredStates,
        count: regItems.length,
        topTopic: topTopicOf(regItems),
        highUrgencyPct: pct(regItems.filter((x) => x.urgency === 'alta').length, regItems.length),
      };
    });

    const topicCounts = new Map<MonitorTopic, number>();
    const prevTopicCounts = new Map<MonitorTopic, number>();
    curForTopics.forEach((m) => topicCounts.set(m.topic, (topicCounts.get(m.topic) ?? 0) + 1));
    prevPool.forEach((m) => prevTopicCounts.set(m.topic, (prevTopicCounts.get(m.topic) ?? 0) + 1));

    const risingTopics: RisingTopic[] = [...topicCounts.entries()]
      .map(([topic, count]) => {
        const prevCount = prevTopicCounts.get(topic) ?? 0;
        const deltaPct = prevCount > 0 ? Math.round(((count - prevCount) * 100) / prevCount) : null;
        return { topic, count, prevCount, deltaPct };
      })
      .sort((a, b) => b.count - a.count || (b.deltaPct ?? -999) - (a.deltaPct ?? -999));

    const topStates: ActiveState[] = Object.entries(byState)
      .map(([stateId, info]) => ({ stateId, count: info.count, topTopic: info.topTopic, highUrgencyPct: info.highUrgencyPct }))
      .sort((a, b) => b.count - a.count);

    const highUrgencyCount = cur.filter((m) => m.urgency === 'alta').length;

    return {
      total: cur.length,
      highUrgencyCount,
      highUrgencyPct: pct(highUrgencyCount, cur.length),
      statesCovered: Object.keys(byState).length,
      bySource,
      byMedia,
      byState,
      byMunicipality,
      byRegion,
      risingTopics,
      topStates,
    };
  },
};
