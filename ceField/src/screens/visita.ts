import { icon } from '../components/icons';
import { demoBadge, emptyBox, errorBox, esc, loadingBox } from '../components/ui';
import { ME, THEMES, dayLabel } from '../data/demo';
import { addVisit, go, retryTerritory, simulateSync, state, subscribe } from '../state';
import type { Intent, Result, SyncStatus } from '../types';

const RESULTS: [Result, string, string][] = [['atendio', 'Atendió', 'check'], ['no-estaba', 'No estaba', 'door'], ['rechazo', 'Rechazó', 'x']];
const INTENTS: [Intent, string][] = [['favorable', 'Favorable'], ['indeciso', 'Indeciso'], ['contrario', 'Contrario']];
export const SYNC_LABEL: Record<SyncStatus, string> = { device: 'Guardado en el dispositivo', pending: 'Pendiente de sincronizar', synced: 'Sincronizado' };
const SYNC_ICON: Record<SyncStatus, string> = { device: 'save', pending: 'cloudup', synced: 'cloud' };
export const syncChip = (s: SyncStatus): string => `<span class="sync sync--${s}">${icon(SYNC_ICON[s], 16)}${SYNC_LABEL[s]}</span>`;

export function visita(root: HTMLElement): () => void {
  const head = `<header class="screen__head"><h1 id="t-visita">Registro de visita</h1>${demoBadge()}</header>`;
  if (!state.municipioId) {
    root.innerHTML = `<section class="screen" aria-labelledby="t-visita">${head}${emptyBox('Aún no elegiste territorio', 'Elige estado y municipio para registrar visitas.', '<button type="button" class="btn btn--primary" data-act="inicio">Elegir territorio</button>')}</section>`;
    root.querySelector('[data-act=inicio]')!.addEventListener('click', () => go('inicio'));
    return () => {};
  }
  if (state.load === 'loading') { root.innerHTML = `<section class="screen" aria-labelledby="t-visita">${head}${loadingBox('Cargando secciones')}</section>`; return () => {}; }
  if (state.load === 'error') {
    root.innerHTML = `<section class="screen" aria-labelledby="t-visita">${head}${errorBox(state.loadError)}</section>`;
    root.querySelector('[data-act=retry]')!.addEventListener('click', () => void retryTerritory());
    return () => {};
  }
  const mine = state.sections.filter((s) => s.brigadistaId === ME).sort((a, b) => a.n - b.n);
  if (!mine.length) { root.innerHTML = `<section class="screen" aria-labelledby="t-visita">${head}${emptyBox('Sin secciones asignadas', 'No hay secciones de demostración asignadas a tu ruta en este municipio.')}</section>`; return () => {}; }

  let result: Result | '' = '', intent: Intent | '' = '';
  const themes = new Set<string>();
  root.innerHTML = `
    <section class="screen screen--narrow" aria-labelledby="t-visita">
      ${head}
      <form id="vf" class="vform" novalidate>
        <label class="field"><span>Sección</span>
          <select id="f-sec" required aria-describedby="e-sec">
            <option value="">Seleccionar</option>
            ${mine.map((s) => `<option value="${s.id}"${s.id === state.visitSectionId ? ' selected' : ''}>${s.id} · ${esc(dayLabel(s.dayId).split(',')[0])}</option>`).join('')}
          </select><small class="err" id="e-sec" hidden></small></label>

        <fieldset class="group"><legend>1. Resultado</legend>
          <div class="big3" role="radiogroup" aria-describedby="e-res">${RESULTS.map(([v, l, i]) => `<button type="button" class="opt" role="radio" aria-checked="false" data-res="${v}">${icon(i, 24)}<span>${l}</span></button>`).join('')}</div>
          <small class="err" id="e-res" hidden></small></fieldset>

        <fieldset class="group" id="g-int"><legend>2. Intención de voto</legend>
          <div class="big3" role="radiogroup" aria-describedby="e-int">${INTENTS.map(([v, l]) => `<button type="button" class="opt opt--${v}" role="radio" aria-checked="false" data-int="${v}"><span>${l}</span></button>`).join('')}</div>
          <small class="hint" id="h-int">Solo aplica si la persona atendió.</small><small class="err" id="e-int" hidden></small></fieldset>

        <fieldset class="group"><legend>3. Tema que le preocupa <small>(opcional, puedes elegir varios)</small></legend>
          <div class="chips">${THEMES.map((t) => `<button type="button" class="tchip" aria-pressed="false" data-theme="${esc(t)}">${esc(t)}</button>`).join('')}</div></fieldset>

        <label class="field"><span>Nota <small>(opcional; no escribas nombres ni datos personales)</small></span>
          <textarea id="f-note" rows="3" maxlength="280"></textarea></label>

        <button type="submit" class="btn btn--primary btn--big" id="save">${icon('save', 22)}<span>Guardar visita</span></button>
        <p class="hint" id="save-msg" role="status" aria-live="polite"></p>
      </form>

      <section class="card" aria-labelledby="t-hist"><h2 class="card__title" id="t-hist">Visitas guardadas en este dispositivo</h2>
        <p class="hint">La sincronización es simulada: todavía no hay servidor.</p><div id="hist"></div></section>
    </section>`;
  const $ = <T extends HTMLElement>(s: string): T => root.querySelector<T>(s)!;
  const sec = $<HTMLSelectElement>('#f-sec'), save = $<HTMLButtonElement>('#save'), msg = $('#save-msg');
  const setErr = (id: string, t: string): void => { const e = $(id); e.hidden = !t; e.textContent = t; };

  const pick = (attr: 'res' | 'int', val: string): void => {
    root.querySelectorAll<HTMLElement>(`[data-${attr}]`).forEach((b) => b.setAttribute('aria-checked', String(b.dataset[attr] === val)));
  };
  const intentOn = (): void => {
    const on = result === 'atendio';
    root.querySelectorAll<HTMLButtonElement>('[data-int]').forEach((b) => { b.disabled = !on; });
    $('#g-int').classList.toggle('is-off', !on);
    if (!on) { intent = ''; pick('int', ''); }
  };
  intentOn();
  root.querySelectorAll<HTMLElement>('[data-res]').forEach((b) => b.addEventListener('click', () => { result = b.dataset.res as Result; pick('res', result); intentOn(); setErr('#e-res', ''); }));
  root.querySelectorAll<HTMLElement>('[data-int]').forEach((b) => b.addEventListener('click', () => { intent = b.dataset.int as Intent; pick('int', intent); setErr('#e-int', ''); }));
  root.querySelectorAll<HTMLElement>('[data-theme]').forEach((b) => b.addEventListener('click', () => {
    const t = b.dataset.theme!; if (themes.has(t)) themes.delete(t); else themes.add(t);
    b.setAttribute('aria-pressed', String(themes.has(t)));
  }));
  sec.addEventListener('change', () => { setErr('#e-sec', ''); state.visitSectionId = sec.value; });

  const renderHist = (): void => {
    const list = state.visits.filter((v) => v.municipioId === state.municipioId).slice(0, 6);
    $('#hist').innerHTML = list.length ? `<ul class="hist">${list.map((v) => `<li><div><strong>Sección ${esc(v.sectionId)}</strong> · ${esc(RESULTS.find((r) => r[0] === v.result)![1])}${v.intent ? ' · ' + esc(INTENTS.find((i) => i[0] === v.intent)![1]) : ''}<small>${new Intl.DateTimeFormat('es-MX', { hour: '2-digit', minute: '2-digit' }).format(v.at)}${v.themes.length ? ' · ' + esc(v.themes.join(', ')) : ''}</small></div>${syncChip(v.status)}</li>`).join('')}</ul>` :
      emptyBox('Aún no hay visitas', 'Cuando guardes una, aparecerá aquí con su estado de sincronización.').replace('statebox"', 'statebox statebox--small"');
  };
  renderHist();
  const off = subscribe((t) => { if (t === 'visits') renderHist(); });

  $('#vf').addEventListener('submit', (e) => {
    e.preventDefault();
    let bad = false;
    if (!sec.value) { setErr('#e-sec', 'Elige la sección que visitaste.'); bad = true; } else setErr('#e-sec', '');
    if (!result) { setErr('#e-res', 'Elige qué pasó en la puerta.'); bad = true; } else setErr('#e-res', '');
    if (result === 'atendio' && !intent) { setErr('#e-int', 'Elige la intención de voto.'); bad = true; } else setErr('#e-int', '');
    if (bad) { msg.textContent = 'Revisa los campos marcados.'; (root.querySelector('.err:not([hidden])') as HTMLElement | null)?.scrollIntoView({ block: 'center' }); return; }
    const v = addVisit({ sectionId: sec.value, result: result as Result, intent: intent || null, themes: [...themes], note: $<HTMLTextAreaElement>('#f-note').value.trim() });
    simulateSync(v.id);
    msg.textContent = state.online ? 'Visita guardada en el dispositivo. Se sincronizará en unos segundos.' : 'Visita guardada en el dispositivo. Está pendiente de sincronizar: no hay conexión.';
    save.classList.add('is-saved'); save.querySelector('span')!.textContent = 'Guardado';
    // limpiar para la siguiente puerta, conservando la sección
    result = ''; intent = ''; themes.clear(); pick('res', ''); pick('int', ''); intentOn();
    root.querySelectorAll('[data-theme]').forEach((b) => b.setAttribute('aria-pressed', 'false'));
    $<HTMLTextAreaElement>('#f-note').value = '';
    setTimeout(() => { save.classList.remove('is-saved'); const s = save.querySelector('span'); if (s) s.textContent = 'Guardar visita'; }, 2200);
  });
  return off;
}
