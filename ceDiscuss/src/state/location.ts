/** Lugar elegido: lo comparten el mapa, los selects del mapa y el formulario. Solo estado y municipio. */
export interface LocationState { stateId: string; municipalityId: string }
type Listener = (s: LocationState, changed: 'state' | 'municipality' | 'reset') => void;

let current: LocationState = { stateId: '', municipalityId: '' };
const listeners = new Set<Listener>();

export const location = {
  get: (): LocationState => current,
  subscribe(l: Listener): void { listeners.add(l); },
  setState(stateId: string): void {
    if (stateId === current.stateId) return;
    current = { stateId, municipalityId: '' };
    listeners.forEach((l) => l(current, stateId ? 'state' : 'reset'));
  },
  setMunicipality(municipalityId: string): void {
    if (municipalityId === current.municipalityId) return;
    current = { ...current, municipalityId };
    listeners.forEach((l) => l(current, 'municipality'));
  },
  reset(): void { current = { stateId: '', municipalityId: '' }; listeners.forEach((l) => l(current, 'reset')); },
};
