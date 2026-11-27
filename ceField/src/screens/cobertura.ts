import { icon } from '../components/icons';
import { createSectionMap, type SectionMap } from '../components/sectionMap';
import { demoBadge, emptyBox, errorBox, esc, loadingBox } from '../components/ui';
import { BRIGADISTAS, COVERAGE_LABEL, DAYS, brigadistaName, coverageOf, dayLabel } from '../data/demo';
import { go, retryTerritory, state } from '../state';
import type { Coverage } from '../types';
import { approxNote, covChip, pending, progress } from './shared';
import { syncChip } from './visita';

export function cobertura(root: HTMLElement): () => void {
  const head = `<header class="screen__head"><h1 id="t-cob">Mapa de cobertura</h1>${demoBadge()}</header>`;
  const wrap = (inner: string): string => `<section class="screen screen--wide" aria-labelledby="t-cob">${head}${inner}</section>`;
  if (!state.municipioId) {
    root.innerHTML = wrap(emptyBox('Aún no elegiste territorio', 'Elige estado y municipio para ver la cobertura.', '<button type="button" class="btn btn--primary" data-act="inicio">Elegir territorio</button>'));
    root.querySelector('[data-act=inicio]')!.addEventListener('click', () => go('inicio'));
    return () => {};
  }
  if (state.load === 'loading') { root.innerHTML = wrap(loadingBox('Cargando el mapa de secciones')); return () => {}; }
  if (state.load === 'error') {
    root.innerHTML = wrap(errorBox(state.loadError));
    root.querySelector('[data-act=retry]')!.addEventListener('click', () => void retryTerritory());
    return () => {};
  }
  if (!state.sections.length || !state.municipioFeature) { root.innerHTML = wrap(emptyBox('Sin secciones en este municipio', 'No se pudieron generar secciones de demostración para este territorio. Prueba con otro municipio.')); return () => {}; }

  root.innerHTML = wrap(`
    <p class="lead">${esc(state.municipioName)}, ${esc(state.stateName)}</p>
    <div class="toolbar">
      <label class="field field--inline"><span>${icon('user', 18)}Brigadista</span>
        <select id="fb"><option value="all">Todos</option>${BRIGADISTAS.map((b) => `<option value="${b.id}">${b.name}</option>`).join('')}</select></label>
      <label class="field field--inline"><span>${icon('calendar', 18)}Día</span>
        <select id="fd"><option value="all">Todos</option>${DAYS.map((d) => `<option value="${d.id}">${d.short}</option>`).join('')}</select></label>
    </div>
    ${state.approx ? approxNote : ''}
    <ul class="legend" aria-label="Leyenda de cobertura" id="legend"></ul>
    <div class="cobgrid">
      <div class="map map--cov" id="map"></div>
      <aside class="card side" id="side" aria-live="polite" aria-label="Sección elegida"></aside>
    </div>`);
  const fb = root.querySelector<HTMLSelectElement>('#fb')!, fd = root.querySelector<HTMLSelectElement>('#fd')!;
  fb.value = state.filterB; fd.value = state.filterD;
  const side = root.querySelector<HTMLElement>('#side')!, legend = root.querySelector<HTMLElement>('#legend')!;

  const visibleSet = (): Set<string> => new Set(state.sections.filter((s) => (state.filterB === 'all' || s.brigadistaId === state.filterB) && (state.filterD === 'all' || s.dayId === state.filterD)).map((s) => s.id));
  const paintLegend = (vis: Set<string>): void => {
    const n: Record<Coverage, number> = { 'sin-tocar': 0, parcial: 0, cubierta: 0 };
    state.sections.forEach((s) => { if (vis.has(s.id)) n[coverageOf(s)]++; });
    legend.innerHTML = (['sin-tocar', 'parcial', 'cubierta'] as Coverage[]).map((c) => `<li><i class="sw sw--${c}" aria-hidden="true"></i>${COVERAGE_LABEL[c]}<b>${n[c]}</b></li>`).join('') + `<li class="legend__total">${vis.size} de ${state.sections.length} secciones</li>`;
  };
  const paintSide = (): void => {
    const vis = visibleSet();
    const s = state.sections.find((x) => x.id === state.selectedId);
    if (!s) {
      side.innerHTML = vis.size ? emptyBox('Elige una sección', 'Toca una sección del mapa para ver su detalle.').replace('statebox"', 'statebox statebox--small"')
        : emptyBox('Ninguna sección con estos filtros', 'Cambia el brigadista o el día para ver secciones.');
      return;
    }
    const visits = state.visits.filter((v) => v.sectionId === s.id && v.municipioId === state.municipioId);
    side.innerHTML = `
      <h2 class="card__title">Sección ${s.id} ${covChip(s)}</h2>
      <p class="rcard__why">${esc(s.motive)}</p>
      <dl class="kv">
        <div><dt>Prioridad</dt><dd>${s.score} de 100</dd></div>
        <div><dt>Calles pendientes</dt><dd>${pending(s)} de ${s.streetsTotal}</dd></div>
        <div><dt>Brigadista</dt><dd>${esc(brigadistaName(s.brigadistaId))}</dd></div>
        <div><dt>Día asignado</dt><dd>${esc(dayLabel(s.dayId))}</dd></div>
      </dl>
      ${progress(s)}
      <h3 class="side__sub">Visitas de este dispositivo</h3>
      ${visits.length ? `<ul class="hist hist--tight">${visits.slice(0, 4).map((v) => `<li><span>${new Intl.DateTimeFormat('es-MX', { hour: '2-digit', minute: '2-digit' }).format(v.at)}</span>${syncChip(v.status)}</li>`).join('')}</ul>` : '<p class="hint">Ninguna todavía.</p>'}
      <p class="hint">Puntaje y avance simulados para la demostración.</p>`;
  };
  const apply = (): void => { const v = visibleSet(); paintLegend(v); map.setVisible(v); if (state.selectedId && !v.has(state.selectedId)) { state.selectedId = ''; map.select(''); } paintSide(); };

  const map: SectionMap = createSectionMap(root.querySelector<HTMLElement>('#map')!, {
    sections: state.sections, municipio: state.municipioFeature, selectedId: state.selectedId, approx: state.approx,
    onSelect: (id) => { state.selectedId = id; map.select(id); paintSide(); },
  });
  fb.addEventListener('change', () => { state.filterB = fb.value; apply(); });
  fd.addEventListener('change', () => { state.filterD = fd.value; apply(); });
  apply();
  return () => map.destroy();
}
