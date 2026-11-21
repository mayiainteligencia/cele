import type { Feature, FeatureCollection, Geometry } from 'geojson';
import type { Place } from '../types';

/** Misma geografía que ceNetwork (INEGI): 32 estados y 2,475 municipios, un archivo por estado que se baja al elegirlo. */
const BASE = import.meta.env.BASE_URL;
export interface StateProps { estado_id: string; nombre: string; slug: string; abrev: string }
export interface MunicipalityProps { estado_id: string; municipio_id: string; nombre: string }

let statesPromise: Promise<FeatureCollection<Geometry, StateProps>> | null = null;
const munCache = new Map<string, Promise<FeatureCollection<Geometry, MunicipalityProps>>>();

async function getJson<T>(path: string): Promise<T> {
  const r = await fetch(`${BASE}${path}`);
  if (!r.ok) throw new Error(`No se pudo cargar ${path} (${r.status})`);
  return (await r.json()) as T;
}

export function loadStates(): Promise<FeatureCollection<Geometry, StateProps>> {
  if (!statesPromise) statesPromise = getJson<FeatureCollection<Geometry, StateProps>>('geo/mx_estados.geojson').catch((e) => { statesPromise = null; throw e; });
  return statesPromise;
}

export async function statesList(): Promise<Place[]> {
  const fc = await loadStates();
  return fc.features.map((f) => ({ id: f.properties.estado_id, name: f.properties.nombre })).sort((a, b) => a.name.localeCompare(b.name, 'es'));
}

export async function loadMunicipalities(stateId: string): Promise<FeatureCollection<Geometry, MunicipalityProps>> {
  let p = munCache.get(stateId);
  if (!p) {
    p = loadStates().then((fc) => {
      const slug = fc.features.find((f) => f.properties.estado_id === stateId)?.properties.slug;
      if (!slug) throw new Error(`Estado desconocido: ${stateId}`);
      return getJson<FeatureCollection<Geometry, MunicipalityProps>>(`geo/municipios/${slug}.json`);
    });
    munCache.set(stateId, p);
    p.catch(() => munCache.delete(stateId));
  }
  return p;
}

export async function municipalitiesList(stateId: string): Promise<Place[]> {
  const fc = await loadMunicipalities(stateId);
  return fc.features.map((f) => ({ id: f.properties.municipio_id, name: f.properties.nombre })).sort((a, b) => a.name.localeCompare(b.name, 'es'));
}

/** [[oeste, sur], [este, norte]] de una geometría o colección. */
export function bounds(f: Feature<Geometry> | FeatureCollection<Geometry>): [[number, number], [number, number]] {
  let w = 180, s = 90, e = -180, n = -90;
  const visit = (c: unknown): void => {
    if (Array.isArray(c) && typeof c[0] === 'number') { w = Math.min(w, c[0]); e = Math.max(e, c[0]); s = Math.min(s, c[1] as number); n = Math.max(n, c[1] as number); }
    else if (Array.isArray(c)) c.forEach(visit);
  };
  const feats = f.type === 'FeatureCollection' ? f.features : [f];
  feats.forEach((x) => visit((x.geometry as { coordinates: unknown }).coordinates));
  return [[w, s], [e, n]];
}
