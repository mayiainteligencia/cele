/** Centro de alertas con bandejas (Requiere acción, Oportunidades, Información). Todo se filtra, agrupa y ordena en el cliente: cambiar de filtro no vuelve a pedir ni a recalcular nada. */
import { botonAlternativa } from './alternativas';
import { type AlertaSc, type Categoria, esc, fechaCorta, guardarLocal, ICONO, leerLocal, NIVEL_TXT, type Nivel, type Panel, PLAT, PLAT_CORTO } from './senalComun';

const CLAVE = 'cenet-bd-filtros';
const PAGINA = 50;
type EstadoF = 'nuevas' | 'pospuestas' | 'atendidas';
interface Filtros { tab: Categoria; plat: string; estado: EstadoF; periodo: '' | 'hoy' | '7' | '30'; grav: '' | Nivel; orden: 'gravedad' | 'recientes' | 'interaccion' }
const DEF: Filtros = { tab: 'riesgo', plat: '', estado: 'nuevas', periodo: '', grav: '', orden: 'gravedad' };
interface Grupo { rep: AlertaSc; miembros: AlertaSc[] }

export interface Deps {
  abrir(a: AlertaSc): void;
  cambiar(a: AlertaSc, estado: string): Promise<void>;
  panel(): Panel | null;
  confirmar(mensaje: string): Promise<boolean>;
  verResumen(): void;
  cerrar(): void;
  ventanasApagadas(): boolean;
  reactivar(): void;
}
export interface Bandejas { pintar(xs: AlertaSc[], cargando?: boolean): void; abrirTab(t: Categoria): void }

export const estadoEf = (a: AlertaSc): EstadoF => a.estado === 'atendida' ? 'atendidas' : a.estado === 'pospuesta' && (!a.pospuesta_hasta || new Date(a.pospuesta_hasta) > new Date()) ? 'pospuestas' : 'nuevas';
const RG: Record<string, number> = { critica: 0, atencion: 1, informativa: 2 };

function agrupar(xs: AlertaSc[]): Grupo[] {
  const m = new Map<string, AlertaSc[]>();
  for (const a of xs) {
    const k = `${a.tema || ''}|${a.clave || a.id}`;   // una tarjeta por historia: misma narrativa o tema en varias búsquedas = una sola
    if (!m.has(k)) m.set(k, []);
    m.get(k)!.push(a);
  }
  return [...m.values()].map((ms) => { ms.sort((x, y) => (y.ultima || '').localeCompare(x.ultima || '')); return { rep: ms[0], miembros: ms }; });
}

function enPeriodo(a: AlertaSc, p: Filtros['periodo']): boolean {
  if (!p) return true;
  const t = new Date(a.ultima || a.creada || 0).getTime();
  const ahora = new Date();
  if (p === 'hoy') return new Date(t).toDateString() === ahora.toDateString();
  return t >= ahora.getTime() - Number(p) * 86400000;
}

/** ¿Pasa el grupo los filtros? `omitir` quita un grupo de filtros (para los contadores de cada chip). */
function pasa(g: Grupo, f: Filtros, omitir?: keyof Filtros): boolean {
  const a = g.rep;
  return (omitir === 'tab' || a.categoria === f.tab) && (omitir === 'plat' || !f.plat || a.plataformas.includes(f.plat)) && (omitir === 'estado' || estadoEf(a) === f.estado)
    && (omitir === 'periodo' || enPeriodo(a, f.periodo)) && (omitir === 'grav' || !f.grav || a.nivel === f.grav);
}

function ordenar(gs: Grupo[], o: Filtros['orden']): Grupo[] {
  const fresco = (x: Grupo, y: Grupo) => (y.rep.ultima || '').localeCompare(x.rep.ultima || '');
  const alcance = (x: Grupo, y: Grupo) => y.rep.alcance - x.rep.alcance;
  return [...gs].sort(o === 'recientes' ? (x, y) => fresco(x, y) || alcance(x, y) : o === 'interaccion' ? (x, y) => alcance(x, y) || fresco(x, y)
    : (x, y) => (RG[x.rep.nivel] - RG[y.rep.nivel]) || fresco(x, y) || alcance(x, y));   // gravedad, luego frescura, luego alcance
}

export interface MejorAccion { texto: string; tab: Categoria | null; alt: { tipo: string; sentimiento: 'pos' | 'neg' | 'neu'; titulo: string } | null }
export function mejorAccion(xs: AlertaSc[], panel: Panel | null): MejorAccion {
  const nuevas = xs.filter((a) => estadoEf(a) === 'nuevas');
  const riesgos = nuevas.filter((a) => a.categoria === 'riesgo').sort((a, b) => RG[a.nivel] - RG[b.nivel]);
  if (riesgos.length) return { texto: `Atender: ${riesgos[0].titulo}`, tab: 'riesgo', alt: null };
  if (panel && panel.indice !== null) {
    if (panel.preliminar) return { texto: 'Ampliar la muestra: hay pocas publicaciones de terceros. Amplía el periodo o las plataformas antes de concluir.', tab: null, alt: null };
    const s = panel.nivel === 'favorable' ? 'pos' : panel.nivel === 'dividido' ? 'neu' : 'neg';
    return { texto: s === 'pos' ? 'Sostener lo favorable: confirma que la opinión sea de terceros y repite el formato que funcionó.' : s === 'neu' ? 'Mover la opinión dividida hacia lo favorable con un logro verificable.' : 'Revisar la caída y preparar una respuesta.',
      tab: null, alt: { tipo: 'medidor', sentimiento: s, titulo: `Índice de sentimiento ${panel.indice} (${panel.etiqueta})` } };
  }
  const ops = nuevas.filter((a) => a.categoria === 'oportunidad');
  if (ops.length) return { texto: `Revisar ${ops.length} ${ops.length === 1 ? 'oportunidad' : 'oportunidades'} de menciones favorables.`, tab: 'oportunidad', alt: null };
  return { texto: 'Abre una búsqueda guardada o ejecuta el monitoreo para generar alertas.', tab: null, alt: null };
}

export function resumenDia(xs: AlertaSc[], panel: Panel | null): string[] {
  const nuevas = xs.filter((a) => estadoEf(a) === 'nuevas');
  const r = nuevas.filter((a) => a.categoria === 'riesgo'), o = nuevas.filter((a) => a.categoria === 'oportunidad'), i = nuevas.filter((a) => a.categoria === 'informacion');
  const crit = r.filter((a) => a.nivel === 'critica').length;
  const t = panel?.tendencia;
  const lineas = [`${r.length} ${r.length === 1 ? 'riesgo requiere' : 'riesgos requieren'} acción${crit ? ` (${crit} ${crit === 1 ? 'crítico' : 'críticos'})` : ''}.`,
    `${o.length} ${o.length === 1 ? 'oportunidad detectada' : 'oportunidades detectadas'}.`,
    panel && panel.indice !== null ? `Índice de sentimiento: ${panel.indice} (${panel.etiqueta})${t && t.delta !== null ? `, ${t.delta > 0 ? '+' : ''}${t.delta} frente al periodo anterior` : ''}.` : 'Índice de sentimiento: abre una búsqueda guardada para verlo.'];
  if (i.length) lineas.push(`${i.length} ${i.length === 1 ? 'aviso informativo' : 'avisos informativos'} en el centro.`);
  lineas.push(`Acción más importante: ${mejorAccion(xs, panel).texto}`);
  return lineas;
}

export function montarBandejas(host: HTMLElement, deps: Deps): Bandejas {
  let todas: AlertaSc[] = [];
  let cargando = true;
  let f: Filtros = { ...DEF, ...leerLocal<Partial<Filtros>>(CLAVE, {}), tab: 'riesgo' };
  const sel = new Set<string>();
  const abiertas = new Set<string>();
  let paginas = 1;
  let activo = '';
  host.innerHTML = '<div class="cenet-sr-only" aria-live="polite" id="cenet-bd-live"></div><div id="cenet-bd-cont"></div>';
  const cont = host.querySelector<HTMLElement>('#cenet-bd-cont')!;
  const live = host.querySelector<HTMLElement>('#cenet-bd-live')!;

  const grupos = () => agrupar(todas);
  const visibles = () => ordenar(grupos().filter((g) => pasa(g, f)), f.orden);
  const guardarF = () => { const { tab: _t, ...resto } = f; guardarLocal(CLAVE, resto); };

  function chips(grupo: keyof Filtros, titulo: string, opciones: [string, string][]): string {
    const gs = grupos();
    return `<div class="cenet-bd-chips" role="group" aria-label="${esc(titulo)}"><span class="cenet-bd-chips__t">${esc(titulo)}</span>${opciones.map(([v, et]) => {
      const n = gs.filter((g) => pasa({ ...g }, { ...f, [grupo]: v }, undefined) ).length;   // contador por chip: respeta los demás filtros
      return `<button type="button" class="cenet-bd-chip" data-chip="${grupo}:${v}" aria-pressed="${f[grupo] === v}">${esc(et)} <b>${n}</b></button>`;
    }).join('')}</div>`;
  }

  function tarjeta(g: Grupo): string {
    const a = g.rep, c = a.cifras, abierta = abiertas.has(a.id);
    const clave = a.categoria === 'oportunidad' ? 'oportunidad' : a.nivel;
    const etiqueta = a.categoria === 'oportunidad' ? 'Oportunidad' : NIVEL_TXT[a.nivel];
    const d = c.indice_antes !== null && c.indice_ahora !== null ? c.indice_ahora - c.indice_antes : null;
    const cifras = `${c.menciones} ${c.menciones === 1 ? 'mención' : 'menciones'} · ${c.cuentas} ${c.cuentas === 1 ? 'cuenta' : 'cuentas'}${d !== null ? ` · índice ${c.indice_antes} a ${c.indice_ahora} (${d > 0 ? '+' : ''}${d})` : ''}`;
    const sent = a.categoria === 'oportunidad' ? 'pos' : a.categoria === 'riesgo' ? 'neg' : 'neu';
    const ev = a.evidencia.slice(0, 3).map((e) => `<li><span>${esc(e.texto)}</span><small>${esc(PLAT[e.plataforma] || e.plataforma)}${e.fuente ? ` · ${esc(e.fuente)}` : ''} · ${e.interacciones} interacciones${e.url ? ` · <a href="${esc(e.url)}" target="_blank" rel="noopener noreferrer">ver publicación</a>` : ''}</small></li>`).join('');
    return `<article class="cenet-bd-card cenet-bd-card--${clave}${activo === a.id ? ' is-activa' : ''}" data-id="${esc(a.id)}" tabindex="0" aria-label="${esc(`${etiqueta}: ${a.titulo}`)}">
      <div class="cenet-bd-card__top"><input type="checkbox" data-sel="${esc(a.id)}" aria-label="Seleccionar: ${esc(a.titulo)}"${sel.has(a.id) ? ' checked' : ''}>
        <span class="cenet-nv cenet-nv--${clave}">${ICONO[clave]}${esc(etiqueta)}</span>
        <button type="button" class="cenet-bd-card__t" data-exp="${esc(a.id)}" aria-expanded="${abierta}">${esc(a.titulo)}</button></div>
      <div class="cenet-bd-card__meta"><span>${esc(cifras)}</span><span>Última actividad ${esc(fechaCorta(a.ultima))}</span>
        <span class="cenet-bd-plats" aria-label="Plataformas: ${esc(a.plataformas.map((p) => PLAT[p] || p).join(', '))}">${a.plataformas.map((p) => `<i class="cenet-plat" title="${esc(PLAT[p] || p)}">${esc(PLAT_CORTO[p] || p)}</i>`).join('')}</span>
        ${g.miembros.length > 1 ? `<span>${g.miembros.length} búsquedas</span>` : ''}${a.estado !== 'nueva' && a.estado !== 'vista' ? `<span>${esc(a.estado)}</span>` : ''}</div>
      ${abierta ? `<div class="cenet-bd-card__det"><p>${esc(a.que_paso)}</p>${ev ? `<h4>Posts clave</h4><ol class="cenet-sc-lista">${ev}</ol>` : '<p class="cenet-sc__nota">Sin publicaciones de evidencia.</p>'}
        <div class="cenet-bd-acc"><button type="button" class="cenet-sc__btn" data-abrir="${esc(a.id)}">Abrir</button><button type="button" class="cenet-sc__btn" data-act="visto" data-id="${esc(a.id)}">Marcar visto</button>
          <button type="button" class="cenet-sc__btn" data-act="posponer" data-id="${esc(a.id)}">Posponer 1 hora</button><button type="button" class="cenet-sc__btn" data-act="atender" data-id="${esc(a.id)}">Atender</button>
          ${a.demo || a.categoria !== 'riesgo' ? '' : `<button type="button" class="cenet-sc__btn" data-tarea-alerta="${esc(a.scope)}|${esc(a.id)}">Crear tarea</button>`}
          ${botonAlternativa({ tipo: 'alerta', sentimiento: sent, titulo: a.titulo, hid: a.demo ? 'demo' : a.scope, datos: { que_paso: a.que_paso, cifras: a.cifras, evidencia: a.evidencia.slice(0, 3).map((e) => e.texto), plataformas: a.plataformas } })}</div></div>` : ''}
    </article>`;
  }

  function render(): void {
    const gs = grupos();
    const lista = visibles();
    const nTab = (t: Categoria) => gs.filter((g) => pasa(g, { ...f, tab: t })).length;
    const pag = lista.slice(0, paginas * PAGINA);
    const panel = deps.panel();
    const mejor = mejorAccion(todas, panel);
    const sinRiesgos = !gs.some((g) => g.rep.categoria === 'riesgo' && estadoEf(g.rep) === 'nuevas');
    const fija = f.tab === 'riesgo' && sinRiesgos && panel && panel.indice !== null && panel.nivel === 'favorable' && !panel.preliminar;
    const objetivo = sel.size ? lista.filter((g) => sel.has(g.rep.id)) : lista;
    const txtObj = sel.size ? `${sel.size} ${sel.size === 1 ? 'seleccionada' : 'seleccionadas'}` : `todo lo filtrado: ${lista.length}`;
    const hayFiltros = f.plat || f.periodo || f.grav || f.estado !== 'nuevas';
    const vacio = `<div class="cenet-sc-vacio"><strong>${f.tab === 'riesgo' ? 'No hay riesgos que requieran acción con estos filtros.' : f.tab === 'oportunidad' ? 'No hay oportunidades con estos filtros.' : 'No hay avisos informativos con estos filtros.'}</strong>
      <p>Siguiente mejor acción: ${esc(mejor.texto)}</p>${mejor.tab && mejor.tab !== f.tab ? `<button type="button" class="cenet-sc__btn" data-irtab="${mejor.tab}">Ir a la bandeja</button>` : ''}${hayFiltros ? '<button type="button" class="cenet-sc__btn" data-limpiar>Limpiar filtros</button>' : ''}</div>`;
    cont.innerHTML = `<div class="cenet-bd__cab"><h2 class="cenet-sc-panel__t">Centro de alertas</h2><div class="cenet-bd__cab-acc"><button type="button" class="cenet-sc__btn" data-resumen>Resumen del día</button><button type="button" class="cenet-sc__btn" data-cerrar-panel>Cerrar</button></div></div>
      ${deps.ventanasApagadas() ? '<p class="cenet-sc-aviso">Las ventanas emergentes están desactivadas porque pospusiste varias seguidas: las críticas se muestran solo en la banda superior. <button type="button" class="cenet-sc__btn" data-reactivar>Reactivar ventanas</button></p>' : ''}
      <div class="cenet-bd-tabs" role="tablist" aria-label="Bandejas">${([['riesgo', 'Requiere acción'], ['oportunidad', 'Oportunidades'], ['informacion', 'Información']] as [Categoria, string][]).map(([t, et]) =>
        `<button type="button" role="tab" class="cenet-bd-tab" data-tab="${t}" aria-selected="${f.tab === t}">${et} <b>${nTab(t)}</b></button>`).join('')}</div>
      <div class="cenet-bd__filtros">${chips('plat', 'Plataforma', [['facebook', 'Facebook'], ['x', 'X'], ['tiktok', 'TikTok'], ['instagram', 'Instagram']])}
        ${chips('estado', 'Estado', [['nuevas', 'Nuevas'], ['pospuestas', 'Pospuestas'], ['atendidas', 'Atendidas']])}${chips('periodo', 'Periodo', [['hoy', 'Hoy'], ['7', '7 días'], ['30', '30 días']])}
        ${chips('grav', 'Gravedad', [['critica', 'Crítica'], ['atencion', 'Atención'], ['informativa', 'Informativa']])}
        <div class="cenet-bd-chips"><label class="cenet-bd-chips__t" for="cenet-bd-orden">Orden</label><select id="cenet-bd-orden" class="cenet-bd-orden" data-orden><option value="gravedad"${f.orden === 'gravedad' ? ' selected' : ''}>Gravedad, frescura y alcance</option><option value="recientes"${f.orden === 'recientes' ? ' selected' : ''}>Más recientes</option><option value="interaccion"${f.orden === 'interaccion' ? ' selected' : ''}>Más interacción</option></select>
          <button type="button" class="cenet-sc__btn cenet-sc__btn--ghost" data-limpiar${hayFiltros ? '' : ' disabled'}>Limpiar filtros</button></div></div>
      ${lista.length ? `<div class="cenet-bd__lote"><label><input type="checkbox" data-selall${sel.size && sel.size === lista.length ? ' checked' : ''}> Seleccionar todo lo filtrado</label>
        <span>${esc(txtObj)}</span><button type="button" class="cenet-sc__btn" data-lote="visto">Marcar visto</button><button type="button" class="cenet-sc__btn" data-lote="posponer">Posponer 1 hora</button><button type="button" class="cenet-sc__btn" data-lote="atender">Atender</button></div>` : ''}
      <div class="cenet-bd__lista" role="tabpanel">${cargando ? '<div class="cenet-bd-sk"></div><div class="cenet-bd-sk"></div><div class="cenet-bd-sk"></div>'
        : `${fija ? `<div class="cenet-bd-fija"><strong>Siguiente mejor acción</strong><p>${esc(mejor.texto)}</p>${mejor.alt ? botonAlternativa(mejor.alt) : ''}</div>` : ''}${pag.length ? pag.map(tarjeta).join('') : vacio}`}
        ${lista.length > pag.length ? `<button type="button" class="cenet-sc__btn" data-mas>Mostrar ${Math.min(PAGINA, lista.length - pag.length)} más (${lista.length - pag.length} restantes)</button>` : ''}</div>
      <p class="cenet-sc__nota">Atajos con el centro abierto: J y K para moverte, E para atender, S para posponer.</p>`;
    cont.dataset.objetivo = String(objetivo.length);
    const total = nTab('riesgo');
    live.textContent = `${total} ${total === 1 ? 'riesgo requiere' : 'riesgos requieren'} acción; ${nTab('oportunidad')} oportunidades; ${nTab('informacion')} avisos informativos.`;
  }

  async function aplicar(gs: Grupo[], estado: string): Promise<void> {
    await Promise.all(gs.flatMap((g) => g.miembros.map((m) => deps.cambiar(m, estado))));
    gs.forEach((g) => sel.delete(g.rep.id));
    render();
  }
  const estadoDe = (a: string) => a === 'visto' ? 'vista' : a === 'posponer' ? 'pospuesta' : 'atendida';

  host.addEventListener('click', async (ev) => {
    const t = ev.target as HTMLElement;
    const q = <T extends HTMLElement>(s: string) => t.closest<T>(s);
    const tab = q('[data-tab]'), chip = q('[data-chip]'), exp = q('[data-exp]'), act = q('[data-act]'), lote = q('[data-lote]');
    if (tab) { f.tab = tab.dataset.tab as Categoria; sel.clear(); paginas = 1; render(); return; }
    if (q('[data-irtab]')) { f.tab = q('[data-irtab]')!.dataset.irtab as Categoria; render(); return; }
    if (chip) { const [g, v] = chip.dataset.chip!.split(':'); (f as unknown as Record<string, string>)[g] = (f as unknown as Record<string, string>)[g] === v && g !== 'estado' ? '' : v; guardarF(); sel.clear(); paginas = 1; render(); return; }
    if (q('[data-limpiar]')) { f = { ...DEF, tab: f.tab, orden: f.orden }; guardarF(); sel.clear(); render(); return; }
    if (exp) { const id = exp.dataset.exp!; if (abiertas.has(id)) abiertas.delete(id); else abiertas.add(id); activo = id; render(); return; }
    if (q('[data-mas]')) { paginas++; render(); return; }
    if (q('[data-resumen]')) { deps.verResumen(); return; }
    if (q('[data-cerrar-panel]')) { deps.cerrar(); return; }
    if (q('[data-reactivar]')) { deps.reactivar(); render(); return; }
    const abrir = q('[data-abrir]');
    if (abrir) { const a = todas.find((x) => x.id === abrir.dataset.abrir); if (a) deps.abrir(a); return; }
    if (act) { const g = grupos().find((x) => x.rep.id === act.dataset.id); if (g) await aplicar([g], estadoDe(act.dataset.act!)); return; }
    if (lote) {
      const lista = visibles(), obj = sel.size ? lista.filter((g) => sel.has(g.rep.id)) : lista;
      if (!obj.length) return;
      const est = estadoDe(lote.dataset.lote!);
      if (est === 'atendida' && !sel.size && !(await deps.confirmar(`Se marcarán como atendidas ${obj.length} tarjetas (todo lo filtrado). ¿Continuar?`))) return;
      await aplicar(obj, est);
    }
  });
  host.addEventListener('change', (ev) => {
    const t = ev.target as HTMLInputElement;
    if (t.matches('[data-sel]')) { if (t.checked) sel.add(t.dataset.sel!); else sel.delete(t.dataset.sel!); activo = t.dataset.sel!; render(); return; }
    if (t.matches('[data-selall]')) { sel.clear(); if (t.checked) visibles().forEach((g) => sel.add(g.rep.id)); render(); return; }
    if (t.matches('[data-orden]')) { f.orden = t.value as Filtros['orden']; guardarF(); render(); }
  });

  document.addEventListener('keydown', (e) => {
    if (host.hidden || document.querySelector('.cenet-sc-capa:not([hidden])') || e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = (e.target as HTMLElement).tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    const k = e.key.toLowerCase();
    if (!['j', 'k', 'e', 's'].includes(k)) return;
    const lista = visibles();
    if (!lista.length) return;
    let i = lista.findIndex((g) => g.rep.id === activo);
    if (k === 'j' || k === 'k') {
      i = k === 'j' ? Math.min(lista.length - 1, i + 1) : Math.max(0, i < 0 ? 0 : i - 1);
      activo = lista[i].rep.id;
      render();
      host.querySelector<HTMLElement>(`[data-id="${CSS.escape(activo)}"]`)?.focus();
    } else if (i >= 0) {
      e.preventDefault();
      void aplicar([lista[i]], k === 'e' ? 'atendida' : 'pospuesta').then(() => host.querySelector<HTMLElement>('.cenet-bd-card')?.focus());
    }
  });

  return {
    pintar(xs, c = false) { todas = xs; cargando = c; render(); },
    abrirTab(t) { f.tab = t; render(); },
  };
}
