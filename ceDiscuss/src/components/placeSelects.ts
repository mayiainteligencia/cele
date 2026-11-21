import { municipalitiesList, statesList } from '../data/geo';
import { location } from '../state/location';

/** Vincula un par de <select> (estado y municipio) al lugar compartido. Es la alternativa accesible al mapa. */
export async function bindPlaceSelects(stateEl: HTMLSelectElement, munEl: HTMLSelectElement): Promise<void> {
  const fillStates = async () => {
    try {
      const list = await statesList();
      stateEl.innerHTML = '<option value="">Elige un estado</option>' + list.map((s) => `<option value="${s.id}">${s.name}</option>`).join('');
      stateEl.value = location.get().stateId;
    } catch {
      stateEl.innerHTML = '<option value="">No se pudieron cargar los estados</option>';
    }
  };
  let token = 0;
  const fillMunicipalities = async (stateId: string, selected: string) => {
    const mine = ++token;
    if (!stateId) { munEl.innerHTML = '<option value="">Primero elige un estado</option>'; munEl.disabled = true; return; }
    munEl.disabled = true;
    munEl.innerHTML = '<option value="">Cargando municipios…</option>';
    try {
      const list = await municipalitiesList(stateId);
      if (mine !== token) return;   // llegó una respuesta vieja
      munEl.innerHTML = '<option value="">Elige un municipio</option>' + list.map((m) => `<option value="${m.id}">${m.name}</option>`).join('');
      munEl.value = selected;
      munEl.disabled = false;
    } catch {
      if (mine === token) munEl.innerHTML = '<option value="">No se pudieron cargar los municipios</option>';
    }
  };

  await fillStates();
  await fillMunicipalities(location.get().stateId, location.get().municipalityId);
  stateEl.addEventListener('change', () => location.setState(stateEl.value));
  munEl.addEventListener('change', () => location.setMunicipality(munEl.value));
  location.subscribe((s, changed) => {
    if (stateEl.value !== s.stateId) stateEl.value = s.stateId;
    if (changed === 'state' || changed === 'reset') void fillMunicipalities(s.stateId, '');
    else if (munEl.value !== s.municipalityId) munEl.value = s.municipalityId;
  });
}
