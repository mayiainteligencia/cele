import type { Feature, Geometry } from 'geojson';
import { generateSections } from './data/demo';
import { loadSectionGeometry } from './data/sections';
import { loadMunicipalities, loadStates } from './data/geo';
import type { Role, Section, SyncStatus, Visit } from './types';

export type Screen = 'inicio' | 'ruta' | 'visita' | 'cobertura';
export type Load = 'idle' | 'loading' | 'ready' | 'error';

export interface AppState {
  role: Role;
  screen: Screen;
  online: boolean;
  stateId: string; stateName: string;
  municipioId: string; municipioName: string;
  load: Load; loadError: string;
  sections: Section[];
  municipioFeature: Feature<Geometry> | null;
  approx: boolean;             // true = forma aproximada (Voronoi), no cartografía oficial
  selectedId: string;
  visitSectionId: string;      // sección con la que se abre "Registrar visita" (solo si se llegó desde la ruta)
  filterB: string; filterD: string;
  visits: Visit[];
}

const VISITS_KEY = 'cefield:visits:v1';
const readVisits = (): Visit[] => { try { return JSON.parse(localStorage.getItem(VISITS_KEY) || '[]') as Visit[]; } catch { return []; } };

export const state: AppState = {
  role: 'brigadista', screen: 'inicio', online: navigator.onLine,
  stateId: '', stateName: '', municipioId: '', municipioName: '',
  load: 'idle', loadError: '', sections: [], municipioFeature: null, approx: false,
  selectedId: '', visitSectionId: '', filterB: 'all', filterD: 'all', visits: readVisits(),
};

type Topic = 'shell' | 'screen' | 'visits';
const subs = new Set<(t: Topic) => void>();
export const subscribe = (fn: (t: Topic) => void): (() => void) => { subs.add(fn); return () => subs.delete(fn); };
const emit = (t: Topic): void => subs.forEach((f) => f(t));

export const go = (screen: Screen): void => { state.screen = screen; emit('screen'); };
export const setRole = (role: Role): void => { state.role = role; emit('shell'); };

let loadToken = 0;
export async function setTerritory(stateId: string, municipioId: string): Promise<void> {
  const token = ++loadToken;
  state.stateId = stateId; state.municipioId = municipioId;
  state.selectedId = ''; state.visitSectionId = ''; state.filterB = 'all'; state.filterD = 'all';
  state.load = 'loading'; state.loadError = ''; state.sections = []; state.municipioFeature = null;
  emit('shell'); emit('screen');
  try {
    const [states, muns] = await Promise.all([loadStates(), loadMunicipalities(stateId)]);
    if (token !== loadToken) return;
    const st = states.features.find((f) => f.properties.estado_id === stateId);
    const mun = muns.features.find((f) => f.properties.municipio_id === municipioId);
    if (!st || !mun) throw new Error('No se encontró el territorio elegido.');
    state.stateName = st.properties.nombre; state.municipioName = mun.properties.nombre;
    state.municipioFeature = mun as Feature<Geometry>;
    const geo = await loadSectionGeometry(stateId, municipioId, mun as Feature<Geometry>);
    if (token !== loadToken) return;
    state.approx = geo.approx;
    state.sections = generateSections(municipioId, geo.features);
    state.load = 'ready';
  } catch (e) {
    if (token !== loadToken) return;
    state.load = 'error';
    state.loadError = navigator.onLine ? (e instanceof Error ? e.message : 'Error desconocido') : 'Sin conexión: este territorio aún no se ha descargado en el dispositivo.';
  }
  emit('shell'); emit('screen');
}
export const retryTerritory = (): Promise<void> => setTerritory(state.stateId, state.municipioId);

/* ───── Visitas: se guardan en el dispositivo; la sincronización es SIMULADA (no hay backend) ───── */
const persist = (): void => { try { localStorage.setItem(VISITS_KEY, JSON.stringify(state.visits)); } catch { /* cuota llena: la lista en memoria sigue */ } };
export function addVisit(v: Omit<Visit, 'id' | 'at' | 'status' | 'municipioId'>): Visit {
  const visit: Visit = { ...v, id: `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`, municipioId: state.municipioId, at: Date.now(), status: 'device' };
  state.visits.unshift(visit); persist(); emit('visits');
  return visit;
}
const setStatus = (id: string, status: SyncStatus): void => { const v = state.visits.find((x) => x.id === id); if (v) { v.status = status; persist(); emit('visits'); } };
export function simulateSync(id: string): void {
  setTimeout(() => {
    setStatus(id, 'pending');
    setTimeout(() => { if (state.online) setStatus(id, 'synced'); }, 1400);
  }, 700);
}
window.addEventListener('online', () => { state.online = true; emit('shell'); state.visits.filter((v) => v.status !== 'synced').forEach((v) => setTimeout(() => setStatus(v.id, 'synced'), 900)); });
window.addEventListener('offline', () => { state.online = false; emit('shell'); });
