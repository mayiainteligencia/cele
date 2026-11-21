import { CATEGORIES, VOICE_TYPES, categoryLabel, typeLabel } from '../data/catalogs';
import { loadMunicipalities, statesList } from '../data/geo';
import { VOICES_CHANGED, bus } from '../state/events';
import { isExample, voicesService } from '../services/voicesService';
import type { Voice, VoiceCategory, VoiceFilter, VoiceType } from '../types';
import { icon } from './icons';

const PAGE = 6;
const escapeHtml = (s: string): string => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
const fmtDate = (iso: string): string => new Date(iso).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });

export async function mountWall(root: HTMLElement): Promise<void> {
  const states = await statesList().catch(() => []);
  const stateName = new Map(states.map((s) => [s.id, s.name]));
  const munName = new Map<string, string>();

  root.innerHTML = `
    <div class="filters" role="group" aria-label="Filtrar voces">
      <div class="field"><label class="field__label" for="w-type">Tipo</label><select id="w-type"><option value="">Todos los tipos</option>${VOICE_TYPES.map((t) => `<option value="${t.id}">${t.label}</option>`).join('')}</select></div>
      <div class="field"><label class="field__label" for="w-state">Estado</label><select id="w-state"><option value="">Todos los estados</option>${states.map((s) => `<option value="${s.id}">${s.name}</option>`).join('')}</select></div>
      <div class="field"><label class="field__label" for="w-cat">Categoría</label><select id="w-cat"><option value="">Todas las categorías</option>${CATEGORIES.map((c) => `<option value="${c.id}">${c.label}</option>`).join('')}</select></div>
      <button class="btn btn--quiet filters__clear" type="button" id="w-clear">Quitar filtros</button>
    </div>
    <p class="wall__count" id="w-count" role="status" aria-live="polite"></p>
    <ul class="wall" id="w-list"></ul>
    <div class="wall__more"><button class="btn" type="button" id="w-more" hidden>Ver más voces</button></div>`;

  const q = <T extends HTMLElement>(id: string) => root.querySelector<T>(`#${id}`)!;
  const typeEl = q<HTMLSelectElement>('w-type'), stateEl = q<HTMLSelectElement>('w-state'), catEl = q<HTMLSelectElement>('w-cat');
  const list = q('w-list'), count = q('w-count'), more = q<HTMLButtonElement>('w-more');
  let shown = PAGE;
  let voices: Voice[] = [];

  const filter = (): VoiceFilter => ({ type: (typeEl.value || undefined) as VoiceType | undefined, stateId: stateEl.value || undefined, category: (catEl.value || undefined) as VoiceCategory | undefined });

  async function resolveMunicipalities(vs: Voice[]): Promise<void> {
    const need = [...new Set(vs.map((v) => v.stateId))].filter((id) => !vs.every((v) => v.stateId !== id || munName.has(v.municipalityId)));
    await Promise.all(need.map(async (id) => {
      try { (await loadMunicipalities(id)).features.forEach((f) => munName.set(f.properties.municipio_id, f.properties.nombre)); } catch { /* sin nombre de municipio: se muestra solo el estado */ }
    }));
  }

  function card(v: Voice): string {
    const place = [munName.get(v.municipalityId), stateName.get(v.stateId)].filter(Boolean).join(', ');
    const text = v.description.length > 190 ? `${v.description.slice(0, 190).trimEnd()}…` : v.description;
    return `<li class="voice"><article aria-labelledby="v-${v.id}">
      <header class="voice__head"><span class="tag tag--${v.type}">${icon(v.type, 16)}${typeLabel(v.type)}</span><span class="voice__cat">${icon(v.category, 16)}${categoryLabel(v.category)}</span>${isExample(v) ? '<span class="voice__example" title="Voz de ejemplo para mostrar cómo se verá el muro">Ejemplo</span>' : ''}</header>
      <h3 class="voice__title" id="v-${v.id}">${escapeHtml(v.title)}</h3><p class="voice__text">${escapeHtml(text)}</p>
      <footer class="voice__foot"><span>${icon('pin', 16)}${escapeHtml(place || 'México')}</span><time datetime="${v.createdAt}">${fmtDate(v.createdAt)}</time></footer></article></li>`;
  }

  function render(): void {
    const slice = voices.slice(0, shown);
    list.innerHTML = slice.map(card).join('');
    count.textContent = voices.length ? `Mostrando ${slice.length} de ${voices.length} ${voices.length === 1 ? 'voz' : 'voces'}.` : '';
    more.hidden = voices.length <= shown;
    if (!voices.length) list.innerHTML = '<li class="wall__empty"><strong>Todavía no hay voces con estos filtros.</strong><p>Prueba quitar un filtro, o sé quien abra la conversación en este lugar.</p><a class="btn btn--primary" href="#compartir">Compartir mi voz</a></li>';
  }

  async function load(): Promise<void> {
    list.setAttribute('aria-busy', 'true');
    list.innerHTML = '<li class="skeleton" aria-hidden="true"></li><li class="skeleton" aria-hidden="true"></li>';
    try {
      voices = await voicesService.list(filter()) as Voice[];
      await resolveMunicipalities(voices.slice(0, shown + PAGE));
      render();
    } catch {
      list.innerHTML = '<li class="wall__empty"><strong>No se pudieron cargar las voces.</strong><p>Recarga la página para intentar de nuevo.</p></li>';
    } finally { list.removeAttribute('aria-busy'); }
  }

  [typeEl, stateEl, catEl].forEach((el) => el.addEventListener('change', () => { shown = PAGE; void load(); }));
  q('w-clear').addEventListener('click', () => { typeEl.value = ''; stateEl.value = ''; catEl.value = ''; shown = PAGE; void load(); });
  more.addEventListener('click', async () => { shown += PAGE; await resolveMunicipalities(voices.slice(0, shown)); render(); });
  bus.addEventListener(VOICES_CHANGED, () => { typeEl.value = ''; stateEl.value = ''; catEl.value = ''; shown = PAGE; void load(); });
  await load();
}
