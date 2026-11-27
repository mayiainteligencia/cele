import type { Coverage, Factors, Section } from '../types';
import type { SectionFeature } from './sections';

/**
 * TODO DATOS DE DEMOSTRACIÓN. Las "secciones" son celdas de una cuadrícula generada dentro del municipio elegido;
 * no son secciones electorales reales y los puntajes son simulados con una semilla fija por municipio.
 */
export const BRIGADISTAS = [
  { id: 'b1', name: 'Brigadista 1' },
  { id: 'b2', name: 'Brigadista 2' },
  { id: 'b3', name: 'Brigadista 3' },
  { id: 'b4', name: 'Brigadista 4' },
] as const;
export const ME = 'b1';

export const DAYS = [
  { id: 'hoy', short: 'Hoy', offset: 0 },
  { id: 'manana', short: 'Mañana', offset: 1 },
  { id: 'pasado', short: 'Pasado mañana', offset: 2 },
] as const;
export const dayLabel = (id: string): string => {
  const d = DAYS.find((x) => x.id === id);
  if (!d) return '';
  const date = new Date(); date.setDate(date.getDate() + d.offset);
  return `${d.short}, ${new Intl.DateTimeFormat('es-MX', { weekday: 'long', day: 'numeric', month: 'short' }).format(date)}`;
};
export const brigadistaName = (id: string): string => BRIGADISTAS.find((b) => b.id === id)?.name ?? '';

export const THEMES = ['Agua', 'Seguridad', 'Salud', 'Empleo', 'Transporte', 'Servicios públicos', 'Educación', 'Otro'];

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hash = (s: string): number => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

export const coverageOf = (s: Pick<Section, 'streetsDone' | 'streetsTotal'>): Coverage =>
  s.streetsDone === 0 ? 'sin-tocar' : s.streetsDone >= s.streetsTotal ? 'cubierta' : 'parcial';
export const COVERAGE_LABEL: Record<Coverage, string> = { 'sin-tocar': 'Sin tocar', parcial: 'Parcial', cubierta: 'Cubierta' };
export const progressPct = (s: Section): number => Math.round((s.streetsDone / s.streetsTotal) * 100);

const PHRASE: Record<keyof Factors, string> = {
  persuadibles: 'muchos votantes persuadibles', participacion: 'participación baja', margen: 'margen cerrado', cobertura: 'poca cobertura hasta ahora',
};

export function generateSections(municipioId: string, features: SectionFeature[]): Section[] {
  if (!features.length) return [];
  const cells = features.map((f) => ({ f, cx: f.properties.lab[0], cy: f.properties.lab[1] }));
  const rnd = mulberry32(hash(municipioId));
  // Zonas de brigada: cuatro bandas de oeste a este; los días se reparten de sur a norte dentro de cada banda.
  const byLng = [...cells].sort((a, b) => a.cx - b.cx);
  const per = Math.ceil(byLng.length / 4);
  const meta = new Map<{ cx: number; cy: number }, { b: string; d: string }>();
  BRIGADISTAS.forEach((b, bi) => {
    const band = byLng.slice(bi * per, (bi + 1) * per).sort((p, q) => p.cy - q.cy);
    band.forEach((c, i) => meta.set(c, { b: b.id, d: DAYS[Math.min(2, Math.floor((i / band.length) * 3))].id }));
  });
  const ordered = [...cells].sort((a, b) => b.cy - a.cy || a.cx - b.cx);
  return ordered.map((c, i): Section => {
    const total = 6 + Math.floor(rnd() * 13);
    const r = rnd();
    const done = r < 0.3 ? 0 : r < 0.78 ? 1 + Math.floor(rnd() * (total - 1)) : total;
    const f: Factors = {
      persuadibles: Math.round(15 + rnd() * 85), participacion: Math.round(10 + rnd() * 90), margen: Math.round(10 + rnd() * 90),
      cobertura: Math.round(100 - (done / total) * 100),
    };
    const score = Math.round(f.persuadibles * 0.3 + f.participacion * 0.25 + f.margen * 0.25 + f.cobertura * 0.2);
    const top = (Object.entries(f) as [keyof Factors, number][]).sort((a, b) => b[1] - a[1]);
    const motive = top[0][1] < 40 ? 'Prioridad baja en todos los factores' :
      (PHRASE[top[0][0]][0].toUpperCase() + PHRASE[top[0][0]].slice(1)) + ', ' + PHRASE[top[1][0]];
    const m = meta.get(c)!;
    return {
      id: c.f.properties.seccion, n: i + 1, center: c.f.properties.lab, geometry: c.f.geometry,
      score, factors: f, motive, streetsTotal: total, streetsDone: done, brigadistaId: m.b, dayId: m.d,
    };
  });
}
