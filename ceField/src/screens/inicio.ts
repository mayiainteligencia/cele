import { icon } from '../components/icons';
import { demoBadge, esc } from '../components/ui';
import { municipalitiesList, statesList } from '../data/geo';
import { go, retryTerritory, setRole, setTerritory, state } from '../state';
import type { Place } from '../types';

const COUNTRIES: Place[] = [{ id: 'MX', name: 'México' }];   // igual que ceNetwork: solo México activo por ahora

const opts = (list: Place[], current: string): string =>
  '<option value="">Seleccionar</option>' + list.map((p) => `<option value="${p.id}"${p.id === current ? ' selected' : ''}>${esc(p.name)}</option>`).join('');

export function inicio(root: HTMLElement): () => void {
  let alive = true;
  let country = state.municipioId ? 'MX' : '';
  let st = state.stateId, mun = state.municipioId;
  root.innerHTML = `
    <section class="screen screen--narrow" aria-labelledby="t-inicio">
      <header class="screen__head"><h1 id="t-inicio">Elige dónde vas a trabajar</h1>${demoBadge()}</header>
      <p class="lead">ceField te dice a qué secciones ir, qué ya se cubrió y qué dice la gente. Elige tu territorio para empezar.</p>

      <section class="card roles" aria-labelledby="t-rol">
        <h2 class="card__title" id="t-rol">Tu rol</h2>
        <div class="roles__grid" role="radiogroup" aria-label="Rol">
          <button type="button" class="role" role="radio" data-role="brigadista">${icon('door', 28)}<strong>Brigadista</strong><span>Ruta del día y registro de visitas, pensado para el celular.</span></button>
          <button type="button" class="role" role="radio" data-role="coordinador">${icon('users', 28)}<strong>Coordinador</strong><span>Cobertura y avance del equipo, pensado para la computadora.</span></button>
        </div>
      </section>

      <form class="card terr" id="terr" novalidate>
        <h2 class="card__title">Territorio</h2>
        <label class="field"><span>País</span><select id="s-pais" aria-describedby="terr-help">${opts(COUNTRIES, country)}</select></label>
        <label class="field"><span>Estado</span><select id="s-est" disabled><option value="">Seleccionar</option></select></label>
        <label class="field"><span>Municipio o alcaldía</span><select id="s-mun" disabled><option value="">Seleccionar</option></select></label>
        <p class="hint" id="terr-help" aria-live="polite">Aún no hay territorio elegido. Las secciones del mapa son de demostración y se generan dentro del municipio que elijas.</p>
        <p class="err" id="terr-err" role="alert" hidden></p>
        <button type="submit" class="btn btn--primary btn--big" id="go" disabled>Continuar ${icon('arrow', 22)}</button>
      </form>
    </section>`;
  const $ = <T extends HTMLElement>(s: string): T => root.querySelector<T>(s)!;
  const sP = $<HTMLSelectElement>('#s-pais'), sE = $<HTMLSelectElement>('#s-est'), sM = $<HTMLSelectElement>('#s-mun');
  const btn = $<HTMLButtonElement>('#go'), help = $('#terr-help'), err = $('#terr-err');
  const paintRoles = (): void => root.querySelectorAll<HTMLElement>('.role').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.role === state.role)));
  paintRoles();
  root.querySelectorAll<HTMLElement>('.role').forEach((b) => b.addEventListener('click', () => { setRole(b.dataset.role as 'brigadista' | 'coordinador'); paintRoles(); }));
  const sync = (): void => { btn.disabled = !(country && st && mun); };

  const showError = (msg: string): void => { err.hidden = !msg; err.textContent = msg; };
  async function fillStates(): Promise<void> {
    sE.disabled = true; sE.innerHTML = '<option value="">Cargando…</option>';
    try { const l = await statesList(); if (!alive) return; sE.innerHTML = opts(l, st); sE.disabled = false; showError(''); }
    catch { if (alive) { sE.innerHTML = '<option value="">Seleccionar</option>'; showError(navigator.onLine ? 'No se pudo cargar la lista de estados.' : 'Sin conexión: no se pudo cargar la lista de estados.'); } }
  }
  async function fillMuns(): Promise<void> {
    sM.disabled = true; sM.innerHTML = '<option value="">Cargando…</option>';
    const asked = st;
    try { const l = await municipalitiesList(asked); if (!alive || asked !== st) return; sM.innerHTML = opts(l, mun); sM.disabled = false; showError(''); help.textContent = `${l.length} municipios disponibles. Elige uno para continuar.`; }
    catch { if (alive && asked === st) { sM.innerHTML = '<option value="">Seleccionar</option>'; showError(navigator.onLine ? 'No se pudieron cargar los municipios.' : 'Sin conexión: no se pudieron cargar los municipios.'); } }
  }
  sP.addEventListener('change', () => {
    country = sP.value; st = ''; mun = ''; sM.innerHTML = '<option value="">Seleccionar</option>'; sM.disabled = true;
    if (country) void fillStates(); else { sE.innerHTML = '<option value="">Seleccionar</option>'; sE.disabled = true; }
    sync();
  });
  sE.addEventListener('change', () => { st = sE.value; mun = ''; sM.disabled = true; sM.innerHTML = '<option value="">Seleccionar</option>'; if (st) void fillMuns(); sync(); });
  sM.addEventListener('change', () => { mun = sM.value; sync(); });
  root.querySelector('#terr')!.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!(country && st && mun)) return;
    void (st === state.stateId && mun === state.municipioId && state.load === 'error' ? retryTerritory() : setTerritory(st, mun));
    go(state.role === 'coordinador' ? 'cobertura' : 'ruta');
  });
  if (country) { void fillStates().then(() => { if (st) void fillMuns().then(sync); }); }
  sync();
  return () => { alive = false; };
}
