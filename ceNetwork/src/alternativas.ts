/** Botón «Proponer alternativa»: abre una ventana con 2 o 3 alternativas para el contexto (negativo, positivo o neutro). Los botones viven en otras vistas
 *  como `<button data-alternativa="{json}">`; un único listener delegado los atiende. */
import { postPersona } from './data/socialClient';
import { abrirCapa, type Apoyo, cerrarCapa, type ContextoAlt, esc, PLAT } from './senalComun';

type Api = { apiUrl: string; apiToken?: string };
interface Alt { titulo: string; mensaje_central: string; formato: string; canal: string; horario: string; borrador: string; riesgos: string[]; no_hacer: string[] }
interface Propuesta {
  clave: string; plantilla: boolean; aviso: string | null; etiqueta: string; nota_normativa: string; honestidad: string | null; apoyos: Apoyo[]; alternativas: Alt[];
  modelo?: string; atendida: boolean; guardada: boolean;
}
const TITULO: Record<string, string> = { neg: 'Sentimiento negativo: responder, corregir o redirigir', pos: 'Sentimiento positivo: amplificar y sostener', neu: 'Sentimiento neutro: moverlo hacia lo favorable' };

/** Contexto para los botones de otras vistas. */
export const botonAlternativa = (ctx: ContextoAlt, texto = 'Proponer alternativa'): string =>
  `<button type="button" class="cenet-sc__btn cenet-alt-btn" data-alternativa="${esc(JSON.stringify(ctx))}">${esc(texto)}</button>`;

export function montarAlternativas(api: Api, hidActual: () => string | null): void {
  document.addEventListener('click', (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-alternativa]');
    if (!b) return;
    ev.preventDefault();
    try { void abrir(api, JSON.parse(b.dataset.alternativa || '{}') as ContextoAlt, hidActual()); } catch { /* contexto inválido */ }
  });
}

export async function abrir(api: Api, ctx: ContextoAlt, hidActual: string | null, volver?: () => void): Promise<void> {
  const hid = ctx.hid ?? hidActual;
  const cerrar = () => { cerrarCapa(); volver?.(); };
  abrirCapa(`<div class="cenet-sc-modal cenet-sc-modal--plan" role="dialog" aria-modal="true" aria-labelledby="alt-t" aria-busy="true"><h2 id="alt-t" data-foco tabindex="-1">Preparando alternativas</h2>
    <div class="cenet-bd-sk" aria-hidden="true"></div><div class="cenet-bd-sk" aria-hidden="true"></div></div>`, cerrar);
  let p: Propuesta;
  try {
    p = await postPersona<Propuesta>(api, '/alternativas', { hid, contexto: { tipo: ctx.tipo, sentimiento: ctx.sentimiento, titulo: ctx.titulo, datos: ctx.datos } });
  } catch (e) {
    abrirCapa(`<div class="cenet-sc-modal" role="alertdialog" aria-modal="true" aria-labelledby="alt-t"><h2 id="alt-t" data-foco tabindex="-1">No se pudieron preparar las alternativas</h2><p class="cenet-sc-que">${esc(e instanceof Error ? e.message : 'Error desconocido')}</p><div class="cenet-sc-acc"><button type="button" class="cenet-sc__btn" data-cerrar>Cerrar</button></div></div>`, cerrar);
    document.querySelector('.cenet-sc-capa [data-cerrar]')?.addEventListener('click', cerrar);
    return;
  }
  pintar(api, ctx, hid, p, cerrar, false);
}

function textoAlt(p: Propuesta, a: Alt): string {
  return [a.titulo, p.etiqueta, `Mensaje central: ${a.mensaje_central}`, `Formato: ${a.formato} · Canal: ${a.canal} · Horario: ${a.horario}`, '', a.borrador, '',
    'Riesgos:', ...a.riesgos.map((x) => `- ${x}`), 'No hacer:', ...a.no_hacer.map((x) => `- ${x}`), '', p.nota_normativa].join('\n');
}

function pintar(api: Api, ctx: ContextoAlt, hid: string | null, p: Propuesta, cerrar: () => void, comparar: boolean): void {
  const li = (xs: string[]) => `<ul>${xs.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
  const tarjetas = p.alternativas.map((a, i) => `<article class="cenet-sc-pieza" data-i="${i}"><h3>Alternativa ${i + 1}: ${esc(a.titulo)}</h3><p class="cenet-sc-que">${esc(a.mensaje_central)}</p>
      <small>${esc(a.formato)} · ${esc(a.canal)} · ${esc(a.horario)}</small><p>${esc(a.borrador)}</p><em>${esc(p.etiqueta)}</em>
      <details><summary>Riesgos y qué no hacer</summary><h4>Riesgos</h4>${li(a.riesgos)}<h4>No hacer</h4>${li(a.no_hacer)}</details>
      <div class="cenet-sc-acc"><button type="button" class="cenet-sc__btn" data-copiar="${i}">Copiar</button></div></article>`).join('');
  const tabla = `<div class="cenet-alt-tabla-wrap"><table class="cenet-alt-tabla"><thead><tr><th></th>${p.alternativas.map((a, i) => `<th scope="col">Alternativa ${i + 1}: ${esc(a.titulo)}</th>`).join('')}</tr></thead><tbody>
      ${(['Mensaje central', 'Formato', 'Canal', 'Horario', 'Riesgos'] as const).map((f) => `<tr><th scope="row">${f}</th>${p.alternativas.map((a) => `<td>${esc(f === 'Mensaje central' ? a.mensaje_central : f === 'Formato' ? a.formato : f === 'Canal' ? a.canal : f === 'Horario' ? a.horario : a.riesgos.join(' · '))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const c = abrirCapa(`<div class="cenet-sc-modal cenet-sc-modal--plan" role="dialog" aria-modal="true" aria-labelledby="alt-t">
    <p class="cenet-sc-eyebrow">Alternativas · ${esc(p.etiqueta)}</p><h2 id="alt-t" data-foco tabindex="-1">${esc(ctx.titulo)}</h2><p class="cenet-sc__nota">${esc(TITULO[ctx.sentimiento] || TITULO.neu)}</p>
    ${p.honestidad ? `<p class="cenet-sc-aviso"><strong>Antes de amplificar:</strong> ${esc(p.honestidad)}</p>` : ''}
    ${p.aviso ? `<p class="cenet-sc-aviso">${esc(p.aviso)}</p>` : ''}
    ${comparar ? tabla : tarjetas}
    ${p.apoyos.length ? `<details><summary>Quién puede replicarlo (${p.apoyos.length})</summary>${p.apoyos.map((x) => `<p><strong>${esc(x.nombre)}</strong> · ${esc(x.plataformas.map((y) => PLAT[y] || y).join(', '))} · ${x.seguidores ?? 's/d'} seguidores<br><small>${esc(x.motivo)}. ${esc(x.etiqueta)}.</small></p>`).join('')}</details>` : ''}
    <p class="cenet-sc-aviso">${esc(p.nota_normativa)}</p>
    <div class="cenet-sc-acc"><button type="button" class="cenet-sc__btn" data-comparar aria-pressed="${comparar}">${comparar ? 'Ver detalle' : 'Comparar alternativas'}</button>
      <button type="button" class="cenet-sc__btn" data-todas>Copiar todas</button><button type="button" class="cenet-sc__btn" data-guardar>${p.guardada ? 'Guardada' : 'Guardar'}</button>
      <button type="button" class="cenet-sc__btn cenet-sc__btn--prim" data-atendida>${p.atendida ? 'Atendida' : 'Marcar como atendida'}</button><button type="button" class="cenet-sc__btn" data-cerrar>Cerrar</button></div>
    <p class="cenet-sc__nota" id="alt-msg" role="status"></p></div>`, cerrar);
  const msg = (t: string) => { (c.querySelector('#alt-msg') as HTMLElement).textContent = t; };
  const copiar = async (t: string) => { try { await navigator.clipboard.writeText(t); msg('Texto copiado.'); } catch { msg('No se pudo copiar; selecciona el texto manualmente.'); } };
  c.querySelectorAll<HTMLElement>('[data-copiar]').forEach((b) => b.addEventListener('click', () => void copiar(textoAlt(p, p.alternativas[Number(b.dataset.copiar)]))));
  c.querySelector('[data-todas]')?.addEventListener('click', () => void copiar(p.alternativas.map((a) => textoAlt(p, a)).join('\n\n----\n\n')));
  c.querySelector('[data-comparar]')?.addEventListener('click', () => pintar(api, ctx, hid, p, cerrar, !comparar));
  c.querySelector('[data-cerrar]')?.addEventListener('click', cerrar);
  const guardar = async (cambio: { atendida?: boolean; guardada?: boolean }) => {
    if (!hid) { msg('Abre una búsqueda guardada para guardar en el historial.'); return false; }
    try { Object.assign(p, await postPersona<Propuesta>(api, `/alternativas/${encodeURIComponent(hid)}/${encodeURIComponent(p.clave)}`, { ...cambio, alternativa: p }, 'PUT')); return true; }
    catch (e) { msg(e instanceof Error ? e.message : 'No se pudo guardar.'); return false; }
  };
  c.querySelector('[data-guardar]')?.addEventListener('click', async () => { if (await guardar({ guardada: true })) { msg('Guardada en el historial.'); (c.querySelector('[data-guardar]') as HTMLElement).textContent = 'Guardada'; } });
  c.querySelector('[data-atendida]')?.addEventListener('click', async () => { if (await guardar({ atendida: true, guardada: true })) { msg('Marcada como atendida.'); (c.querySelector('[data-atendida]') as HTMLElement).textContent = 'Atendida'; } });
}
