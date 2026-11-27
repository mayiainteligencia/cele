import { CATEGORIES, categoryLabel, urgencyLabel } from '../data/catalogs';
import { loadMunicipalities, statesList } from '../data/geo';
import { REGIONS, monitorService, type MediaKind, type MonitorFilter, type MonitorMention, type SourceKind } from '../services/monitorService';
import { initHeatmap, type HeatApi } from './heatmap';
import { icon } from './icons';

const DAY = 86_400_000;
const TOTAL_STATES = 32;
const PAGE_SIZE = 8;
const SPOTLIGHT_SIZE = 4;

const esc = (s: string): string => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
const iso = (d: Date): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const fmtDate = (s: string): string => new Date(s).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });
const svgUri = (svg: string): string => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;

const SOURCE_LABELS: Record<SourceKind, { label: string; iconName: string }> = {
  medio: { label: 'Medio informativo', iconName: 'newspaper' },
  'red-social': { label: 'Red social', iconName: 'share' },
  radio: { label: 'Radio', iconName: 'radio' },
};

const MEDIA_LABELS: Record<MediaKind, { label: string; iconName: string }> = {
  texto: { label: 'Texto', iconName: 'text' },
  foto: { label: 'Foto', iconName: 'photo' },
  video: { label: 'Video', iconName: 'video' },
  audio: { label: 'Audio', iconName: 'audio' },
};

const SKELETON = `
<div class="container page mon-page">
  <div class="notice notice--demo mon-demo-bar" role="status" aria-live="polite">
    ${icon('info', 22)}
    <p><strong>DATOS DE EJEMPLO (DEMOSTRACIÓN).</strong> Todas las menciones, fotos, videos y cortes de audio de este monitoreo nacional son sintéticos y deterministas; están separados de las voces ciudadanas reales y no cuentan en ningún indicador de <a href="#/panel">Inteligencia social</a> ni de <a href="#/participar">Participación ciudadana</a>.</p>
  </div>

  <header class="mon-hero-head">
    <div>
      <p class="eyebrow">México Escucha · Monitoreo nacional</p>
      <h1 class="page-title" id="mon-t">Pulso nacional en medios, redes y radio</h1>
      <p class="lead">Cobertura en los 32 estados con seguimiento multimedia de fotos, videos, prensa y radio por tema y nivel de urgencia.</p>
    </div>
    <div class="mon-hero-head__actions">
      <a class="btn" href="#/panel">Inteligencia social</a>
      <a class="btn btn--primary" href="#compartir">Compartir mi voz ciudadana</a>
    </div>
  </header>

  <section aria-label="Resumen nacional de monitoreo">
    <div class="kpis mon-kpis" id="mon-kpis"></div>
  </section>

  <form class="pfilters mon-filters" id="mon-filters" aria-label="Filtros de monitoreo nacional" onsubmit="return false">
    <div class="field"><label class="field__label" for="mon-region">Región</label><select id="mon-region"><option value="">Las 5 regiones (32 estados)</option>${REGIONS.map((r) => `<option value="${r.id}">${r.name} (${r.states.length} estados)</option>`).join('')}</select></div>
    <div class="field"><label class="field__label" for="mon-state">Estado</label><select id="mon-state"><option value="">Todo México (32 estados)</option></select></div>
    <div class="field"><label class="field__label" for="mon-topic">Tema</label><select id="mon-topic"><option value="">Todos los temas</option>${CATEGORIES.filter((c) => c.id !== 'otro').map((c) => `<option value="${c.id}">${c.label}</option>`).join('')}</select></div>
    <div class="field"><label class="field__label" for="mon-media">Tipo de medio</label><select id="mon-media"><option value="">Todos (texto, foto, video, audio)</option><option value="video">Video</option><option value="foto">Foto</option><option value="audio">Audio (radio)</option><option value="texto">Texto (prensa y portales)</option></select></div>
    <div class="field"><label class="field__label" for="mon-period">Periodo</label><select id="mon-period"><option value="7">Últimos 7 días</option><option value="30" selected>Últimos 30 días</option><option value="90">Últimos 90 días</option><option value="all">Todo el historial</option><option value="custom">Fechas a elegir</option></select></div>
    <div class="field"><label class="field__label" for="mon-from">Desde</label><input type="date" id="mon-from"></div>
    <div class="field"><label class="field__label" for="mon-to">Hasta</label><input type="date" id="mon-to"></div>
    <div class="pfilters__actions">
      <button class="btn btn--quiet" type="button" id="mon-clear">Ver todo el país (quitar filtros)</button>
      <p class="field__hint" id="mon-filter-status" role="status" aria-live="polite"></p>
    </div>
  </form>

  <section class="mon-stage" aria-labelledby="mon-h-map">
    <div class="mon-stage__map">
      <div class="mon-stage__bar">
        <div>
          <h2 id="mon-h-map">Mapa nacional de cobertura (32 estados)</h2>
          <p class="psec__sub" id="mon-map-sub"></p>
        </div>
        <span class="tag tag--source" id="mon-coverage-pill">32 de 32 estados con cobertura</span>
      </div>
      <div class="map-wrap mon-map-wrap">
        <div id="mon-map" class="map mon-map--hero" role="region" aria-label="Mapa de México a pantalla completa con cobertura de menciones en los 32 estados. Toca un estado para ver sus municipios."></div>
        <div class="map-controls" role="group" aria-label="Controles del mapa">
          <button type="button" class="map-btn" data-mz="1" aria-label="Acercar el mapa">${icon('plus', 22)}</button>
          <button type="button" class="map-btn" data-mz="-1" aria-label="Alejar el mapa">${icon('minus', 22)}</button>
          <button type="button" class="map-btn" data-mz="0" aria-label="Ver todo México">${icon('reset', 22)}</button>
        </div>
      </div>
      <div class="mon-map-foot">
        <div id="mon-legend"></div>
        <details class="details" id="mon-heat-table">
          <summary>Ver cobertura de los 32 estados como tabla</summary>
          <div id="mon-heat-rows"></div>
        </details>
      </div>
    </div>

    <aside class="mon-spotlight" aria-labelledby="mon-h-spot">
      <header class="mon-spotlight__head">
        <div>
          <p class="eyebrow">Evidencia visual · Datos de ejemplo</p>
          <h2 id="mon-h-spot">Fotos y videos recientes</h2>
        </div>
        <div class="mon-spotlight__nav" role="group" aria-label="Explorar fotos y videos">
          <button type="button" class="btn btn--sm" id="mon-spot-prev" aria-label="Fotos y videos anteriores">Anterior</button>
          <span class="mon-spotlight__page" id="mon-spot-page" aria-live="polite"></span>
          <button type="button" class="btn btn--sm" id="mon-spot-next" aria-label="Siguientes fotos y videos">Siguiente</button>
        </div>
      </header>
      <p class="field__hint">Toca cualquier foto o video para abrir el reproductor con transcripción y enlace a la fuente.</p>
      <ul class="mon-spotlight__grid" id="mon-spot-grid"></ul>
    </aside>
  </section>

  <section class="psec" aria-labelledby="mon-h-regions">
    <div class="mon-sec-head">
      <div>
        <h2 id="mon-h-regions">Actividad rápida por región</h2>
        <p class="psec__sub">Las 5 regiones del país con sus estados cubiertos, volumen de menciones y tema principal. Toca una región para filtrar el mapa y las tarjetas.</p>
      </div>
    </div>
    <div class="psec__body">
      <ul class="mon-regions" id="mon-regions"></ul>
      <div class="mon-top" id="mon-top"></div>
    </div>
  </section>

  <section class="psec" aria-labelledby="mon-h-feed">
    <h2 id="mon-h-feed">Feed nacional de menciones</h2>
    <p class="psec__sub">Prensa, redes sociales y radio en los 32 estados. Abre cualquier tarjeta para ver la imagen ampliada o el reproductor de video/audio.</p>
    <div class="psec__body">
      <p class="wall__count" id="mon-count" role="status" aria-live="polite"></p>
      <ul class="mon-feed" id="mon-list"></ul>
      <div class="wall__more"><button class="btn" type="button" id="mon-more" hidden>Ver más menciones</button></div>
    </div>
  </section>
</div>

<div class="mon-modal" id="mon-modal" role="dialog" aria-modal="true" aria-labelledby="mon-modal-title" hidden>
  <div class="mon-modal__backdrop" data-close="1"></div>
  <div class="mon-modal__box" tabindex="-1">
    <header class="mon-modal__head">
      <div id="mon-modal-badges" class="voice__head"></div>
      <button type="button" class="btn btn--sm" id="mon-modal-close" aria-label="Cerrar detalle">${icon('x', 18)}Cerrar</button>
    </header>
    <h2 class="mon-modal__title" id="mon-modal-title"></h2>
    <p class="mon-modal__meta" id="mon-modal-meta"></p>
    <div id="mon-modal-stage" class="mon-modal__stage"></div>
    <div class="mon-modal__transcript">
      <h3>Extracto y transcripción / análisis</h3>
      <p id="mon-modal-excerpt"></p>
      <p class="mon-modal__detail" id="mon-modal-detail"></p>
    </div>
    <footer class="mon-modal__foot">
      <span class="voice__example">DATOS DE EJEMPLO</span>
      <a class="btn btn--primary" id="mon-modal-link" href="#" target="_blank" rel="noopener noreferrer">Abrir fuente original ${icon('external', 18)}</a>
    </footer>
  </div>
</div>`;

export function mountMonitor(root: HTMLElement): { show(): void } {
  root.innerHTML = SKELETON;
  const $ = <T extends HTMLElement>(id: string): T => root.querySelector<T>(`#${id}`)!;
  const el = {
    region: $<HTMLSelectElement>('mon-region'),
    state: $<HTMLSelectElement>('mon-state'),
    topic: $<HTMLSelectElement>('mon-topic'),
    media: $<HTMLSelectElement>('mon-media'),
    period: $<HTMLSelectElement>('mon-period'),
    from: $<HTMLInputElement>('mon-from'),
    to: $<HTMLInputElement>('mon-to'),
  };

  let started = false;
  let heatApi: HeatApi | null = null;
  let shownCount = PAGE_SIZE;
  let spotOffset = 0;
  let currentMentions: MonitorMention[] = [];
  let visualMentions: MonitorMention[] = [];
  let playTimer: number | null = null;
  let lastTrigger: HTMLElement | null = null;

  const stateName = new Map<string, string>();
  const munName = new Map<string, string>();
  const munLoaded = new Set<string>();

  async function ensureMunicipalities(ids: string[]): Promise<void> {
    await Promise.all(ids.filter((id) => id && !munLoaded.has(id)).map(async (id) => {
      munLoaded.add(id);
      try {
        (await loadMunicipalities(id)).features.forEach((f) => munName.set(f.properties.municipio_id, f.properties.nombre));
      } catch {
        munLoaded.delete(id);
      }
    }));
  }

  const placeOf = (m: { stateId: string; municipalityId: string }): string =>
    [munName.get(m.municipalityId), stateName.get(m.stateId)].filter(Boolean).join(', ') || stateName.get(m.stateId) || 'México';

  function applyPeriod(): void {
    const p = el.period.value;
    if (p === 'all') {
      el.from.value = '';
      el.to.value = '';
    } else if (p !== 'custom') {
      const now = new Date();
      el.to.value = iso(now);
      el.from.value = iso(new Date(now.getTime() - (Number(p) - 1) * DAY));
    }
  }

  const readFilter = (): MonitorFilter => ({
    regionId: el.region.value || undefined,
    stateId: el.state.value || undefined,
    topic: el.topic.value || undefined,
    mediaKind: el.media.value || undefined,
    from: el.from.value || undefined,
    to: el.to.value || undefined,
  });

  function stopPlayer(): void {
    if (playTimer !== null) {
      window.clearInterval(playTimer);
      playTimer = null;
    }
  }

  function closeModal(): void {
    stopPlayer();
    $('mon-modal').hidden = true;
    lastTrigger?.focus();
  }

  function openModal(m: MonitorMention, trigger: HTMLElement): void {
    stopPlayer();
    lastTrigger = trigger;
    const modal = $('mon-modal');
    const src = SOURCE_LABELS[m.sourceKind];
    const med = MEDIA_LABELS[m.mediaKind];
    $('mon-modal-badges').innerHTML = `
      <span class="tag tag--source">${icon(src.iconName, 16)}${src.label}</span>
      <span class="tag tag--media">${icon(med.iconName, 16)}${med.label}</span>
      <span class="voice__cat">${icon(m.topic, 16)}${categoryLabel(m.topic)}</span>
      <span class="tag tag--urg-${m.urgency}">Urgencia ${urgencyLabel(m.urgency).toLowerCase()}</span>
      <span class="voice__example">DATOS DE EJEMPLO</span>`;
    $('mon-modal-title').textContent = m.title;
    $('mon-modal-meta').textContent = `${m.sourceName} · ${placeOf(m)} · ${fmtDate(m.createdAt)} · ${m.captureNote}`;
    $('mon-modal-excerpt').textContent = m.excerpt;
    $('mon-modal-detail').textContent = m.detailText;
    const link = $<HTMLAnchorElement>('mon-modal-link');
    link.href = m.sourceUrl;

    const stage = $('mon-modal-stage');
    if (m.mediaKind === 'foto' && m.visualSvg) {
      stage.innerHTML = `<figure class="mon-figure"><img src="${svgUri(m.visualSvg)}" alt="${esc(m.title)}"><figcaption>${esc(m.captureNote)}</figcaption></figure>`;
    } else if ((m.mediaKind === 'video' || m.mediaKind === 'audio') && m.visualSvg) {
      const frames = m.framesSvg ?? [m.visualSvg];
      const totalSec = m.durationSec ?? 45;
      stage.innerHTML = `
        <div class="mon-player">
          <img class="mon-player__screen" id="mon-player-img" src="${svgUri(frames[0]!)}" alt="${esc(m.title)}">
          <div class="mon-player__bar">
            <button type="button" class="btn btn--sm btn--primary" id="mon-play-btn" aria-pressed="false">${icon('play', 16)}<span>Reproducir</span></button>
            <div class="mon-player__track" aria-hidden="true"><i id="mon-play-prog" style="width:0%"></i></div>
            <span class="mon-player__time" id="mon-play-time">00:00 / 00:${String(totalSec).padStart(2, '0')}</span>
          </div>
        </div>`;
      let sec = 0;
      let playing = false;
      const img = $<HTMLImageElement>('mon-player-img');
      const btn = $<HTMLButtonElement>('mon-play-btn');
      const prog = $('mon-play-prog');
      const timeEl = $('mon-play-time');
      const paintStep = (): void => {
        const frameIdx = m.mediaKind === 'video' ? Math.floor((sec / Math.max(1, totalSec)) * frames.length) % frames.length : sec % 4;
        if (m.mediaKind === 'video') img.src = svgUri(frames[frameIdx]!);
        prog.style.width = `${Math.min(100, Math.round((sec * 100) / totalSec))}%`;
        timeEl.textContent = `00:${String(sec).padStart(2, '0')} / 00:${String(totalSec).padStart(2, '0')}`;
      };
      btn.addEventListener('click', () => {
        playing = !playing;
        btn.setAttribute('aria-pressed', String(playing));
        btn.innerHTML = `${icon(playing ? 'pause' : 'play', 16)}<span>${playing ? 'Pausar' : 'Reproducir'}</span>`;
        if (playing) {
          playTimer = window.setInterval(() => {
            sec = (sec + 3) > totalSec ? 0 : sec + 3;
            paintStep();
          }, 650);
        } else {
          stopPlayer();
        }
      });
    } else {
      stage.innerHTML = `<div class="mon-text-card"><p>${esc(m.captureNote)}</p></div>`;
    }

    modal.hidden = false;
    modal.querySelector<HTMLElement>('.mon-modal__box')?.focus();
  }

  function renderSpotlight(): void {
    const grid = $('mon-spot-grid');
    const prevBtn = $<HTMLButtonElement>('mon-spot-prev');
    const nextBtn = $<HTMLButtonElement>('mon-spot-next');
    const pageEl = $('mon-spot-page');

    if (!visualMentions.length) {
      grid.innerHTML = `<li class="empty">${icon('info', 18)}<span>No hay fotos ni videos con este filtro. Elige "Todos" en Tipo de medio.</span></li>`;
      pageEl.textContent = '0 / 0';
      prevBtn.disabled = true;
      nextBtn.disabled = true;
      return;
    }

    const totalPages = Math.max(1, Math.ceil(visualMentions.length / SPOTLIGHT_SIZE));
    const currentPage = Math.min(totalPages - 1, Math.floor(spotOffset / SPOTLIGHT_SIZE));
    spotOffset = currentPage * SPOTLIGHT_SIZE;
    const slice = visualMentions.slice(spotOffset, spotOffset + SPOTLIGHT_SIZE);

    pageEl.textContent = `${currentPage + 1} / ${totalPages}`;
    prevBtn.disabled = currentPage === 0;
    nextBtn.disabled = currentPage >= totalPages - 1;

    grid.innerHTML = slice.map((m) => {
      const med = MEDIA_LABELS[m.mediaKind];
      const place = placeOf(m);
      return `<li class="mon-spot-item">
        <button type="button" class="mon-spot-card" data-spot="${m.id}" aria-label="Abrir ${med.label.toLowerCase()} de ejemplo: ${esc(m.title)} (${esc(place)})">
          <div class="mon-spot-card__media">
            <img src="${svgUri(m.visualSvg!)}" alt="">
            <span class="mon-card__badge">${icon(m.mediaKind === 'video' ? 'play' : med.iconName, 14)}${med.label}${m.durationSec ? ` · 00:${String(m.durationSec).padStart(2, '0')}` : ''}</span>
          </div>
          <div class="mon-spot-card__body">
            <div class="mon-spot-card__tags">
              <span class="voice__cat">${icon(m.topic, 14)}${categoryLabel(m.topic)}</span>
              <span class="tag tag--urg-${m.urgency}">Urgencia ${urgencyLabel(m.urgency).toLowerCase()}</span>
            </div>
            <strong class="mon-spot-card__title">${esc(m.title)}</strong>
            <span class="mon-spot-card__place">${icon('pin', 14)}${esc(place)} · ${fmtDate(m.createdAt)}</span>
          </div>
        </button>
      </li>`;
    }).join('');

    grid.querySelectorAll<HTMLButtonElement>('[data-spot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = visualMentions.find((x) => x.id === btn.dataset.spot);
        if (item) openModal(item, btn);
      });
    });
  }

  function renderCard(m: MonitorMention): string {
    const src = SOURCE_LABELS[m.sourceKind];
    const med = MEDIA_LABELS[m.mediaKind];
    const place = placeOf(m);
    const thumb = m.visualSvg
      ? `<button type="button" class="mon-card__thumb" data-open="${m.id}" aria-label="Abrir ${med.label.toLowerCase()} de: ${esc(m.title)}">
          <img src="${svgUri(m.visualSvg)}" alt="">
          <span class="mon-card__badge">${icon(m.mediaKind === 'video' || m.mediaKind === 'audio' ? 'play' : med.iconName, 14)}${med.label}${m.durationSec ? ` · 00:${String(m.durationSec).padStart(2, '0')}` : ''}</span>
        </button>`
      : '';
    return `<li class="voice mon-card">
      <article aria-labelledby="mc-${m.id}">
        <header class="voice__head">
          <span class="tag tag--source">${icon(src.iconName, 15)}${src.label}</span>
          <span class="tag tag--media">${icon(med.iconName, 15)}${med.label}</span>
          <span class="voice__cat">${icon(m.topic, 15)}${categoryLabel(m.topic)}</span>
          <span class="tag tag--urg-${m.urgency}">Urgencia ${urgencyLabel(m.urgency).toLowerCase()}</span>
          <span class="voice__example" title="Mención sintética de demostración">Ejemplo</span>
        </header>
        ${thumb}
        <h3 class="voice__title" id="mc-${m.id}">${esc(m.title)}</h3>
        <p class="voice__text">${esc(m.excerpt)}</p>
        <p class="field__hint">${esc(m.sourceName)} · ${esc(m.captureNote)}</p>
        <footer class="voice__foot">
          <span>${icon('pin', 16)}${esc(place)}</span>
          <div class="mon-card__actions">
            <time datetime="${m.createdAt}">${fmtDate(m.createdAt)}</time>
            <button type="button" class="btn btn--sm" data-open="${m.id}">${m.mediaKind === 'video' || m.mediaKind === 'audio' ? 'Abrir reproductor' : m.mediaKind === 'foto' ? 'Ampliar imagen' : 'Ver detalle'}</button>
          </div>
        </footer>
      </article>
    </li>`;
  }

  function renderFeed(): void {
    const slice = currentMentions.slice(0, shownCount);
    const listEl = $('mon-list');
    if (!slice.length) {
      listEl.innerHTML = `<li class="wall__empty"><strong>No hay menciones con estos filtros.</strong><p>Prueba elegir otro tema, tipo de medio o ampliar el periodo.</p></li>`;
      $('mon-count').textContent = '0 menciones para la selección actual.';
      $('mon-more').hidden = true;
      return;
    }
    listEl.innerHTML = slice.map(renderCard).join('');
    $('mon-count').textContent = `Mostrando ${slice.length} de ${currentMentions.length} menciones de ejemplo.`;
    $('mon-more').hidden = currentMentions.length <= shownCount;
    listEl.querySelectorAll<HTMLElement>('[data-open]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = currentMentions.find((x) => x.id === btn.dataset.open);
        if (item) openModal(item, btn);
      });
    });
  }

  async function render(): Promise<void> {
    const f = readFilter();
    const [items, agg] = await Promise.all([monitorService.list(f), monitorService.aggregate(f)]);
    currentMentions = items;
    // Fotos y videos recientes para el carrusel destacado junto al mapa (priorizando titulares distintos al inicio)
    const allVisual = items.filter((m) => (m.mediaKind === 'video' || m.mediaKind === 'foto') && m.visualSvg);
    const primaryVisual = allVisual.filter((m) => !m.title.includes('(seguimiento'));
    const followupVisual = allVisual.filter((m) => m.title.includes('(seguimiento'));
    visualMentions = [...primaryVisual, ...followupVisual];
    await ensureMunicipalities([...new Set([...items.slice(0, 8).map((m) => m.stateId), ...(f.stateId ? [f.stateId] : [])])]);

    const topRising = agg.risingTopics[0];
    const topState = agg.topStates[0];
    const photoVideoCount = agg.byMedia.foto + agg.byMedia.video;

    $('mon-coverage-pill').textContent = `${agg.statesCovered} de ${TOTAL_STATES} estados con cobertura`;

    $('mon-kpis').innerHTML = `
      <div class="kpi"><p class="kpi__num">${agg.total}</p><p class="kpi__label">menciones de ejemplo (${agg.bySource.medio} medios · ${agg.bySource['red-social']} redes · ${agg.bySource.radio} radio)</p></div>
      <div class="kpi"><p class="kpi__num">${agg.statesCovered}<span class="stat__of"> de ${TOTAL_STATES}</span></p><p class="kpi__label">estados con cobertura activa (${photoVideoCount} con fotos y videos)</p></div>
      <div class="kpi"><p class="kpi__num">${topRising ? categoryLabel(topRising.topic) : '—'}</p><p class="kpi__label">${topRising ? `tema en alza (${topRising.count} menciones${topRising.deltaPct !== null ? `, ${topRising.deltaPct >= 0 ? '+' : ''}${topRising.deltaPct} % vs. periodo previo` : ''})` : 'sin temas en el periodo'}</p></div>
      <div class="kpi"><p class="kpi__num">${topState ? esc(stateName.get(topState.stateId) ?? topState.stateId) : '—'}</p><p class="kpi__label">${topState ? `mayor actividad (${topState.count} menciones · principal: ${categoryLabel(topState.topTopic).toLowerCase()})` : 'sin estados en el periodo'}</p></div>`;

    // Tarjetas de actividad rápida por región
    $('mon-regions').innerHTML = agg.byRegion.map((r) => {
      const active = f.regionId === r.id;
      return `<li>
        <button type="button" class="mon-region-card${active ? ' is-active' : ''}" data-reg="${r.id}" aria-pressed="${active}">
          <div class="mon-region-card__top">
            <strong>${esc(r.name)}</strong>
            <span class="tag tag--source">${r.coveredStates}/${r.totalStates} estados</span>
          </div>
          <p class="mon-region-card__num">${r.count} <span>menciones</span></p>
          <p class="mon-region-card__meta">Principal: <strong>${categoryLabel(r.topTopic)}</strong> · Urgencia alta: ${r.highUrgencyPct} %</p>
        </button>
      </li>`;
    }).join('');

    $('mon-regions').querySelectorAll<HTMLButtonElement>('[data-reg]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const regId = btn.dataset.reg ?? '';
        el.region.value = el.region.value === regId ? '' : regId;
        el.state.value = '';
        spotOffset = 0;
        shownCount = PAGE_SIZE;
        void render();
      });
    });

    const risingHtml = agg.risingTopics.slice(0, 4).map((r) => {
      const badge = r.deltaPct === null
        ? '<span class="field__hint">nuevo en el periodo</span>'
        : `<span class="delta delta--${r.deltaPct >= 0 ? 'up' : 'down'}">${icon(r.deltaPct >= 0 ? 'up' : 'down', 15)}${r.deltaPct >= 0 ? 'Sube' : 'Baja'} ${Math.abs(r.deltaPct)} %</span>`;
      return `<li><span class="rows__name">${icon(r.topic, 18)}${categoryLabel(r.topic)}</span><span class="rows__n">${r.count} menciones · ${badge}</span></li>`;
    }).join('');

    const activeStatesHtml = agg.topStates.slice(0, 4).map((s) =>
      `<li><span class="rows__name">${esc(stateName.get(s.stateId) ?? s.stateId)}</span><span class="rows__n">${s.count} menciones (${categoryLabel(s.topTopic).toLowerCase()})</span></li>`
    ).join('');

    $('mon-top').innerHTML = `
      <div class="mon-top__col"><h3>Temas en alza</h3>${risingHtml ? `<ol class="mon-mini-list">${risingHtml}</ol>` : '<p class="field__hint">Sin datos en este filtro.</p>'}</div>
      <div class="mon-top__col"><h3>Estados con más actividad</h3>${activeStatesHtml ? `<ol class="mon-mini-list">${activeStatesHtml}</ol>` : '<p class="field__hint">Sin datos en este filtro.</p>'}</div>`;

    $('mon-filter-status').textContent = `${agg.total} menciones en ${agg.statesCovered} estados (${agg.byMedia.video} video · ${agg.byMedia.foto} foto · ${agg.byMedia.audio} audio · ${agg.byMedia.texto} texto).`;

    // Mapa de cobertura
    const isMun = !!f.stateId;
    const mapSource = isMun ? agg.byMunicipality : agg.byState;
    const maxCount = Math.max(1, ...Object.values(mapSource).map((x) => x.count));
    const cells: Record<string, { level: number; text: string }> = {};
    Object.entries(mapSource).forEach(([id, info]) => {
      const level = Math.min(5, Math.max(1, Math.ceil((5 * info.count) / maxCount)));
      cells[id] = { level, text: `${info.count} menciones · tema principal: ${categoryLabel(info.topTopic).toLowerCase()}` };
    });

    const topicText = f.topic ? categoryLabel(f.topic as never) : 'todos los temas';
    const regName = f.regionId ? REGIONS.find((r) => r.id === f.regionId)?.name : '';
    $('mon-map-sub').textContent = `Menciones en medios, redes y radio · ${topicText}${regName ? ` · Región ${regName}` : ''} · ${isMun ? `municipios de ${stateName.get(f.stateId!) ?? ''}` : `${agg.statesCovered} de 32 estados con cobertura`}. Toca un estado para ver sus municipios.`;

    $('mon-legend').innerHTML = `
      <ul class="hlegend mon-hlegend-inline">
        ${[1, 2, 3, 4, 5].map((i) => `<li><i class="sw sw--h${i}"></i>Nivel ${i} (hasta ${Math.ceil((maxCount * i) / 5)})</li>`).join('')}
        <li><i class="sw sw--h0"></i>Sin menciones en el filtro</li>
      </ul>`;

    const tableRows = Object.entries(mapSource).sort((a, b) => b[1].count - a[1].count);
    $('mon-heat-rows').innerHTML = tableRows.length
      ? `<div class="table-wrap"><table class="table"><caption class="sr-only">Cobertura de menciones por territorio</caption><thead><tr><th scope="col">${isMun ? 'Municipio' : 'Estado'}</th><th scope="col" class="num">Menciones</th><th scope="col">Tema principal</th><th scope="col" class="num">Urgencia alta</th></tr></thead><tbody>${tableRows.map(([id, info]) => `<tr><th scope="row">${esc((isMun ? munName.get(id) : stateName.get(id)) ?? id)}</th><td class="num">${info.count}</td><td>${categoryLabel(info.topTopic)}</td><td class="num">${info.highUrgencyPct} %</td></tr>`).join('')}</tbody></table></div>`
      : '<p class="field__hint">Sin territorios con menciones para estos filtros.</p>';

    await heatApi?.update({ stateId: f.stateId ?? '', municipalityId: '', cells });
    renderSpotlight();
    renderFeed();
  }

  async function start(): Promise<void> {
    started = true;
    const params = new URLSearchParams(window.location.hash.split('?')[1] ?? '');
    const states = await statesList().catch(() => []);
    states.forEach((s) => stateName.set(s.id, s.name));
    el.state.innerHTML = '<option value="">Todo México (32 estados)</option>' + states.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join('');
    if (params.get('region')) el.region.value = params.get('region')!;
    if (params.get('estado')) el.state.value = params.get('estado')!;
    if (params.get('tema')) el.topic.value = params.get('tema')!;
    if (params.get('medio')) el.media.value = params.get('medio')!;
    if (params.get('periodo')) el.period.value = params.get('periodo')!;
    applyPeriod();
    // Inicializar el mapa de México en paralelo con el primer renderizado para que pinte de inmediato
    const mapInitPromise = initHeatmap($('mon-map'), (kind, id) => {
      if (kind === 'estado') {
        el.region.value = '';
        el.state.value = el.state.value === id ? '' : id;
        spotOffset = 0;
        shownCount = PAGE_SIZE;
        void render();
      }
    }).then((api) => {
      heatApi = api;
      root.querySelectorAll<HTMLButtonElement>('[data-mz]').forEach((b) => b.addEventListener('click', () => {
        const z = Number(b.dataset.mz);
        if (z) heatApi?.zoom(z as 1 | -1);
        else { el.region.value = ''; el.state.value = ''; spotOffset = 0; shownCount = PAGE_SIZE; void render(); }
      }));
    }).catch((e) => {
      $('mon-map').innerHTML = '<p class="map__fallback">No se pudo cargar el mapa en este navegador. Consulta la tabla de cobertura y las listas.</p>';
      console.warn('Mapa de monitoreo no disponible:', e);
    });

    await Promise.all([mapInitPromise, render()]);
    await render();
    const openId = params.get('abrir');
    if (openId) {
      const target = currentMentions.find((x) => x.id === openId) ?? currentMentions[0];
      if (target) openModal(target, $('mon-list'));
    }

    el.region.addEventListener('change', () => {
      if (el.region.value) el.state.value = '';
      spotOffset = 0;
      shownCount = PAGE_SIZE;
      void render();
    });
    el.state.addEventListener('change', () => {
      if (el.state.value) el.region.value = '';
      spotOffset = 0;
      shownCount = PAGE_SIZE;
      void render();
    });
    [el.topic, el.media, el.from, el.to].forEach((ctrl) => ctrl.addEventListener('change', () => {
      if (ctrl === el.from || ctrl === el.to) el.period.value = 'custom';
      spotOffset = 0;
      shownCount = PAGE_SIZE;
      void render();
    }));
    el.period.addEventListener('change', () => { applyPeriod(); spotOffset = 0; shownCount = PAGE_SIZE; void render(); });
    $('mon-clear').addEventListener('click', () => {
      el.region.value = '';
      el.state.value = '';
      el.topic.value = '';
      el.media.value = '';
      el.period.value = '30';
      applyPeriod();
      spotOffset = 0;
      shownCount = PAGE_SIZE;
      void render();
    });
    $('mon-more').addEventListener('click', async () => {
      shownCount += PAGE_SIZE;
      await ensureMunicipalities([...new Set(currentMentions.slice(0, shownCount).map((m) => m.stateId))]);
      renderFeed();
    });
    $('mon-spot-prev').addEventListener('click', () => {
      spotOffset = Math.max(0, spotOffset - SPOTLIGHT_SIZE);
      renderSpotlight();
    });
    $('mon-spot-next').addEventListener('click', () => {
      spotOffset += SPOTLIGHT_SIZE;
      renderSpotlight();
    });

    $('mon-modal-close').addEventListener('click', closeModal);
    $('mon-modal').addEventListener('click', (ev) => {
      if ((ev.target as HTMLElement).dataset.close) closeModal();
    });
    window.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && !$('mon-modal').hidden) closeModal();
    });
  }

  return {
    show(): void {
      if (!started) void start();
      else { heatApi?.resize(); void render(); }
    },
  };
}
