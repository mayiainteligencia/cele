import { Delaunay } from 'd3-delaunay';
import type { Feature, Geometry, MultiPolygon, Polygon } from 'geojson';
import polylabel from 'polylabel';
import polygonClipping from 'polygon-clipping';

/**
 * Geometría de secciones de un municipio, con carga bajo demanda.
 *  - REAL: public/geo/secciones/{estado}/{municipio}.json, generado por scripts/build-secciones.mjs a partir del
 *    shapefile oficial del INE. Solo existe si el municipio está en public/geo/secciones/index.json.
 *  - APROXIMADA: si no hay polígonos reales, un diagrama de Voronoi recortado al contorno del municipio.
 *    Se marca siempre como "Forma aproximada" y nunca se presenta como cartografía oficial.
 */
export interface SectionProps { seccion: string; lab: [number, number] }
export type SectionFeature = Feature<Polygon | MultiPolygon, SectionProps>;
export interface SectionGeometry { features: SectionFeature[]; approx: boolean }

const BASE = import.meta.env.BASE_URL;
type Manifest = Record<string, { n: number }>;
let manifest: Promise<Manifest> | null = null;
const loadManifest = (): Promise<Manifest> => {
  if (!manifest) manifest = fetch(`${BASE}geo/secciones/index.json`).then((r) => (r.ok ? (r.json() as Promise<Manifest>) : {})).catch(() => ({}));
  return manifest;
};

export async function loadSectionGeometry(estadoId: string, municipioId: string, municipio: Feature<Geometry>): Promise<SectionGeometry> {
  if ((await loadManifest())[municipioId]) {
    const r = await fetch(`${BASE}geo/secciones/${estadoId}/${municipioId}.json`);
    if (r.ok) {
      const fc = (await r.json()) as { features: SectionFeature[] };
      if (fc.features.length) return { features: fc.features, approx: false };
    }
  }
  return { features: approximateSections(municipioId, municipio), approx: true };
}

/* ───── Aproximación: Voronoi recortado al municipio ───── */
type Ring = [number, number][];
const polys = (g: Geometry): Ring[][] => (g.type === 'Polygon' ? [g.coordinates as Ring[]] : g.type === 'MultiPolygon' ? (g.coordinates as Ring[][]) : []);

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hash = (s: string): number => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
function inside(x: number, y: number, parts: Ring[][]): boolean {
  let c = false;
  for (const p of parts) for (const r of p) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i], [xj, yj] = r[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
const ringArea = (r: Ring): number => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] + r[i][0]) * (r[j][1] - r[i][1]); return Math.abs(a / 2); };

/** Punto interior de la sección (polylabel) sobre su parte más grande. */
export function labelPoint(g: Polygon | MultiPolygon): [number, number] {
  const parts = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
  const big = parts.reduce((a, b) => (ringArea(b[0] as Ring) > ringArea(a[0] as Ring) ? b : a));
  const p = polylabel(big as number[][][], 0.0001);
  return [p[0], p[1]];
}

/** Puntos de demostración dentro del municipio (muestreo con distancia mínima, semilla fija por municipio). */
function demoPoints(municipioId: string, parts: Ring[][], target: number): [number, number][] {
  let w = 180, s = 90, e = -180, n = -90;
  for (const p of parts) for (const [x, y] of p[0]) { w = Math.min(w, x); e = Math.max(e, x); s = Math.min(s, y); n = Math.max(n, y); }
  const rnd = mulberry32(hash(municipioId));
  let hit = 0; const G = 30;
  for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) if (inside(w + ((i + 0.5) / G) * (e - w), s + ((j + 0.5) / G) * (n - s), parts)) hit++;
  const area = (e - w) * (n - s) * Math.max(hit / (G * G), 0.02);
  const minD = Math.sqrt(area / target) * 0.75;
  const pts: [number, number][] = [];
  for (let k = 0; k < 6000 && pts.length < target; k++) {
    const x = w + rnd() * (e - w), y = s + rnd() * (n - s);
    if (!inside(x, y, parts)) continue;
    if (pts.every(([px, py]) => (px - x) ** 2 + (py - y) ** 2 >= minD * minD)) pts.push([x, y]);
  }
  return pts;
}

export function approximateSections(municipioId: string, municipio: Feature<Geometry>, target = 48): SectionFeature[] {
  const parts = polys(municipio.geometry);
  const pts = demoPoints(municipioId, parts, target);
  if (pts.length < 3) return [];
  let w = 180, s = 90, e = -180, n = -90;
  for (const p of parts) for (const [x, y] of p[0]) { w = Math.min(w, x); e = Math.max(e, x); s = Math.min(s, y); n = Math.max(n, y); }
  const padX = (e - w) * 0.02, padY = (n - s) * 0.02;
  const vor = Delaunay.from(pts).voronoi([w - padX, s - padY, e + padX, n + padY]);
  const mun = parts as unknown as polygonClipping.Geom;
  const out: { g: Polygon | MultiPolygon; c: [number, number] }[] = [];
  for (let i = 0; i < pts.length; i++) {
    const cell = vor.cellPolygon(i);
    if (!cell) continue;
    const clipped = polygonClipping.intersection([cell as Ring] as unknown as polygonClipping.Geom, mun);
    if (!clipped.length) continue;
    const g: Polygon | MultiPolygon = clipped.length === 1 ? { type: 'Polygon', coordinates: clipped[0] } : { type: 'MultiPolygon', coordinates: clipped };
    out.push({ g, c: labelPoint(g) });
  }
  // Numeración de arriba a abajo y de izquierda a derecha, para que sea estable.
  out.sort((a, b) => b.c[1] - a.c[1] || a.c[0] - b.c[0]);
  return out.map((o, i): SectionFeature => ({ type: 'Feature', properties: { seccion: `D-${String(i + 1).padStart(2, '0')}`, lab: o.c }, geometry: o.g }));
}
