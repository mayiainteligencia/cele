import type { Analysis, VoiceCategory, VoiceType } from '../types';

export interface AnalysisInput { title: string; description: string; type?: VoiceType; category?: VoiceCategory }

/**
 * Interfaz estable del clasificador. HOY: reglas simples por palabras clave (sin red, sin costo, auditable).
 * MAÑANA: una implementación que llame a Gemini API (idealmente desde una Cloud Function) y devuelva el mismo `Analysis`;
 * basta con cambiar `analysisService` al final del archivo. Ningún componente conoce las reglas.
 */
export interface AnalysisService { classify(input: AnalysisInput): Promise<Analysis> }

type Topic = Exclude<VoiceCategory, 'otro'>;
const norm = (s: string): string => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const count = (re: RegExp, s: string): number => (s.match(re) ?? []).length;

const TOPIC_WORDS: [Topic, RegExp][] = [
  ['agua', /\b(agua|tandeo|pipas?|drenaje|alcantarill\w*|fuga|cisternas?|potable|sequia|desabasto)\b/g],
  ['seguridad', /\b(segur\w*|robos?|asaltos?|violenc\w*|balacer\w*|policia\w*|patrull\w*|delinc\w*|extorsi\w*|secuestr\w*|crimen|vigilancia|rondines)\b/g],
  ['salud', /\b(salud|medic\w*|hospital\w*|clinicas?|doctor\w*|enferm\w*|insulina|vacun\w*|ambulancias?|consultas?|dengue)\b/g],
  ['educacion', /\b(escuelas?|educaci\w*|maestr\w*|docentes?|bibliotecas?|alumn\w*|estudiant\w*|becas?|secundarias?|primarias?|preparatorias?|universidad\w*)\b/g],
  ['transporte', /\b(transporte|camion\w*|autobus\w*|rutas?|ciclovias?|metro|taxis?|banquetas?|baches?|vialidad\w*|trafico|semaforos?|peatones?)\b/g],
  ['medio-ambiente', /\b(contamin\w*|arboles?|reforest\w*|ambient\w*|composta|huertos?|reciclaj\w*|incendios?|inundaci\w*|humo|fauna|bosques?)\b/g],
  ['servicios', /\b(luz|electric\w*|apagon\w*|alumbrado|recolecci\w*|basura|calles?|pavimento|internet|telefon\w*)\b/g],
  ['economia', /\b(empleos?|trabajos?|salarios?|sueldos?|negocios?|mercados?|productor\w*|comerci\w*|creditos?|precios?|desempleo|emprend\w*|apoyos?)\b/g],
];

function topicOf(text: string): Topic | 'otro' {
  let best: Topic | 'otro' = 'otro', max = 0;
  for (const [topic, re] of TOPIC_WORDS) { const n = count(re, text); if (n > max) { max = n; best = topic; } }
  return best;
}

function kindOf(text: string): Exclude<VoiceType, 'otro'> {
  if (/\b(propongo|propuesta|sugiero|idea|podria|podriamos|seria bueno)\b/.test(text)) return 'idea';
  if (/\b(proyecto|construir|construccion|instalar|crear|programa|ciclovia|huerto|unidad movil|cisternas?)\b/.test(text)) return 'proyecto';
  if (/\b(necesit\w*|hace falta|se requiere|requerimos|pedimos|urge|falta)\b/.test(text)) return 'necesidad';
  return 'queja';
}

const URGENT = /\b(urgent\w*|emergenci\w*|peligro\w*|riesgo|grave\w*|muert\w*|herid\w*|accident\w*|balacer\w*|asalt\w*|desesper\w*|sin agua|sin luz|semanas|meses|ninos|ninas|menores|adultos mayores|personas mayores|enferm\w*)\b/g;
const PROBLEM = /\b(falta|no hay|no llega\w*|no funciona\w*|desde hace|constante\w*|frecuente\w*|problema\w*|abandon\w*)\b/g;

function urgencyOf(text: string): Analysis['urgency'] {
  const hi = count(URGENT, text), mid = count(PROBLEM, text);
  return hi >= 2 ? 'alta' : hi === 1 || mid >= 1 ? 'media' : 'baja';
}

const SDG_BY_TOPIC: Record<VoiceCategory, number | null> = { agua: 6, seguridad: 16, salud: 3, educacion: 4, transporte: 11, 'medio-ambiente': 13, servicios: 11, economia: 8, otro: null };

function sdgOf(topic: VoiceCategory, text: string): number | null {
  if (/\b(hambre|alimenta\w*|desnutric\w*|despensa)\b/.test(text)) return 2;
  if (/\b(mujer\w*|genero|feminicid\w*|acoso)\b/.test(text)) return 5;
  const has = (re: RegExp) => re.test(text);
  switch (topic) {
    case 'servicios': return has(/\b(luz|electric\w*|apagon\w*|alumbrado)\b/) ? 7 : has(/\b(basura|recolecci\w*)\b/) ? 12 : has(/\b(internet|pavimento|telefon\w*)\b/) ? 9 : 11;
    case 'economia': return has(/\b(pobreza|apoyos?)\b/) ? 1 : 8;
    case 'medio-ambiente': return has(/\b(arboles?|bosques?|fauna|reforest\w*)\b/) ? 15 : has(/\b(composta|huertos?|reciclaj\w*)\b/) ? 12 : 13;
    case 'otro': return has(/\b(pobreza|apoyos?)\b/) ? 1 : has(/\b(corrupci\w*|justicia|impunidad)\b/) ? 16 : null;
    default: return SDG_BY_TOPIC[topic];
  }
}

const rules: AnalysisService = {
  async classify({ title, description, type, category }) {
    const text = norm(`${title} ${title} ${description}`);   // el título pesa el doble
    const declaredTopic = !!category && category !== 'otro';
    const declaredKind = !!type && type !== 'otro';
    const topic: VoiceCategory = declaredTopic ? category! : topicOf(text);
    const kind = declaredKind ? (type as Exclude<VoiceType, 'otro'>) : kindOf(text);
    return {
      topic, kind, urgency: urgencyOf(text), sdg: sdgOf(topic, text),
      auto: { topic: !declaredTopic, kind: !declaredKind, urgency: true, sdg: true },
      method: 'reglas-v1',
    };
  },
};

export const analysisService: AnalysisService = rules;
