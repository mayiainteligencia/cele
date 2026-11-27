import type { Voice, VoiceCategory, VoiceType } from '../types';

/**
 * Voces de EJEMPLO más abundantes, solo para ver cómo funciona el panel ("Ver datos de ejemplo").
 * Son sintéticas, se generan siempre igual (semilla fija), llevan id "ejemplo-" y NUNCA se mezclan con voces reales ni cuentan en ningún indicador.
 */
type Topic = Exclude<VoiceCategory, 'otro'>;
const TEXTS: Record<Topic, string[]> = {
  agua: ['Llevamos semanas sin agua en la colonia y las pipas no alcanzan.', 'Hay una fuga de agua potable que se pierde desde hace meses.', 'Pedimos una cisterna comunitaria porque el tandeo no llega a la parte alta.'],
  seguridad: ['Hay asaltos frecuentes en la parada y no hay rondines de policía.', 'Falta vigilancia: hay riesgo de robo al salir de noche.', 'Proponemos comités vecinales de seguridad con contacto directo con la autoridad.'],
  salud: ['No hay medicamentos en la clínica desde hace meses y hay personas enfermas.', 'Necesitamos una unidad móvil de salud para consultas básicas.', 'La ambulancia tarda horas en llegar a nuestra localidad.'],
  educacion: ['La secundaria no tiene maestros suficientes desde el inicio del ciclo.', 'Propongo abrir la biblioteca por las tardes para los estudiantes.', 'Faltan becas para estudiantes de preparatoria que trabajan.'],
  transporte: ['Las rutas de camión dejan de pasar después de las ocho de la noche.', 'Hay baches grandes en la avenida principal y es peligroso para peatones.', 'Un proyecto de ciclovía conectaría las escuelas y ahorraría pasaje.'],
  'medio-ambiente': ['Hay contaminación y humo por quema de basura en el terreno vecino.', 'Un huerto comunitario con composta aprovecharía el terreno baldío.', 'Faltan árboles y reforestación en el parque de la colonia.'],
  servicios: ['El alumbrado público lleva meses sin funcionar en toda la calle.', 'La recolección de basura pasa una sola vez por semana.', 'Hay apagones constantes y no hay internet estable.'],
  economia: ['Hay desempleo y pocos negocios abiertos en la zona.', 'Un mercado local daría espacio a los productores de la zona.', 'Pedimos apoyos y créditos para quienes quieren emprender.'],
};
const PLACES: [string, string, number, Topic][] = [   // [estado, municipio, voces, tema principal]
  ['09', '09007', 60, 'agua'], ['14', '14039', 45, 'transporte'], ['19', '19039', 40, 'seguridad'], ['21', '21114', 25, 'servicios'],
  ['12', '12001', 20, 'salud'], ['07', '07101', 15, 'servicios'], ['26', '26030', 8, 'agua'], ['20', '20067', 3, 'salud'],
];
const TYPES: VoiceType[] = ['queja', 'necesidad', 'proyecto', 'idea'];
const DAY = 86_400_000;

let seed = 7;
const rnd = (): number => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const TOPICS = Object.keys(TEXTS) as Topic[];

function build(): Voice[] {
  const out: Voice[] = [];
  const push = (stateId: string, municipalityId: string, topic: Topic, daysAgo: number): void => {
    const text = TEXTS[topic][Math.floor(rnd() * 3)]!;
    out.push({
      id: `ejemplo-d-${String(out.length + 1).padStart(3, '0')}`, type: TYPES[Math.floor(rnd() * 4)]!, category: topic, stateId, municipalityId,
      title: text.replace(/[.,]$/, ''), description: `${text} Ejemplo para demostración del panel.`,
      createdAt: new Date(Date.now() - daysAgo * DAY - Math.floor(rnd() * 12) * 3_600_000).toISOString(),
    });
  };
  PLACES.forEach(([s, m, n, main]) => {
    for (let i = 0; i < n; i++) push(s, m, rnd() < 0.55 ? main : TOPICS[Math.floor(rnd() * TOPICS.length)]!, Math.floor(rnd() * 90));
  });
  for (let i = 0; i < 9; i++) push('09', '09007', 'agua', Math.floor(rnd() * 5));   // repunte reciente para ilustrar una alerta
  return out;
}

export const DEMO_VOICES: Voice[] = build();
