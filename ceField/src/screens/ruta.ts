import { icon } from '../components/icons';
import { createSectionMap, type SectionMap } from '../components/sectionMap';
import { demoBadge, emptyBox, errorBox, esc, loadingBox } from '../components/ui';
import { dayLabel, ME, brigadistaName } from '../data/demo';
import { go, retryTerritory, state } from '../state';
import { approxNote, covChip, pending, progress } from './shared';

export function ruta(root: HTMLElement): () => void {
  let map: SectionMap | null = null;
  const head = (extra = ''): string => `<header class="screen__head"><h1 id="t-ruta">Ruta del día</h1>${demoBadge()}</header>${extra}`;
  if (!state.municipioId) {
    root.innerHTML = `<section class="screen" aria-labelledby="t-ruta">${head()}${emptyBox('Aún no elegiste territorio', 'Elige estado y municipio para ver las secciones que te tocan.', '<button type="button" class="btn btn--primary" data-act="inicio">Elegir territorio</button>')}</section>`;
    root.querySelector('[data-act=inicio]')!.addEventListener('click', () => go('inicio'));
    return () => {};
  }
  if (state.load === 'loading') { root.innerHTML = `<section class="screen" aria-labelledby="t-ruta">${head()}${loadingBox('Preparando tu ruta')}</section>`; return () => {}; }
  if (state.load === 'error') {
    root.innerHTML = `<section class="screen" aria-labelledby="t-ruta">${head()}${errorBox(state.loadError)}</section>`;
    root.querySelector('[data-act=retry]')!.addEventListener('click', () => void retryTerritory());
    return () => {};
  }
  const mine = state.sections.filter((s) => s.brigadistaId === ME && s.dayId === 'hoy').sort((a, b) => b.score - a.score);
  if (!mine.length) {
    root.innerHTML = `<section class="screen" aria-labelledby="t-ruta">${head()}${emptyBox('Sin secciones asignadas para hoy', 'En este municipio no hay secciones de demostración asignadas a tu ruta.')}</section>`;
    return () => {};
  }
  const left = mine.reduce((n, s) => n + pending(s), 0);
  const order = new Map(mine.map((s, i) => [s.id, i + 1]));
  root.innerHTML = `
    <section class="screen" aria-labelledby="t-ruta">
      ${head()}
      <p class="lead"><strong>${esc(brigadistaName(ME))}</strong> · ${esc(dayLabel('hoy'))} · ${esc(state.municipioName)}, ${esc(state.stateName)}</p>
      <p class="sumline">${mine.length} secciones · ${left} calles pendientes</p>
      <div class="seg" role="tablist" aria-label="Vista de la ruta">
        <button type="button" role="tab" aria-selected="true" data-v="lista">${icon('list')}Lista</button>
        <button type="button" role="tab" aria-selected="false" data-v="mapa">${icon('map')}Mapa</button>
      </div>
      <div id="v-lista" class="route">
        ${mine.map((s) => `
          <article class="rcard" data-id="${s.id}">
            <div class="rcard__top"><span class="rcard__n" aria-label="Parada ${order.get(s.id)}">${order.get(s.id)}</span>
              <div class="rcard__id"><h2>Sección ${s.id}</h2>${covChip(s)}</div>
              <div class="score" aria-label="Prioridad ${s.score} de 100"><b>${s.score}</b><small>de 100</small></div></div>
            <p class="rcard__why">${esc(s.motive)}</p>
            <p class="rcard__meta">${pending(s)} calles pendientes de ${s.streetsTotal}</p>
            ${progress(s)}
            <button type="button" class="btn btn--primary btn--big" data-visit="${s.id}">${icon('clipboard', 22)}Registrar visita</button>
          </article>`).join('')}
      </div>
      <div id="v-mapa" hidden>${state.approx ? approxNote : ''}<div class="map map--route" id="map"></div><p class="hint">El número de cada sección es su orden en tu ruta. Toca una sección para ver el detalle debajo.</p><div id="sel" class="card" aria-live="polite"></div></div>
    </section>`;
  const lista = root.querySelector<HTMLElement>('#v-lista')!, mapa = root.querySelector<HTMLElement>('#v-mapa')!;
  const selBox = root.querySelector<HTMLElement>('#sel')!;
  const showSel = (id: string): void => {
    const s = mine.find((x) => x.id === id)!;
    selBox.innerHTML = `<h2 class="card__title">Sección ${s.id} ${covChip(s)}</h2><p class="rcard__why">${esc(s.motive)}</p><p class="rcard__meta">Prioridad ${s.score} de 100 · ${pending(s)} calles pendientes de ${s.streetsTotal}</p>${progress(s)}<button type="button" class="btn btn--primary btn--big" data-visit="${s.id}">${icon('clipboard', 22)}Registrar visita</button>`;
  };
  selBox.innerHTML = '<p class="hint">Toca una sección del mapa.</p>';
  root.querySelectorAll<HTMLElement>('.seg [role=tab]').forEach((t) => t.addEventListener('click', () => {
    const m = t.dataset.v === 'mapa';
    root.querySelectorAll('.seg [role=tab]').forEach((x) => x.setAttribute('aria-selected', String(x === t)));
    lista.hidden = m; mapa.hidden = !m;
    if (m && !map && state.municipioFeature) {
      map = createSectionMap(root.querySelector<HTMLElement>('#map')!, {
        sections: mine, municipio: state.municipioFeature, selectedId: '', cooperative: true, fit: 'secciones', approx: state.approx,
        label: (s) => String(order.get(s.id)),
        onSelect: (id) => { map!.select(id); showSel(id); },
      });
      map.setVisible(new Set(mine.map((s) => s.id)));
    }
  }));
  root.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-visit]');
    if (b) { state.visitSectionId = b.dataset.visit!; go('visita'); }
  });
  return () => { map?.destroy(); };
}
