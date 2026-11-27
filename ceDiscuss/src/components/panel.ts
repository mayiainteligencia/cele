import { CATEGORIES, VOICE_TYPES, categoryLabel, sdgLabel, typeLabel, urgencyLabel } from '../data/catalogs';
import { loadMunicipalities, statesList } from '../data/geo';
import { VOICES_CHANGED, bus } from '../state/events';
import { ALERT_RULE, K_MIN, POPULATION, alerts, emptyFilters, heat, quality, sdgs, select, series, toCsv, topics, type Filters, type Metric } from '../services/insightsService';
import { voicesService } from '../services/voicesService';
import type { AnalyzedVoice } from '../types';
import { initHeatmap, type HeatApi } from './heatmap';
import { icon } from './icons';

const DAY = 86_400_000;
const TOTAL_STATES = 32;
const esc = (s: string): string => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
const fmt = (n: number): string => n.toLocaleString('es-MX', { maximumFractionDigits: 1 });
const iso = (d: Date): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const date = (s: string): string => new Date(s).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });
const empty = (msg: string): string => `<p class="empty">${icon('info', 20)}<span>${msg}</span></p>`;
const few = `Hay menos de ${K_MIN} voces para esta selección, así que no se muestran cifras ni tendencias: con tan pocas, cualquier número podría identificar a una persona o engañar.`;
const METRICS: Record<Metric, { label: string; unit: string }> = {
  volumen: { label: 'Volumen de voces', unit: 'voces' },
  urgencia: { label: 'Urgencia alta (% de voces)', unit: '% con urgencia alta' },
  tasa: { label: 'Voces por cada 100 mil habitantes', unit: 'voces por 100 mil hab.' },
};

const SKELETON = `
<div class="container page">
  <header class="section__head">
    <p class="eyebrow">Inteligencia social</p>
    <h1 class="page-title" id="panel-t">Qué dice la gente y qué tan sólido es</h1>
    <p class="lead">Indicadores calculados solo con voces reales compartidas en México Escucha. Si hay pocas voces, la pantalla lo dice en lugar de mostrar tendencias.</p>
  </header>
  <div class="notice" role="note">${icon('info', 22)}<p><strong>Muestra autoseleccionada.</strong> Quienes participan deciden hacerlo y tienen acceso a internet: no representan a la población. Estos datos sirven para escuchar y detectar señales, no para medir cuánta gente tiene un problema. <a href="#/metodologia">Metodología y límites</a></p></div>
  <label class="check demo-toggle"><input type="checkbox" id="p-demo"><span>Ver datos de ejemplo (solo demostración). Se muestran separados de las voces reales y no cuentan en ningún indicador real.</span></label>
  <div id="p-banner" role="status" aria-live="polite"></div>

  <form class="pfilters" id="p-filters" aria-label="Filtros del panel" onsubmit="return false">
    <div class="field"><label class="field__label" for="p-state">Estado</label><select id="p-state"><option value="">Todo México</option></select></div>
    <div class="field"><label class="field__label" for="p-mun">Municipio</label><select id="p-mun" disabled><option value="">Todos los municipios</option></select></div>
    <div class="field"><label class="field__label" for="p-topic">Tema</label><select id="p-topic"><option value="">Todos los temas</option>${CATEGORIES.map((c) => `<option value="${c.id}">${c.label}</option>`).join('')}</select></div>
    <div class="field"><label class="field__label" for="p-kind">Tipo de voz</label><select id="p-kind"><option value="">Todos los tipos</option>${VOICE_TYPES.filter((t) => t.id !== 'otro').map((t) => `<option value="${t.id}">${t.label}</option>`).join('')}</select></div>
    <div class="field"><label class="field__label" for="p-metric">Métrica del mapa</label><select id="p-metric">${(Object.keys(METRICS) as Metric[]).map((m) => `<option value="${m}"${m === 'tasa' && !Object.keys(POPULATION).length ? ' disabled' : ''}>${METRICS[m].label}${m === 'tasa' && !Object.keys(POPULATION).length ? ' (sin datos de población)' : ''}</option>`).join('')}</select></div>
    <div class="field"><label class="field__label" for="p-period">Periodo</label><select id="p-period"><option value="7">Últimos 7 días</option><option value="30" selected>Últimos 30 días</option><option value="90">Últimos 90 días</option><option value="all">Todo el tiempo</option><option value="custom">Fechas a elegir</option></select></div>
    <div class="field"><label class="field__label" for="p-from">Desde</label><input type="date" id="p-from"></div>
    <div class="field"><label class="field__label" for="p-to">Hasta</label><input type="date" id="p-to"></div>
    <div class="pfilters__actions"><button class="btn btn--quiet" type="button" id="p-clear">Quitar filtros</button><button class="btn" type="button" id="p-export">${icon('download', 18)}Descargar CSV de agregados</button><p class="field__hint" id="p-export-note"></p></div>
  </form>

  <section class="psec" aria-labelledby="h-mapa"><h2 id="h-mapa">Mapa de calor</h2><p class="psec__sub" id="p-map-sub"></p>
    <div class="psec__body heat">
      <div class="map-wrap"><div id="p-map" class="map" role="region" aria-label="Mapa de calor de México. La misma información está en la tabla de abajo y en las listas de filtros."></div>
        <div class="map-controls" role="group" aria-label="Controles del mapa"><button type="button" class="map-btn" data-z="1" aria-label="Acercar el mapa">${icon('plus', 22)}</button><button type="button" class="map-btn" data-z="-1" aria-label="Alejar el mapa">${icon('minus', 22)}</button><button type="button" class="map-btn" data-z="0" aria-label="Ver todo México">${icon('reset', 22)}</button></div></div>
      <div class="heat__side"><div id="p-legend"></div><details class="details" id="p-heat-table"><summary>Ver el mapa como tabla</summary><div id="p-heat-rows"></div></details></div>
    </div></section>

  <section class="psec" aria-labelledby="h-temas"><h2 id="h-temas">Temas principales</h2><p class="psec__sub">Los temas con más voces en el territorio elegido y su cambio contra el periodo anterior de la misma duración.</p><div class="psec__body" id="p-topics"></div></section>
  <section class="psec" aria-labelledby="h-serie"><h2 id="h-serie">Voces por tema en el tiempo</h2><p class="psec__sub">Hasta cuatro temas con 5 o más voces. Cambia el periodo en los filtros.</p><div class="psec__body" id="p-series"></div></section>
  <section class="psec" aria-labelledby="h-alertas"><h2 id="h-alertas">Alertas tempranas</h2><p class="psec__sub" id="p-alert-sub"></p><div class="psec__body" id="p-alerts"></div></section>
  <section class="psec" aria-labelledby="h-ods"><h2 id="h-ods">Objetivos de Desarrollo Sostenible (ODS)</h2><p class="psec__sub">Con qué objetivo de la ONU se relaciona cada voz. La relación se estima con reglas de palabras clave y puede equivocarse.</p><div class="psec__body" id="p-sdg"></div></section>
  <section class="psec" aria-labelledby="h-voces"><h2 id="h-voces">Las voces detrás de las cifras</h2><p class="psec__sub">Las voces más recientes que entran en la selección actual. Toda cifra de arriba sale de voces como estas.</p><div class="psec__body" id="p-evidence"></div></section>
  <section class="psec" aria-labelledby="h-calidad"><h2 id="h-calidad">Calidad de los datos y sesgos</h2><div class="psec__body" id="p-quality"></div></section>
</div>`;

export function mountPanel(root: HTMLElement): { show(): void } {
  root.innerHTML = SKELETON;
  const $ = <T extends HTMLElement>(id: string): T => root.querySelector<T>(`#${id}`)!;
  const el = {
    state: $<HTMLSelectElement>('p-state'), mun: $<HTMLSelectElement>('p-mun'), topic: $<HTMLSelectElement>('p-topic'), kind: $<HTMLSelectElement>('p-kind'),
    metric: $<HTMLSelectElement>('p-metric'), period: $<HTMLSelectElement>('p-period'), from: $<HTMLInputElement>('p-from'), to: $<HTMLInputElement>('p-to'), demo: $<HTMLInputElement>('p-demo'),
  };
  let data: { real: AnalyzedVoice[]; examples: AnalyzedVoice[] } = { real: [], examples: [] };
  let heatApi: HeatApi | null = null;
  let started = false;
  let f: Filters = emptyFilters();
  const stateName = new Map<string, string>(), munName = new Map<string, string>(), munLoaded = new Set<string>();
  const ds = (): AnalyzedVoice[] => (el.demo.checked ? data.examples : data.real);
  const place = (v: { stateId: string; municipalityId: string }): string => [munName.get(v.municipalityId), stateName.get(v.stateId)].filter(Boolean).join(', ') || 'México';

  async function ensureMunicipalities(ids: string[]): Promise<void> {
    await Promise.all(ids.filter((id) => !munLoaded.has(id)).map(async (id) => {
      munLoaded.add(id);
      try { (await loadMunicipalities(id)).features.forEach((x) => munName.set(x.properties.municipio_id, x.properties.nombre)); } catch { munLoaded.delete(id); }
    }));
  }

  function readFilters(): void {
    f = { stateId: el.state.value, municipalityId: el.mun.value, topic: el.topic.value, kind: el.kind.value, from: el.from.value, to: el.to.value };
  }
  function applyPeriod(): void {
    const p = el.period.value;
    if (p === 'all') { el.from.value = ''; el.to.value = ''; }
    else if (p !== 'custom') { const now = new Date(); el.to.value = iso(now); el.from.value = iso(new Date(now.getTime() - (Number(p) - 1) * DAY)); }
  }
  async function fillMunicipalities(): Promise<void> {
    el.mun.disabled = true;
    if (!el.state.value) { el.mun.innerHTML = '<option value="">Todos los municipios</option>'; return; }
    await ensureMunicipalities([el.state.value]);
    const list = [...munName.entries()].filter(([id]) => id.startsWith(el.state.value)).sort((a, b) => a[1].localeCompare(b[1], 'es'));
    el.mun.innerHTML = '<option value="">Todos los municipios</option>' + list.map(([id, n]) => `<option value="${id}">${esc(n)}</option>`).join('');
    el.mun.disabled = false;
  }

  /* ───── Secciones ───── */
  function renderBanner(m: number): void {
    const real = data.real.length;
    $('p-banner').innerHTML = el.demo.checked
      ? `<div class="notice notice--demo">${icon('info', 22)}<p><strong>DATOS DE EJEMPLO.</strong> Todo lo que ves ahora es una demostración con voces inventadas; no dice nada sobre la realidad. Desactiva la opción de arriba para ver las voces reales.</p></div>`
      : `<p class="banner">${real ? `Hay <strong>${real}</strong> ${real === 1 ? 'voz real' : 'voces reales'} en total; <strong>${m}</strong> cumplen los filtros actuales.` : 'Todavía no hay voces reales en este navegador.'}${m < K_MIN ? ` <strong>Hay pocas voces (menos de ${K_MIN}):</strong> el panel no muestra tendencias hasta que haya más. <a href="#compartir">Comparte la tuya</a>.` : ''}</p>`;
  }

  async function renderHeat(): Promise<void> {
    const level = f.stateId ? 'municipio' : 'estado';
    const cells = heat(ds(), f, level, el.metric.value as Metric);
    const metric = el.metric.value as Metric, unit = METRICS[metric].unit;
    const shown = Object.values(cells).filter((c) => c.shown), max = Math.max(1, ...shown.map((c) => c.value));
    const view: Record<string, { level: number; text: string }> = {};
    for (const [id, c] of Object.entries(cells)) view[id] = { level: c.shown ? Math.min(5, Math.max(1, Math.ceil((5 * c.value) / max))) : 0, text: c.shown ? `${fmt(c.value)} ${unit}` : `menos de ${K_MIN} voces (no se muestra)` };
    const tema = f.topic ? categoryLabel(f.topic as never) : 'todos los temas';
    $('p-map-sub').textContent = `${METRICS[metric].label} · ${tema} · ${f.stateId ? `municipios de ${stateName.get(f.stateId)}` : 'por estado'}. Toca un territorio para filtrar; solo se colorean los que tienen ${K_MIN} o más voces.`;
    $('p-legend').innerHTML = shown.length
      ? `<p class="legend__title">${METRICS[metric].label}</p><ul class="hlegend">${[1, 2, 3, 4, 5].map((i) => `<li><i class="sw sw--h${i}"></i>hasta ${fmt(metric === 'tasa' ? Math.ceil((max * i) / 5 * 10) / 10 : Math.ceil((max * i) / 5))}</li>`).join('')}<li><i class="sw sw--h0"></i>Menos de ${K_MIN} voces o sin voces</li></ul>`
      : empty(ds().length ? few : 'Sin voces que mostrar en el mapa.');
    const ids = Object.entries(cells).filter(([, c]) => c.shown).sort((a, b) => b[1].value - a[1].value);
    const hiddenN = Object.values(cells).length - ids.length;
    $('p-heat-rows').innerHTML = ids.length
      ? `<div class="table-wrap"><table class="table"><caption class="sr-only">Territorios con ${K_MIN} o más voces</caption><thead><tr><th scope="col">${level === 'estado' ? 'Estado' : 'Municipio'}</th><th scope="col" class="num">${unit}</th><th scope="col" class="num">Voces</th></tr></thead><tbody>${ids.map(([id, c]) => `<tr><th scope="row">${esc((level === 'estado' ? stateName.get(id) : munName.get(id)) ?? id)}</th><td class="num">${fmt(c.value)}</td><td class="num">${c.n}</td></tr>`).join('')}</tbody></table></div>${hiddenN ? `<p class="field__hint">${hiddenN} ${hiddenN === 1 ? 'territorio con menos' : 'territorios con menos'} de ${K_MIN} voces no se muestran.</p>` : ''}`
      : empty('Ningún territorio llega a 5 voces con estos filtros.');
    await heatApi?.update({ stateId: f.stateId, municipalityId: f.municipalityId, cells: view });
  }

  function renderTopics(): void {
    const t = topics(ds(), f);
    if (!t.rows.length) { $('p-topics').innerHTML = empty(few); return; }
    const max = t.rows[0]!.n;
    const delta = (r: (typeof t.rows)[number]): string => {
      if (!t.hasPrevious) return 'Elige un periodo para comparar con el anterior.';
      if (r.delta === null) return `Sin comparación: el periodo anterior tuvo menos de ${K_MIN} voces en este tema.`;
      return r.delta === 0 ? 'Igual que el periodo anterior.' : `<span class="delta delta--${r.delta > 0 ? 'up' : 'down'}">${icon(r.delta > 0 ? 'up' : 'down', 16)}${r.delta > 0 ? 'Sube' : 'Baja'} ${Math.abs(r.delta)} %</span> frente al periodo anterior (${r.prev} voces).`;
    };
    $('p-topics').innerHTML = `<ol class="rows">${t.rows.map((r) => `<li><span class="rows__name">${icon(r.topic, 18)}${categoryLabel(r.topic as never)}</span><span class="rows__n">${r.n} voces</span><span class="rows__track" aria-hidden="true"><i style="width:${(100 * r.n) / max}%"></i></span><span class="rows__note">${delta(r)}</span></li>`).join('')}</ol>${t.hidden ? `<p class="field__hint">${t.hidden} ${t.hidden === 1 ? 'tema' : 'temas'} con menos de ${K_MIN} voces no se muestran.</p>` : ''}`;
  }

  function renderSeries(): void {
    const box = $('p-series'), s = series(ds(), f);
    if (!s) { box.innerHTML = empty(few); return; }
    const W = Math.max(240, (box.clientWidth || 300) - 26), H = 220, L = 34, R = 24, T = 12, B = 30;
    const max = Math.max(1, ...s.lines.flatMap((l) => l.counts)), n = s.labels.length;
    const x = (i: number): number => L + (n === 1 ? (W - L - R) / 2 : (i * (W - L - R)) / (n - 1)), y = (v: number): number => T + (H - T - B) * (1 - v / max);
    const ticks = [0, Math.ceil(max / 2), max];
    const step = Math.max(1, Math.ceil(n / Math.max(2, Math.floor((W - L) / 70))));
    const svg = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto" role="img" aria-labelledby="ch-t ch-d"><title id="ch-t">Voces por tema en el tiempo</title><desc id="ch-d">${s.lines.map((l) => `${categoryLabel(l.topic as never)}: ${l.total} voces`).join('; ')}. Hay una tabla con los mismos datos debajo.</desc>
      ${ticks.map((t) => `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(t)}" y2="${y(t)}"/><text x="${L - 6}" y="${y(t) + 4}" text-anchor="end">${t}</text>`).join('')}
      ${s.labels.map((l, i) => (i % step === 0 ? `<text x="${x(i)}" y="${H - 8}" text-anchor="${i === 0 ? 'start' : i >= n - 1 ? 'end' : 'middle'}">${esc(l)}</text>` : '')).join('')}
      ${s.lines.map((l, k) => `<polyline class="ln ln${k}" fill="none" points="${l.counts.map((v, i) => `${x(i)},${y(v)}`).join(' ')}"/>${l.counts.map((v, i) => `<circle class="pt pt${k}" cx="${x(i)}" cy="${y(v)}" r="${n > 40 ? 0 : 3}"/>`).join('')}`).join('')}</svg>`;
    const keys = `<ul class="keys">${s.lines.map((l, k) => `<li><svg width="34" height="10" aria-hidden="true"><line class="ln ln${k}" x1="0" x2="34" y1="5" y2="5"/></svg>${categoryLabel(l.topic as never)} (${l.total})</li>`).join('')}</ul>`;
    const table = `<details class="details"><summary>Ver como tabla</summary><div class="table-wrap"><table class="table"><caption class="sr-only">Voces por tema y ${s.days === 1 ? 'día' : 'semana'}</caption><thead><tr><th scope="col">${s.days === 1 ? 'Día' : 'Semana desde'}</th>${s.lines.map((l) => `<th scope="col" class="num">${categoryLabel(l.topic as never)}</th>`).join('')}</tr></thead><tbody>${s.labels.map((lb, i) => `<tr><th scope="row">${esc(lb)}</th>${s.lines.map((l) => `<td class="num">${l.counts[i]}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;
    box.innerHTML = `<div class="chart">${svg}</div>${keys}<p class="field__hint">Cada punto es ${s.days === 1 ? 'un día' : 'una semana'}.${s.hidden ? ` ${s.hidden} ${s.hidden === 1 ? 'tema más' : 'temas más'} no se muestran (pocas voces o fuera del top 4).` : ''}</p>${table}`;
  }

  function renderAlerts(): void {
    const r = ALERT_RULE;
    $('p-alert-sub').innerHTML = `Umbral: se avisa cuando, en los últimos ${r.recentDays} días, un tema suma <strong>al menos ${r.minRecent} voces</strong> en un municipio, <strong>${r.ratio} veces o más</strong> el promedio semanal de las ${r.baselineWeeks} semanas anteriores y al menos ${r.minExtra} voces por encima de él. Sin ese mínimo no se muestra nada: una alerta es una señal para revisar, no una conclusión.`;
    const list = alerts(ds(), f);
    $('p-alerts').innerHTML = list.length
      ? `<ul class="alerts">${list.map((a) => `<li class="alert">${icon('bell', 20)}<div><strong>${categoryLabel(a.topic as never)} en ${esc(place(a))}</strong><p>${a.recent} voces en los últimos ${r.recentDays} días; promedio previo de ${fmt(Math.round(a.baselinePerWeek * 10) / 10)} por semana${a.baselinePerWeek === 0 ? ' (sin antecedentes)' : ''}.</p></div></li>`).join('')}</ul>`
      : empty(`Sin alertas con estos filtros. Hacen falta al menos ${r.minRecent} voces recientes sobre un mismo tema y municipio, y un aumento claro frente a su línea base.`);
  }

  function renderSdg(): void {
    const s = sdgs(ds(), f);
    if (!s.rows.length) { $('p-sdg').innerHTML = empty(few); return; }
    const max = s.rows[0]!.n;
    $('p-sdg').innerHTML = `<ol class="rows">${s.rows.map((r) => `<li><span class="rows__name">${esc(sdgLabel(r.sdg))}</span><span class="rows__n">${r.n} voces</span><span class="rows__track" aria-hidden="true"><i style="width:${(100 * r.n) / max}%"></i></span></li>`).join('')}</ol>${s.hidden ? `<p class="field__hint">${s.hidden} ${s.hidden === 1 ? 'grupo' : 'grupos'} con menos de ${K_MIN} voces no se muestran.</p>` : ''}`;
  }

  function renderEvidence(): void {
    const sel = select(ds(), f).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (sel.length < K_MIN) { $('p-evidence').innerHTML = empty(few); return; }
    $('p-evidence').innerHTML = `<p class="wall__count">${sel.length} voces cumplen los filtros; se muestran las ${Math.min(6, sel.length)} más recientes.</p><ul class="wall">${sel.slice(0, 6).map((v) => `<li class="voice"><article><header class="voice__head"><span class="tag tag--${v.analysis.kind}">${icon(v.analysis.kind, 16)}${typeLabel(v.analysis.kind)}</span><span class="voice__cat">${icon(v.analysis.topic, 16)}${categoryLabel(v.analysis.topic)}</span></header><h3 class="voice__title">${esc(v.title)}</h3><p class="voice__text">Urgencia ${urgencyLabel(v.analysis.urgency).toLowerCase()} · ${esc(sdgLabel(v.analysis.sdg))}${v.analysis.auto.topic || v.analysis.auto.kind ? ' · tema o tipo estimados automáticamente' : ''}</p><footer class="voice__foot"><span>${icon('pin', 16)}${esc(place(v))}</span><time datetime="${v.createdAt}">${date(v.createdAt)}</time></footer></article></li>`).join('')}</ul>`;
  }

  function renderQuality(): void {
    const q = quality(ds());
    $('p-quality').innerHTML = `
      <div class="notice" role="note">${icon('info', 22)}<p><strong>Estas voces son una muestra autoseleccionada y no representan a la población.</strong> Participa quien conoce la herramienta, tiene un dispositivo y conexión, y decide escribir. Más voces en un lugar no significa que tenga más problemas, y un lugar sin voces no significa que no los tenga.</p></div>
      ${q.total ? `<div class="kpis">
        <div class="kpi"><p class="kpi__num">${q.total}</p><p class="kpi__label">voces ${el.demo.checked ? 'de ejemplo' : 'reales'} en el conjunto</p></div>
        <div class="kpi"><p class="kpi__num">${q.statesWith5.length}<span class="stat__of"> de ${TOTAL_STATES}</span></p><p class="kpi__label">estados con ${K_MIN} o más voces${q.statesSome ? ` (otros ${q.statesSome} tienen menos y no se detallan)` : ''}</p></div>
        <div class="kpi"><p class="kpi__num">${q.munsWith5.length}</p><p class="kpi__label">municipios con ${K_MIN} o más voces${q.munsSome ? ` (otros ${q.munsSome} tienen menos y no se detallan)` : ''}</p></div>
        <div class="kpi"><p class="kpi__num">${q.topStateShare ? `${q.topStateShare.pct} %` : 'n/d'}</p><p class="kpi__label">${q.topStateShare ? `de las voces vienen de ${esc(stateName.get(q.topStateShare.id) ?? '')}: la muestra se concentra ahí` : 'concentración en un estado: no se calcula con tan pocas voces'}</p></div>
      </div>
      <p class="field__hint">Clasificación automática: el tema se estimó por reglas en ${q.topicAutoPct} % de las voces y el tipo en ${q.kindAutoPct} %; la urgencia y el ODS siempre son estimados. Las reglas no se han evaluado contra revisión humana.</p>
      <div class="quality__cols">
        <div><h3>Cobertura por estado</h3>${q.statesWith5.length ? `<div class="table-wrap"><table class="table"><caption class="sr-only">Estados con ${K_MIN} o más voces</caption><thead><tr><th scope="col">Estado</th><th scope="col" class="num">Voces</th></tr></thead><tbody>${q.statesWith5.map((s) => `<tr><th scope="row">${esc(stateName.get(s.id) ?? s.id)}</th><td class="num">${s.n}</td></tr>`).join('')}</tbody></table></div>` : empty(few)}</div>
        <div><h3>Voces por municipio</h3>${q.munsWith5.length ? `<div class="table-wrap"><table class="table"><caption class="sr-only">Municipios con ${K_MIN} o más voces</caption><thead><tr><th scope="col">Municipio</th><th scope="col" class="num">Voces</th></tr></thead><tbody>${q.munsWith5.slice(0, 15).map((m) => `<tr><th scope="row">${esc(place({ stateId: m.stateId, municipalityId: m.id }))}</th><td class="num">${m.n}</td></tr>`).join('')}</tbody></table></div>` : empty(few)}</div>
      </div>` : empty('Todavía no hay voces para evaluar la calidad de la muestra.')}
      <p><a href="#/metodologia">Leer la metodología completa y lo que no se puede concluir</a></p>`;
  }

  async function render(): Promise<void> {
    readFilters();
    const vs = ds();
    await ensureMunicipalities([...new Set([...vs.map((v) => v.stateId), ...(f.stateId ? [f.stateId] : [])])]);
    renderBanner(select(vs, f).length);
    renderTopics(); renderSeries(); renderAlerts(); renderSdg(); renderEvidence(); renderQuality();
    const exp = toCsv(vs, f, { state: (id) => stateName.get(id) ?? '', mun: (id) => munName.get(id) ?? '' });
    const btn = $<HTMLButtonElement>('p-export');
    btn.disabled = el.demo.checked || exp.rows === 0;
    $('p-export-note').textContent = el.demo.checked ? 'La descarga está desactivada con datos de ejemplo.' : exp.rows ? `${exp.rows} filas agregadas, sin contactos ni textos.` : `No hay grupos de ${K_MIN} o más voces para descargar.`;
    await renderHeat();
  }

  async function reload(): Promise<void> { data = await voicesService.listForAnalysis(); await render(); }

  async function start(): Promise<void> {
    started = true;
    const params = new URLSearchParams(window.location.hash.split('?')[1] ?? '');
    el.demo.checked = params.has('ejemplo') || window.location.hash.includes('ejemplo');   // enlace directo a la demostración: #/panel?ejemplo
    const states = await statesList().catch(() => []);
    states.forEach((s) => stateName.set(s.id, s.name));
    el.state.innerHTML = '<option value="">Todo México</option>' + states.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join('');
    if (params.get('estado')) el.state.value = params.get('estado')!;
    if (params.get('tema')) el.topic.value = params.get('tema')!;
    if (params.get('metrica')) el.metric.value = params.get('metrica')!;
    if (params.get('periodo')) el.period.value = params.get('periodo')!;
    applyPeriod();
    if (el.state.value) await fillMunicipalities();
    if (params.get('municipio')) el.mun.value = params.get('municipio')!;
    await reload();

    el.state.addEventListener('change', async () => { await fillMunicipalities(); void render(); });
    [el.mun, el.topic, el.kind, el.metric, el.from, el.to].forEach((c) => c.addEventListener('change', () => { if (c === el.from || c === el.to) el.period.value = 'custom'; void render(); }));
    el.period.addEventListener('change', () => { applyPeriod(); void render(); });
    el.demo.addEventListener('change', () => void render());
    $('p-clear').addEventListener('click', async () => { el.state.value = ''; el.mun.value = ''; el.topic.value = ''; el.kind.value = ''; el.period.value = '30'; applyPeriod(); await fillMunicipalities(); void render(); });
    $('p-export').addEventListener('click', () => {
      const { csv } = toCsv(ds(), f, { state: (id) => stateName.get(id) ?? '', mun: (id) => munName.get(id) ?? '' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([`\ufeff${csv}`], { type: 'text/csv;charset=utf-8' }));
      a.download = `mexicoescucha-agregados-${iso(new Date())}.csv`;
      a.click(); URL.revokeObjectURL(a.href);
    });
    bus.addEventListener(VOICES_CHANGED, () => void reload());
    new ResizeObserver(() => { if (started && root.clientWidth) renderSeries(); }).observe($('p-series'));

    try {
      heatApi = await initHeatmap($('p-map'), async (kind, id) => {
        if (kind === 'estado') { el.state.value = id; el.mun.value = ''; await fillMunicipalities(); } else el.mun.value = id;
        void render();
      });
      root.querySelectorAll<HTMLButtonElement>('[data-z]').forEach((b) => b.addEventListener('click', async () => {
        const z = Number(b.dataset.z);
        if (z) heatApi?.zoom(z as 1 | -1); else { el.state.value = ''; el.mun.value = ''; await fillMunicipalities(); void render(); }
      }));
      await renderHeat();
    } catch (e) {
      $('p-map').innerHTML = '<p class="map__fallback">No se pudo cargar el mapa en este navegador. Usa la tabla y los filtros.</p>';
      console.warn('Mapa de calor no disponible:', e);
    }
  }

  return { show(): void { if (!started) void start(); else { heatApi?.resize(); void reload(); } } };
}
