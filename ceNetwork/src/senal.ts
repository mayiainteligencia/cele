/** Medidor de sentimiento social (franja superior), alertas emergentes y centro de alertas con bandejas. Todo el cálculo vive en el backend; aquí solo se muestra. */
import { botonAlternativa, montarAlternativas } from './alternativas';
import { type Bandejas, estadoEf, mejorAccion, montarBandejas, resumenDia } from './bandejas';
import { postPersona } from './data/socialClient';
import { confirmar } from './dialogo';
import { abrirCapa, type AlertaSc, capa, capaAbierta, cerrarCapa, esc, fechaCorta, guardarLocal, ICONO, leerLocal, NIVEL_TXT, type Nivel, type Panel, type Plan, PLAT } from './senalComun';

type Api = { apiUrl: string; apiToken?: string };
const SONIDO = 'cenet-sc-sonido';
const USUARIO = 'cenet-sc-usuario';
const DIA = 'cenet-sc-dia';
const VENTANAS = 'cenet-sc-ventanas';
const MAX_IGNORADAS = 3;

function spark(serie: Panel['serie']): string {
  const v = serie.filter((s) => s.indice !== null) as { indice: number }[];
  if (v.length < 2) return '<span class="cenet-sc__nota">Tendencia: se necesitan al menos 2 búsquedas guardadas del mismo tema</span>';
  const w = 120, h = 30;
  const pts = v.map((s, i) => `${(i / (v.length - 1)) * (w - 6) + 3},${h - 3 - (s.indice / 100) * (h - 6)}`).join(' ');
  const [lx, ly] = pts.split(' ').pop()!.split(',');
  return `<svg class="cenet-sc__spark" viewBox="0 0 ${w} ${h}" role="img" aria-label="Índice en las últimas ${v.length} búsquedas: ${v.map((s) => s.indice).join(', ')}"><line x1="0" x2="${w}" y1="${h / 2}" y2="${h / 2}" class="cenet-sc__spark-50"/><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="${lx}" cy="${ly}" r="2.6" fill="currentColor"/></svg>`;
}

const FLECHA: Record<string, string> = {
  sube: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 1 11 10H1z" fill="currentColor"/></svg>',
  baja: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 11 1 2h10z" fill="currentColor"/></svg>',
  estable: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1 4h10v1.6H1zM1 7h10v1.6H1z" fill="currentColor"/></svg>',
};

export interface SenalCtl { cargar(hid: string | null): Promise<void> }

export function montarSenal(root: HTMLElement, api: Api): SenalCtl {
  const params = new URLSearchParams(location.search);
  const demoCritica = params.get('demo_alerta') === 'critica';
  const demoBandejas = params.get('demo_bandejas') === '1';
  const enDemo = demoCritica || demoBandejas;
  let panel: Panel | null = null;
  let alertas: AlertaSc[] = [];       // de la búsqueda abierta (o la demo): alimentan la ventana, la banda y la cola
  let centro: AlertaSc[] = [];        // de todas las búsquedas guardadas, todos los estados: alimentan las bandejas
  let hidActual: string | null = null;
  const cola: string[] = [];
  const vistasSesion = new Set<string>();
  let sonido = !!leerLocal<number | boolean>(SONIDO, 0);
  let ignoradas = 0;
  let apagadas = (() => { try { return sessionStorage.getItem('cenet-sc-apagadas') === '1'; } catch { return false; } })();

  root.innerHTML = `
    <section class="cenet-sc" aria-label="Sentimiento social y alertas">
      <div class="cenet-sc__medidor" id="cenet-sc-medidor"></div>
      <div class="cenet-sc__serie" id="cenet-sc-serie"></div>
      <div class="cenet-sc__acciones">
        <span id="cenet-sc-alt"></span>
        <button type="button" class="cenet-sc__btn" id="cenet-sc-como" disabled>¿Cómo se calcula?</button>
        <span class="cenet-sc__nivel-alerta" id="cenet-sc-nivel-alerta"></span>
        <button type="button" class="cenet-sc__btn" id="cenet-sc-centro" aria-expanded="false" aria-controls="cenet-sc-panel">Centro de alertas <span class="cenet-sc__cuenta" id="cenet-sc-cuenta" aria-live="polite" aria-atomic="true">0</span></button>
        <button type="button" class="cenet-sc__btn cenet-sc__btn--ghost" id="cenet-sc-sonido" aria-pressed="false"></button>
      </div>
    </section>
    <div class="cenet-sc-banda" id="cenet-sc-banda" role="status" aria-live="polite" hidden></div>
    <div class="cenet-sc-panel" id="cenet-sc-panel" hidden></div>
    <div class="cenet-sr-only" id="cenet-sc-live" aria-live="assertive"></div>`;
  const $ = <T extends HTMLElement>(id: string) => root.querySelector<T>(`#${id}`)!;
  const medidor = $('cenet-sc-medidor'), serieEl = $('cenet-sc-serie'), banda = $('cenet-sc-banda'), panelEl = $('cenet-sc-panel');
  const btnComo = $<HTMLButtonElement>('cenet-sc-como'), btnCentro = $<HTMLButtonElement>('cenet-sc-centro'), btnSonido = $<HTMLButtonElement>('cenet-sc-sonido');
  const anunciar = (t: string) => { $('cenet-sc-live').textContent = ''; setTimeout(() => { $('cenet-sc-live').textContent = t; }, 50); };
  montarAlternativas(api, () => hidActual);
  // Crear tarea (Centro de decisión de Cerebro Electoral) desde una alerta: un clic; si ya existe una tarea para esa alerta, no se duplica
  document.addEventListener('click', async (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLButtonElement>('[data-tarea-alerta]');
    if (!b) return;
    const [hid, aid] = (b.dataset.tareaAlerta || '').split('|');
    b.disabled = true;
    try {
      const por = (leerLocal<string>(USUARIO, '') || '').trim() || 'Operador';
      const t = await postPersona<{ existente?: boolean; estado: string }>(api, '/decision/tareas', { origen: { tipo: 'alerta', hid, aid }, por });
      b.textContent = t.existente ? `Ya existe (${t.estado})` : 'Tarea creada';
    } catch (e) { b.disabled = false; b.textContent = 'No se pudo crear la tarea'; b.title = e instanceof Error ? e.message : ''; }
  });

  const pintarSonido = () => { btnSonido.textContent = sonido ? 'Sonido: activado' : 'Sonido: apagado'; btnSonido.setAttribute('aria-pressed', String(sonido)); };
  btnSonido.addEventListener('click', () => { sonido = !sonido; guardarLocal(SONIDO, sonido ? 1 : 0); pintarSonido(); if (sonido) avisoSonoro(); });
  pintarSonido();
  function avisoSonoro(): void {
    if (!sonido) return;
    try {
      const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = 440; g.gain.value = 0.08; o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.25);
    } catch { /* sin audio disponible */ }
    navigator.vibrate?.([200, 100, 200]);
  }

  /* ───── franja ───── */
  const sentimientoPanel = (p: Panel): 'pos' | 'neg' | 'neu' => p.nivel === 'favorable' ? 'pos' : p.nivel === 'dividido' ? 'neu' : 'neg';
  function pintarMedidor(): void {
    const alt = $('cenet-sc-alt');
    if (!panel) {
      medidor.innerHTML = '<div class="cenet-sc__num cenet-sc__num--vacio" aria-hidden="true">--</div><div class="cenet-sc__txt"><span class="cenet-sc__titulo">Sentimiento social</span><span class="cenet-sc__nota">Abre una búsqueda guardada para ver el índice</span></div>';
      serieEl.innerHTML = ''; alt.innerHTML = ''; btnComo.disabled = true; medidor.dataset.color = 'gris'; return;
    }
    const p = panel, t = p.tendencia;
    medidor.dataset.color = p.indice === null ? 'gris' : p.color;
    medidor.classList.toggle('cenet-sc__medidor--prelim', p.preliminar);
    const tend = t.direccion === 'sin_dato' ? '<span class="cenet-sc__nota">Sin periodo anterior para comparar</span>'
      : `<span class="cenet-sc__tend cenet-sc__tend--${t.direccion}">${FLECHA[t.direccion]}${t.direccion === 'estable' ? 'Estable' : t.direccion === 'sube' ? 'Sube' : 'Baja'} ${t.delta! > 0 ? '+' : ''}${t.delta} vs periodo anterior (${t.previo})</span>`;
    medidor.innerHTML = `<div class="cenet-sc__num" role="img" aria-label="${p.indice === null ? 'Sin índice' : `Índice ${p.indice} de 100, ${p.etiqueta}`}">${p.indice ?? '--'}<small>/100</small></div>
      <div class="cenet-sc__txt"><span class="cenet-sc__titulo">Sentimiento social${p.demo ? ' · demostración' : ''}</span>
      <span class="cenet-sc__nivel">${esc(p.etiqueta)}${p.preliminar ? ' <em class="cenet-sc__prelim">Preliminar</em>' : ''}</span>${p.indice === null ? '<span class="cenet-sc__nota">Sin terceros no afines en el periodo</span>' : tend}</div>`;
    serieEl.innerHTML = spark(p.serie);
    alt.innerHTML = p.indice === null ? '' : botonAlternativa({ tipo: 'medidor', sentimiento: sentimientoPanel(p), titulo: `Índice de sentimiento ${p.indice} (${p.etiqueta})`, hid: p.demo ? 'demo' : undefined,
      datos: { indice: p.indice, nivel: p.nivel, tendencia: p.tendencia, base: p.base, preliminar: p.preliminar } });
    btnComo.disabled = false;
  }

  function pintarCuenta(): void {
    const nuevas = centro.filter((a) => estadoEf(a) === 'nuevas');
    $('cenet-sc-cuenta').textContent = String(nuevas.length);
    const max = (['critica', 'atencion'] as Nivel[]).find((k) => nuevas.some((a) => a.categoria === 'riesgo' && a.nivel === k));
    const el = $('cenet-sc-nivel-alerta');
    el.innerHTML = max ? `${ICONO[max]}Alerta ${NIVEL_TXT[max].toLowerCase()}` : 'Sin riesgos activos';
    el.dataset.nivel = max || 'ninguna';
  }

  /* ───── "¿Cómo se calcula?" ───── */
  const lista = (xs: Panel['positivos_top']) => xs.length ? `<ol class="cenet-sc-lista">${xs.map((x) => `<li><span>${esc(x.texto)}</span><small>${esc(PLAT[x.plataforma] || x.plataforma)} · peso ${x.peso} (${x.pct}% del total)${x.url ? ` · <a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">enlace</a>` : ''}</small></li>`).join('')}</ol>` : '<p class="cenet-sc__nota">Sin publicaciones en este sentido.</p>';
  btnComo.addEventListener('click', () => {
    if (!panel) return;
    const p = panel;
    const c = abrirCapa(`<div class="cenet-sc-modal cenet-sc-modal--info" role="dialog" aria-modal="true" aria-labelledby="sc-como-t">
      <h2 id="sc-como-t" data-foco tabindex="-1">Cómo se calcula el índice</h2>
      <p>${esc(p.formula)}</p>
      <p class="cenet-sc-formula">índice = 50 + 50 x (positivos - negativos) / total</p>
      <dl class="cenet-sc-datos"><div><dt>Base</dt><dd>${p.base.posts} posts + ${p.base.comentarios} comentarios de terceros no afines (ciudadanos y medios). Los afines, oficiales y la propia persona no entran.</dd></div>
        <div><dt>Plataformas</dt><dd>${esc(p.plataformas.map((x) => PLAT[x] || x).join(', ') || 'ninguna')}</dd></div><div><dt>Periodo</dt><dd>${esc(p.periodo)}</dd></div>
        <div><dt>Confianza</dt><dd>${esc(p.confianza.nivel)} (mínimo ${p.confianza.minimo}).${p.preliminar ? ' Con menos de ese mínimo el índice es preliminar.' : ''}</dd></div></dl>
      <h3>Los 3 posts que más pesan, positivos</h3>${lista(p.positivos_top)}<h3>Los 3 posts que más pesan, negativos</h3>${lista(p.negativos_top)}
      <div class="cenet-sc-acc"><button type="button" class="cenet-sc__btn cenet-sc__btn--prim" data-cerrar>Cerrar</button></div></div>`, () => cerrarCapa());
    c.querySelector('[data-cerrar]')?.addEventListener('click', () => cerrarCapa());
  });

  /* ───── estado de las alertas ───── */
  async function cambiar(a: AlertaSc, estado: string, plan?: Plan | null): Promise<void> {
    const por = (leerLocal<string>(USUARIO, '') || '').trim() || 'Operador';
    const antes = { estado: a.estado, plan: a.plan };
    const aplicar = (x: AlertaSc) => { x.estado = estado; if (plan) x.plan = plan; if (estado === 'pospuesta') x.pospuesta_hasta = new Date(Date.now() + 3600000).toISOString(); };
    [...centro, ...alertas].filter((x) => x.id === a.id).forEach(aplicar);
    aplicar(a);
    if (estado === 'atendida' || estado === 'pospuesta') { const i = cola.indexOf(a.id); if (i >= 0) cola.splice(i, 1); }
    pintarCuenta(); bd.pintar(centro); pintarBanda();
    if (a.demo) return;   // la demostración no se guarda
    try { await postPersona(api, `/alertas-sc/${encodeURIComponent(a.scope)}/${encodeURIComponent(a.id)}`, { estado, por, plan: plan ?? undefined }, 'PUT'); }
    catch { a.estado = antes.estado; a.plan = antes.plan; pintarCuenta(); bd.pintar(centro); }
  }

  /* ───── antirruido: una ventana por hora por ficha, salvo que la gravedad suba ───── */
  const claveFicha = (a: AlertaSc) => a.tema || a.scope;
  function puedeVentana(a: AlertaSc): boolean {
    if (apagadas) return false;
    if (a.demo) return true;
    const prev = leerLocal<Record<string, { t: number; m: number }>>(VENTANAS, {})[claveFicha(a)];
    return !prev || Date.now() - prev.t > 3600000 || a.cifras.menciones >= prev.m * 1.5;   // la gravedad "sube" si las menciones crecen 50 % o más
  }
  function marcarVentana(a: AlertaSc): void {
    const m = leerLocal<Record<string, { t: number; m: number }>>(VENTANAS, {});
    m[claveFicha(a)] = { t: Date.now(), m: a.cifras.menciones };
    guardarLocal(VENTANAS, m);
  }
  function contarIgnorada(): void {
    ignoradas++;
    if (ignoradas >= MAX_IGNORADAS && !apagadas) {
      apagadas = true;
      try { sessionStorage.setItem('cenet-sc-apagadas', '1'); } catch { /* sin sessionStorage */ }
      anunciar('Pospusiste varias ventanas seguidas: las alertas críticas se mostrarán solo en la banda superior.');
      pintarBanda(); bd.pintar(centro);
    }
  }
  function reactivar(): void {
    apagadas = false; ignoradas = 0;
    try { sessionStorage.removeItem('cenet-sc-apagadas'); } catch { /* sin sessionStorage */ }
    pintarBanda();
  }

  /* ───── ventana emergente (crítica) y detalle de cualquier alerta ───── */
  const pintarMas = () => { const el = capa().querySelector<HTMLElement>('#sc-mas'); if (el) el.textContent = cola.length ? `${cola.length} ${cola.length === 1 ? 'alerta más' : 'alertas más'}` : ''; };
  function abrirAlerta(a: AlertaSc): void {
    if (a.estado === 'nueva') void cambiar(a, 'vista');
    if (a.nivel === 'critica') marcarVentana(a);
    const c = a.cifras;
    const indice = c.indice_antes !== null && c.indice_ahora !== null ? `${c.indice_antes} a ${c.indice_ahora}` : c.indice_ahora !== null ? String(c.indice_ahora) : 'sin dato';
    const ev = a.evidencia.length ? `<ol class="cenet-sc-lista">${a.evidencia.map((e) => `<li><span>${esc(e.texto)}</span><small>${esc(PLAT[e.plataforma] || e.plataforma)}${e.fuente ? ` · ${esc(e.fuente)}` : ''} · ${e.interacciones} interacciones${e.url ? ` · <a href="${esc(e.url)}" target="_blank" rel="noopener noreferrer">ver publicación</a>` : ''}</small></li>`).join('')}</ol>` : '';
    const rotulo = a.categoria === 'oportunidad' ? 'Oportunidad' : `Alerta ${NIVEL_TXT[a.nivel].toLowerCase()}`;
    const clave = a.categoria === 'oportunidad' ? 'oportunidad' : a.nivel;
    const c2 = abrirCapa(`<div class="cenet-sc-modal cenet-sc-modal--${a.nivel}" role="alertdialog" aria-modal="true" aria-labelledby="sc-t" aria-describedby="sc-d">
      <p class="cenet-sc-eyebrow"><span class="cenet-nv cenet-nv--${clave}">${ICONO[clave]}${esc(rotulo)}</span> ${esc(a.clasificacion.etiqueta)}${a.demo ? ' · demostración con datos de fixture' : ''}<span class="cenet-sc-mas" id="sc-mas" aria-live="polite"></span></p>
      <h2 id="sc-t" data-foco tabindex="-1">${esc(a.titulo)}</h2>
      <p id="sc-d" class="cenet-sc-que">${esc(a.que_paso)}${a.desde ? ` Desde el ${esc(fechaCorta(a.desde))} h.` : ''}</p>
      <div class="cenet-sc-cifras" aria-label="Cifras clave"><div><strong>${c.menciones}</strong><span>menciones</span></div><div><strong>${c.cuentas}</strong><span>cuentas</span></div><div><strong>${esc(indice)}</strong><span>índice antes y ahora</span></div></div>
      ${ev ? `<h3>Evidencia</h3>${ev}` : ''}
      <div class="cenet-sc-detalle" id="sc-detalle" hidden><h3>Detalle</h3><p>${esc(a.clasificacion.lectura)}</p><p class="cenet-sc__nota">Regla: ${esc(a.detalle.regla)} · umbral: ${esc(a.detalle.umbral)}${a.detalle.z !== undefined ? ` · z = ${a.detalle.z}` : ''}. Describe un patrón de publicación; no acusa a nadie ni afirma que algo sea falso.</p></div>
      <div class="cenet-sc-acc">${a.nivel === 'critica' ? '<button type="button" class="cenet-sc__btn cenet-sc__btn--prim" data-plan>Ver respuesta sugerida</button>' : '<button type="button" class="cenet-sc__btn cenet-sc__btn--prim" data-atendida>Marcar como atendida</button>'}
        <button type="button" class="cenet-sc__btn" data-detalle aria-expanded="false" aria-controls="sc-detalle">Ver detalle</button><button type="button" class="cenet-sc__btn" data-posponer>Posponer 1 hora</button>${a.demo ? '' : `<button type="button" class="cenet-sc__btn" data-tarea-alerta="${esc(a.scope)}|${esc(a.id)}">Crear tarea</button>`}</div></div>`,
    () => void posponer(a));
    pintarMas();
    avisoSonoro(); anunciar(`${rotulo}: ${a.titulo}`);
    c2.querySelector('[data-detalle]')?.addEventListener('click', (ev) => {
      const d = c2.querySelector<HTMLElement>('#sc-detalle')!; d.hidden = !d.hidden; (ev.currentTarget as HTMLElement).setAttribute('aria-expanded', String(!d.hidden));
    });
    c2.querySelector('[data-posponer]')?.addEventListener('click', () => void posponer(a));
    c2.querySelector('[data-plan]')?.addEventListener('click', () => { ignoradas = 0; void verPlan(a); });
    c2.querySelector('[data-atendida]')?.addEventListener('click', async () => { ignoradas = 0; await cambiar(a, 'atendida'); siguiente(); });
  }

  async function posponer(a: AlertaSc): Promise<void> {
    contarIgnorada();
    await cambiar(a, 'pospuesta'); siguiente();
  }

  function siguiente(): void {
    cerrarCapa();
    const id = cola.shift();
    const a = id ? alertas.find((x) => x.id === id) : undefined;
    if (a) setTimeout(() => abrirAlerta(a), 150);   // máximo una ventana a la vez; el resto espera en cola
  }

  /* ───── plan de respuesta ───── */
  function textoPlan(a: AlertaSc, p: Plan): string {
    return [a.titulo, p.etiqueta, '', ...p.resumen, '', `Mensaje central: ${p.mensaje_central}`, '', ...p.piezas.flatMap((x, i) => [`Pieza ${i + 1}: ${x.formato} · ${x.canal} · ${x.horario}`, x.borrador, '']),
      ...(['2h', '24h', '72h'] as const).flatMap((k) => [`Próximas ${k}:`, ...p.acciones[k].map((x) => `- ${x}`)]), '', 'No hacer:', ...p.no_hacer.map((x) => `- ${x}`), '', p.nota_normativa].join('\n');
  }
  async function verPlan(a: AlertaSc): Promise<void> {
    abrirCapa(`<div class="cenet-sc-modal" role="dialog" aria-modal="true" aria-labelledby="sc-p" aria-busy="true"><h2 id="sc-p" data-foco tabindex="-1">Preparando plan de respuesta</h2><p class="cenet-sc-que">Una sola petición con los datos de la alerta, la ficha y los patrones del radar.</p></div>`, () => void posponer(a));
    let p: Plan;
    try { p = a.plan ?? await postPersona<Plan>(api, `/alertas-sc/${encodeURIComponent(a.scope)}/${encodeURIComponent(a.id)}/plan`); }
    catch (e) {
      const c0 = abrirCapa(`<div class="cenet-sc-modal" role="alertdialog" aria-modal="true" aria-labelledby="sc-p"><h2 id="sc-p" data-foco tabindex="-1">No se pudo preparar el plan</h2><p class="cenet-sc-que">${esc(e instanceof Error ? e.message : 'Error desconocido')}</p><div class="cenet-sc-acc"><button type="button" class="cenet-sc__btn" data-volver>Volver a la alerta</button></div></div>`, () => void posponer(a));
      c0.querySelector('[data-volver]')?.addEventListener('click', () => abrirAlerta(a)); return;
    }
    a.plan = p.plantilla ? a.plan : p;
    const li = (xs: string[]) => `<ul>${xs.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
    const c = abrirCapa(`<div class="cenet-sc-modal cenet-sc-modal--plan" role="dialog" aria-modal="true" aria-labelledby="sc-p">
      <p class="cenet-sc-eyebrow">Plan de respuesta · ${esc(p.etiqueta)}</p><h2 id="sc-p" data-foco tabindex="-1">${esc(a.titulo)}</h2>
      ${p.aviso ? `<p class="cenet-sc-aviso">${esc(p.aviso)}</p>` : ''}
      <ol class="cenet-sc-resumen">${p.resumen.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
      <h3>Mensaje central</h3><p class="cenet-sc-que">${esc(p.mensaje_central)}</p>
      <h3>Piezas propuestas</h3>${p.piezas.map((x) => `<article class="cenet-sc-pieza"><strong>${esc(x.formato)} · ${esc(x.canal)}</strong><small>${esc(x.horario)}</small><p>${esc(x.borrador)}</p><em>${esc(p.etiqueta)}</em></article>`).join('')}
      <details open><summary>Qué hacer</summary><h4>Próximas 2 horas</h4>${li(p.acciones['2h'])}<h4>24 horas</h4>${li(p.acciones['24h'])}<h4>72 horas</h4>${li(p.acciones['72h'])}<h4>Qué no hacer</h4>${li(p.no_hacer)}</details>
      <details><summary>Apoyos del radar (${p.apoyos.length})</summary>${p.apoyos.length ? p.apoyos.map((x) => `<p><strong>${esc(x.nombre)}</strong> · ${esc(x.plataformas.map((y) => PLAT[y] || y).join(', '))} · ${x.seguidores ?? 's/d'} seguidores · interacción ${x.interaccion_promedio ?? 's/d'}<br><small>${esc(x.motivo)}. ${esc(x.etiqueta)}.</small></p>`).join('') : '<p class="cenet-sc__nota">Sin referentes medidos con tono favorable o neutral y audiencia local. Genera o mide el radar.</p>'}<p class="cenet-sc-aviso">${esc(p.nota_normativa)}</p></details>
      <label class="cenet-sc-usuario">Atendida por <input type="text" id="sc-usuario" value="${esc(leerLocal<string>(USUARIO, ''))}" maxlength="60" placeholder="Nombre"></label>
      <div class="cenet-sc-acc"><button type="button" class="cenet-sc__btn" data-copiar>Copiar texto</button><button type="button" class="cenet-sc__btn" data-guardar>Guardar en el historial</button>
        <button type="button" class="cenet-sc__btn cenet-sc__btn--prim" data-atendida>Marcar como atendida</button><button type="button" class="cenet-sc__btn" data-volver>Volver a la alerta</button></div><p class="cenet-sc__nota" id="sc-msg" role="status"></p></div>`, () => void posponer(a));
    const msg = (t: string) => { (c.querySelector('#sc-msg') as HTMLElement).textContent = t; };
    const usuario = () => guardarLocal(USUARIO, c.querySelector<HTMLInputElement>('#sc-usuario')!.value.trim());
    c.querySelector('[data-copiar]')?.addEventListener('click', async () => { try { await navigator.clipboard.writeText(textoPlan(a, p)); msg('Texto copiado.'); } catch { msg('No se pudo copiar; selecciona el texto manualmente.'); } });
    c.querySelector('[data-guardar]')?.addEventListener('click', async () => { await cambiar(a, a.estado, p); msg(a.demo ? 'La demostración no se guarda.' : 'Plan guardado en el historial.'); });
    c.querySelector('[data-atendida]')?.addEventListener('click', async () => { usuario(); await cambiar(a, 'atendida', p); siguiente(); });
    c.querySelector('[data-volver]')?.addEventListener('click', () => abrirAlerta(a));
  }

  /* ───── banda superior: atención y críticas que no pueden salir como ventana ───── */
  function pintarBanda(): void {
    const a = alertas.find((x) => estadoEf(x) === 'nuevas' && !vistasSesion.has(x.id) && ((x.nivel === 'atencion' && x.categoria === 'riesgo') || (x.nivel === 'critica' && (apagadas || !puedeVentana(x)) && !cola.includes(x.id))));
    if (!a) { banda.hidden = true; return; }
    banda.hidden = false;
    const critica = a.nivel === 'critica';
    banda.dataset.nivel = a.nivel;
    banda.innerHTML = `<span class="cenet-sc-banda__txt"><span class="cenet-nv cenet-nv--${a.nivel}">${ICONO[a.nivel]}${critica ? 'Crítica' : 'Atención'}</span> ${esc(a.titulo)}. ${esc(a.que_paso)}${critica && apagadas ? ' <em>Ventanas desactivadas por posponer varias seguidas.</em>' : ''}</span><button type="button" class="cenet-sc__btn" data-ver>Ver</button><button type="button" class="cenet-sc__btn" data-ocultar>Ocultar</button>`;
    anunciar(`${critica ? 'Crítica' : 'Atención'}: ${a.titulo}`);
    banda.querySelector('[data-ver]')?.addEventListener('click', () => abrirAlerta(a));
    banda.querySelector('[data-ocultar]')?.addEventListener('click', () => { vistasSesion.add(a.id); pintarBanda(); });
  }

  /* ───── centro de alertas (bandejas) ───── */
  const bd: Bandejas = montarBandejas(panelEl, {
    abrir: abrirAlerta, cambiar: (a, e) => cambiar(a, e), panel: () => panel, confirmar: (m) => confirmar({ titulo: 'Atender en lote', mensaje: m, aceptar: 'Atender' }),
    verResumen: () => mostrarResumen(), cerrar: () => cerrarCentro(), ventanasApagadas: () => apagadas, reactivar,
  });
  function cerrarCentro(): void { panelEl.hidden = true; btnCentro.setAttribute('aria-expanded', 'false'); btnCentro.focus(); }
  btnCentro.addEventListener('click', () => {
    const abrir = panelEl.hidden;
    panelEl.hidden = !abrir; btnCentro.setAttribute('aria-expanded', String(abrir));
    if (abrir) { bd.abrirTab('riesgo'); void refrescarCentro(); }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panelEl.hidden && !capaAbierta()) cerrarCentro(); });

  async function refrescarCentro(): Promise<void> {
    if (!demoBandejas && demoCritica) { pintarCuenta(); bd.pintar(centro); return; }
    bd.pintar(centro, true);
    try { centro = await postPersona<AlertaSc[]>(api, demoBandejas ? '/alertas-sc?demo_bandejas=true' : '/alertas-sc?todas=true', undefined, 'GET'); } catch { centro = []; }
    pintarCuenta(); bd.pintar(centro);
  }

  /* ───── resumen del día: lo que no es crítico se reúne aquí ───── */
  function mostrarResumen(alCerrar?: () => void): void {
    const lineas = resumenDia(centro, panel);
    const mejor = mejorAccion(centro, panel);
    const cerrar = () => { cerrarCapa(); alCerrar?.(); };
    const c = abrirCapa(`<div class="cenet-sc-modal cenet-sc-modal--info" role="dialog" aria-modal="true" aria-labelledby="sc-dia-t">
      <p class="cenet-sc-eyebrow">Resumen del día</p><h2 id="sc-dia-t" data-foco tabindex="-1">Lo que hay hoy</h2>
      <ul class="cenet-sc-resumen">${lineas.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
      <div class="cenet-sc-acc"><button type="button" class="cenet-sc__btn cenet-sc__btn--prim" data-centro>Abrir centro de alertas</button>${mejor.alt ? botonAlternativa(mejor.alt) : ''}<button type="button" class="cenet-sc__btn" data-cerrar>Cerrar</button></div></div>`, cerrar);
    guardarLocal(DIA, new Date().toDateString());
    c.querySelector('[data-cerrar]')?.addEventListener('click', cerrar);
    c.querySelector('[data-centro]')?.addEventListener('click', () => { cerrarCapa(); panelEl.hidden = false; btnCentro.setAttribute('aria-expanded', 'true'); bd.abrirTab('riesgo'); alCerrar?.(); });
  }
  const resumenPendiente = () => demoBandejas || (!demoCritica && leerLocal<string>(DIA, '') !== new Date().toDateString());

  /* ───── demostración con fixture ───── */
  const panelDemo = (indice: number, nivel: string, etiqueta: string, color: string, previo: number, serie: number[], plats: string[]): Panel => ({
    indice, nivel, etiqueta, color, preliminar: false, formula: 'Datos de demostración (fixture).', periodo: 'demostración', plataformas: plats,
    confianza: { nivel: 'alta', base: 38, minimo: 5, etiqueta: '' }, base: { posts: 38, comentarios: 0 }, positivos_top: [], negativos_top: [],
    tendencia: { direccion: indice < previo ? 'baja' : 'sube', delta: indice - previo, previo }, serie: serie.map((v, i) => ({ id: String(i), fecha: String(i), indice: v })), demo: true,
  });
  async function demo(): Promise<void> {
    const d = (await postPersona<AlertaSc[]>(api, '/alertas-sc?demo=true', undefined, 'GET'))[0];
    d.estado = 'nueva';
    alertas = [d]; cola.length = 0;
    if (!demoBandejas) centro = [d];
    panel = panelDemo(d.cifras.indice_ahora ?? 37, 'adverso', 'Adverso', 'rojo', d.cifras.indice_antes ?? 58, [62, 60, d.cifras.indice_antes ?? 58, 55, d.cifras.indice_ahora ?? 37], ['facebook', 'x']);
    pintarMedidor(); pintarCuenta(); bd.pintar(centro); abrirAlerta(d);
  }

  /* ───── carga de una búsqueda ───── */
  async function cargar(hid: string | null): Promise<void> {
    if (enDemo) return;   // en demostración no se pisa el medidor con una búsqueda real
    hidActual = hid;
    panel = null; alertas = []; cola.length = 0;
    if (hid) {
      try {
        const r = await postPersona<{ senal: Panel; alertas: AlertaSc[]; tema: string }>(api, `/senal/${encodeURIComponent(hid)}`, undefined, 'GET');
        panel = r.senal; alertas = r.alertas.map((a) => ({ ...a, tema: r.tema }));
      } catch { /* búsqueda sin guardar: el medidor queda vacío */ }
    }
    pintarMedidor(); await refrescarCentro();
    const criticas = alertas.filter((a) => a.nivel === 'critica' && estadoEf(a) === 'nuevas');
    const ventana = criticas.filter(puedeVentana);
    cola.push(...ventana.slice(1).map((a) => a.id));
    pintarBanda();
    if (ventana.length && !capaAbierta()) abrirAlerta(ventana[0]);
    else if (ventana.length) pintarMas();
  }

  pintarMedidor(); pintarCuenta();
  void (async () => {
    if (enDemo) {
      if (demoBandejas) {
        await refrescarCentro();
        if (!demoCritica) { panel = panelDemo(52, 'dividido', 'Dividido', 'ambar', 58, [60, 58, 55, 58, 52], ['facebook', 'x', 'tiktok', 'instagram']); pintarMedidor(); bd.pintar(centro); }
      }
      if (demoCritica) await demo();
      if (demoBandejas) { panelEl.hidden = false; btnCentro.setAttribute('aria-expanded', 'true'); if (!demoCritica && params.get('demo_resumen') !== '0') mostrarResumen(); }
      return;
    }
    await refrescarCentro();
    if (resumenPendiente()) mostrarResumen();
  })();
  return { cargar };
}
