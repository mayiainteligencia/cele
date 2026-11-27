import type { AnalyzedVoice } from '../types';

/**
 * Datos agregados del panel. Funciones puras: reciben voces ya clasificadas y devuelven números; no tocan la interfaz.
 * Regla de privacidad: ningún grupo de menos de K_MIN voces se devuelve como cifra.
 */
export const K_MIN = 5;
/** Alerta temprana: un tema en un municipio, en los últimos `recentDays`, con al menos `minRecent` voces,
 *  que sea `ratio` veces el promedio semanal de las `baselineWeeks` semanas anteriores y al menos `minExtra` voces por encima de él. */
export const ALERT_RULE = { recentDays: 7, baselineWeeks: 4, minRecent: K_MIN, ratio: 2, minExtra: 3 };
/** Población por clave de estado/municipio (INEGI). Vacío en la Fase 1: la métrica "por 100 mil habitantes" queda desactivada. */
export const POPULATION: Record<string, number> = {};

export type Metric = 'volumen' | 'urgencia' | 'tasa';
export interface Filters { stateId: string; municipalityId: string; topic: string; kind: string; from: string; to: string }   // '' = sin filtro; fechas AAAA-MM-DD
export const emptyFilters = (): Filters => ({ stateId: '', municipalityId: '', topic: '', kind: '', from: '', to: '' });

const DAY = 86_400_000;
const startOf = (d: string): number => Date.parse(`${d}T00:00:00`);
const endOf = (d: string): number => Date.parse(`${d}T23:59:59.999`);
const time = (v: AnalyzedVoice): number => Date.parse(v.createdAt);

function tally<T>(items: T[], key: (x: T) => string): Record<string, number> {
  const out: Record<string, number> = {};
  items.forEach((x) => { const k = key(x); out[k] = (out[k] ?? 0) + 1; });
  return out;
}
const ratio = (part: number, whole: number): number => (whole ? Math.round((100 * part) / whole) : 0);

/** Voces que cumplen los filtros. `skip` ignora algunos (p. ej. el tema, para listar todos los temas). */
export function select(vs: AnalyzedVoice[], f: Filters, skip: { topic?: boolean } = {}): AnalyzedVoice[] {
  const lo = f.from ? startOf(f.from) : -Infinity, hi = f.to ? endOf(f.to) : Infinity;
  return vs.filter((v) => {
    const t = time(v);
    return t >= lo && t <= hi && (!f.stateId || v.stateId === f.stateId) && (!f.municipalityId || v.municipalityId === f.municipalityId)
      && (skip.topic || !f.topic || v.analysis.topic === f.topic) && (!f.kind || v.analysis.kind === f.kind);
  });
}

/* ───── Mapa de calor ───── */
export interface HeatCell { n: number; value: number; shown: boolean }
export function heat(vs: AnalyzedVoice[], f: Filters, level: 'estado' | 'municipio', metric: Metric): Record<string, HeatCell> {
  const base = select(vs, { ...f, municipalityId: '', stateId: level === 'estado' ? '' : f.stateId });
  const groups: Record<string, AnalyzedVoice[]> = {};
  base.forEach((v) => (groups[level === 'estado' ? v.stateId : v.municipalityId] ??= []).push(v));
  const out: Record<string, HeatCell> = {};
  for (const [id, g] of Object.entries(groups)) {
    const n = g.length, pop = POPULATION[id];
    const value = metric === 'urgencia' ? ratio(g.filter((v) => v.analysis.urgency === 'alta').length, n) : metric === 'tasa' ? (pop ? (n / pop) * 100_000 : 0) : n;
    out[id] = { n, value, shown: n >= K_MIN && (metric !== 'tasa' || !!pop) };
  }
  return out;
}

/* ───── Temas principales y cambio contra el periodo anterior ───── */
export interface TopicRow { topic: string; n: number; prev: number | null; delta: number | null }
export function topics(vs: AnalyzedVoice[], f: Filters, now = Date.now()): { rows: TopicRow[]; hidden: number; hasPrevious: boolean } {
  const cur = tally(select(vs, f, { topic: true }), (v) => v.analysis.topic);
  let prev: Record<string, number> | null = null;
  if (f.from) {
    const lo = startOf(f.from), hi = f.to ? endOf(f.to) : now, len = hi - lo;
    prev = tally(select(vs, { ...f, from: '', to: '' }, { topic: true }).filter((v) => time(v) >= lo - len - 1 && time(v) <= lo - 1), (v) => v.analysis.topic);
  }
  const rows = Object.entries(cur).filter(([, n]) => n >= K_MIN).sort((a, b) => b[1] - a[1]).map(([topic, n]) => {
    const p = prev ? (prev[topic] ?? 0) : null;
    return { topic, n, prev: p, delta: p !== null && p >= K_MIN ? Math.round((100 * (n - p)) / p) : null };
  });
  return { rows, hidden: Object.values(cur).filter((n) => n < K_MIN).length, hasPrevious: !!prev };
}

/* ───── Serie de tiempo por tema ───── */
export interface SeriesLine { topic: string; total: number; counts: number[] }
export interface Series { labels: string[]; days: number; lines: SeriesLine[]; hidden: number }
export function series(vs: AnalyzedVoice[], f: Filters, now = Date.now()): Series | null {
  const sel = select(vs, f);
  const totals = tally(sel, (v) => v.analysis.topic);
  const shown = Object.entries(totals).filter(([, n]) => n >= K_MIN).sort((a, b) => b[1] - a[1]);
  if (!shown.length) return null;
  const start = new Date(f.from ? startOf(f.from) : Math.min(...sel.map(time)));
  start.setHours(0, 0, 0, 0);
  const hi = f.to ? endOf(f.to) : now;
  const span = Math.max(1, Math.ceil((hi - start.getTime()) / DAY));
  const days = span <= 14 ? 1 : 7, nb = Math.ceil(span / days);
  const lines = shown.slice(0, 4).map(([topic, total]) => {
    const counts = new Array<number>(nb).fill(0);
    sel.filter((v) => v.analysis.topic === topic).forEach((v) => { const i = Math.floor((time(v) - start.getTime()) / (days * DAY)); if (i >= 0 && i < nb) counts[i]!++; });
    return { topic, total, counts };
  });
  const labels = Array.from({ length: nb }, (_, i) => new Date(start.getTime() + i * days * DAY).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }));
  return { labels, days, lines, hidden: Object.keys(totals).length - lines.length };
}

/* ───── Alertas tempranas ───── */
export interface Alert { stateId: string; municipalityId: string; topic: string; recent: number; baselinePerWeek: number }
export function alerts(vs: AnalyzedVoice[], f: Filters, now = Date.now()): Alert[] {
  const { recentDays, baselineWeeks, minRecent, ratio: r, minExtra } = ALERT_RULE;
  const cut = now - recentDays * DAY, old = cut - baselineWeeks * 7 * DAY;
  const groups = new Map<string, { a: Alert; base: number }>();
  select(vs, { ...f, from: '', to: '' }).forEach((v) => {
    const t = time(v);
    if (t > now || t <= old) return;
    const key = `${v.municipalityId}|${v.analysis.topic}`;
    const g = groups.get(key) ?? { a: { stateId: v.stateId, municipalityId: v.municipalityId, topic: v.analysis.topic, recent: 0, baselinePerWeek: 0 }, base: 0 };
    if (t > cut) g.a.recent++; else g.base++;
    groups.set(key, g);
  });
  return [...groups.values()].map(({ a, base }) => ({ ...a, baselinePerWeek: base / baselineWeeks }))
    .filter((a) => a.recent >= minRecent && a.recent >= r * a.baselinePerWeek && a.recent - a.baselinePerWeek >= minExtra)
    .sort((a, b) => b.recent - a.recent);
}

/* ───── ODS ───── */
export function sdgs(vs: AnalyzedVoice[], f: Filters): { rows: { sdg: number | null; n: number }[]; hidden: number } {
  const t = tally(select(vs, f), (v) => String(v.analysis.sdg ?? 0));
  const all = Object.entries(t).map(([k, n]) => ({ sdg: Number(k) || null, n }));
  return { rows: all.filter((x) => x.n >= K_MIN).sort((a, b) => b.n - a.n), hidden: all.filter((x) => x.n < K_MIN).length };
}

/* ───── Calidad y sesgos (sobre todas las voces del conjunto, sin filtros) ───── */
export function quality(vs: AnalyzedVoice[]) {
  const byState = tally(vs, (v) => v.stateId), byMun = tally(vs, (v) => v.municipalityId);
  const states = Object.entries(byState), muns = Object.entries(byMun);
  const top = states.sort((a, b) => b[1] - a[1])[0];
  return {
    total: vs.length,
    statesWith5: states.filter(([, n]) => n >= K_MIN).sort((a, b) => b[1] - a[1]).map(([id, n]) => ({ id, n })),
    statesSome: states.filter(([, n]) => n < K_MIN).length,
    munsWith5: muns.filter(([, n]) => n >= K_MIN).sort((a, b) => b[1] - a[1]).map(([id, n]) => ({ id, n, stateId: vs.find((v) => v.municipalityId === id)!.stateId })),
    munsSome: muns.filter(([, n]) => n < K_MIN).length,
    topStateShare: top && top[1] >= K_MIN ? { id: top[0], pct: ratio(top[1], vs.length) } : null,
    topicAutoPct: ratio(vs.filter((v) => v.analysis.auto.topic).length, vs.length),
    kindAutoPct: ratio(vs.filter((v) => v.analysis.auto.kind).length, vs.length),
  };
}

/* ───── CSV de agregados (nunca contactos ni textos de voces) ───── */
export function toCsv(vs: AnalyzedVoice[], f: Filters, name: { state: (id: string) => string; mun: (id: string) => string }): { csv: string; rows: number } {
  const sel = select(vs, f);
  const q = (x: string | number): string => { const s = String(x); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const lines: string[] = [];
  const add = (level: string, stateId: string, munId: string, topic: string, g: AnalyzedVoice[]): void => {
    if (g.length < K_MIN) return;
    lines.push([level, stateId, name.state(stateId), munId, munId ? name.mun(munId) : '', topic, g.length, ratio(g.filter((v) => v.analysis.urgency === 'alta').length, g.length), f.kind, f.from, f.to].map(q).join(','));
  };
  const groupBy = (key: (v: AnalyzedVoice) => string): Map<string, AnalyzedVoice[]> => {
    const m = new Map<string, AnalyzedVoice[]>();
    sel.forEach((v) => { const k = key(v); m.set(k, [...(m.get(k) ?? []), v]); });
    return m;
  };
  groupBy((v) => `${v.stateId}|${v.analysis.topic}`).forEach((g, k) => { const [s, t] = k.split('|') as [string, string]; add('estado', s, '', t, g); });
  groupBy((v) => `${v.stateId}|${v.municipalityId}|${v.analysis.topic}`).forEach((g, k) => { const [s, m, t] = k.split('|') as [string, string, string]; add('municipio', s, m, t, g); });
  const head = 'nivel,estado_id,estado,municipio_id,municipio,tema,voces,urgencia_alta_pct,filtro_tipo,desde,hasta';
  return { csv: [head, ...lines].join('\n'), rows: lines.length };
}
