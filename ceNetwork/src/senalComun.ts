/** Piezas compartidas por el medidor, las bandejas y las alternativas: tipos, iconos, escape de HTML y la ventana modal única. */

export type Nivel = 'critica' | 'atencion' | 'informativa';
export type Categoria = 'riesgo' | 'oportunidad' | 'informacion';
export interface Evidencia { texto: string; url: string; plataforma: string; fuente: string | null; interacciones: number }
export interface Plan {
  plantilla: boolean; aviso: string | null; etiqueta: string; modelo?: string; resumen: string[]; mensaje_central: string;
  piezas: { formato: string; canal: string; horario: string; borrador: string }[];
  acciones: Record<'2h' | '24h' | '72h', string[]>; no_hacer: string[];
  apoyos: Apoyo[]; nota_normativa: string;
}
export interface Apoyo { nombre: string; plataformas: string[]; seguidores: number | null; interaccion_promedio: number | null; motivo: string; etiqueta: string }
export interface AlertaSc {
  id: string; scope: string; clave?: string; nivel: Nivel; categoria: Categoria; tipo: string; titulo: string; que_paso: string; desde: string | null; estado: string; tema?: string;
  cifras: { menciones: number; cuentas: number; indice_antes: number | null; indice_ahora: number | null };
  evidencia: Evidencia[]; clasificacion: { etiqueta: string; lectura: string }; detalle: { regla: string; umbral: string; z?: number };
  plataformas: string[]; ultima: string | null; alcance: number; creada?: string; pospuesta_hasta?: string | null;
  plan: Plan | null; demo?: boolean;
}
export interface Top { texto: string; url: string; plataforma: string; fuente: string | null; interacciones: number; peso: number; pct: number }
export interface Panel {
  indice: number | null; nivel: string; etiqueta: string; color: string; preliminar: boolean; formula: string; periodo: string; plataformas: string[];
  confianza: { nivel: string; base: number; minimo: number; etiqueta: string }; base: { posts: number; comentarios: number };
  positivos_top: Top[]; negativos_top: Top[]; tendencia: { direccion: string; delta: number | null; previo: number | null };
  serie: { id: string; fecha: string; indice: number | null }[]; demo?: boolean;
}
export interface ContextoAlt { tipo: string; sentimiento: 'pos' | 'neg' | 'neu'; titulo: string; datos?: Record<string, unknown>; hid?: string | null }

export const esc = (s: unknown): string => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
export const PLAT: Record<string, string> = { facebook: 'Facebook', x: 'X', tiktok: 'TikTok', instagram: 'Instagram', youtube: 'YouTube' };
export const PLAT_CORTO: Record<string, string> = { facebook: 'FB', x: 'X', tiktok: 'TT', instagram: 'IG', youtube: 'YT' };
export const NIVEL_TXT: Record<Nivel, string> = { critica: 'Crítica', atencion: 'Atención', informativa: 'Informativa' };

const svg = (d: string) => `<svg class="cenet-ic" viewBox="0 0 16 16" aria-hidden="true" focusable="false">${d}</svg>`;
/** El nivel nunca depende solo del color: cada uno lleva forma de icono y texto. */
export const ICONO: Record<string, string> = {
  critica: svg('<path d="M8 1 15 14H1z" fill="currentColor"/><path d="M8 6v4M8 11.4v1" stroke="#04070d" stroke-width="1.6" stroke-linecap="round"/>'),
  atencion: svg('<circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 4.5v4M8 10.4v1" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>'),
  informativa: svg('<circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 7v4.5M8 4.6v1" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>'),
  oportunidad: svg('<path d="M8 2 14 9H10v5H6V9H2z" fill="currentColor"/>'),
};

export function fechaCorta(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('es-MX', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false });
}

/** Mantiene el foco dentro del diálogo; devuelve la función que lo libera. */
export function atrapar(el: HTMLElement, alEscape: () => void): () => void {
  const previo = document.activeElement as HTMLElement | null;
  const foco = () => [...el.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input,textarea,summary,[tabindex]:not([tabindex="-1"])')].filter((x) => x.offsetParent !== null);
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); alEscape(); return; }
    if (e.key !== 'Tab') return;
    const f = foco();
    if (!f.length) return;
    const [a, z] = [f[0], f[f.length - 1]];
    if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  };
  el.addEventListener('keydown', onKey);
  (el.querySelector<HTMLElement>('[data-foco]') || foco()[0] || el).focus();
  return () => { el.removeEventListener('keydown', onKey); previo?.focus?.(); };
}

/* ───── ventana modal única (fuera de la franja para quedar sobre la barra de búsqueda y el mapa) ───── */
let capaEl: HTMLElement | null = null;
let liberar: (() => void) | null = null;
export function capa(): HTMLElement {
  if (!capaEl) {
    capaEl = document.createElement('div');
    capaEl.className = 'cenet-sc-capa';
    capaEl.hidden = true;
    document.body.appendChild(capaEl);
  }
  return capaEl;
}
export const capaAbierta = (): boolean => !!capaEl && !capaEl.hidden;
export function abrirCapa(html: string, alEscape: () => void): HTMLElement {
  const c = capa();
  liberar?.();
  c.innerHTML = html;
  c.hidden = false;
  document.body.classList.add('cenet-sc-bloqueado');
  liberar = atrapar(c.firstElementChild as HTMLElement, alEscape);
  return c;
}
export function cerrarCapa(): void {
  liberar?.();
  liberar = null;
  const c = capa();
  c.hidden = true;
  c.innerHTML = '';
  document.body.classList.remove('cenet-sc-bloqueado');
}

/** localStorage nunca debe romper la interfaz (modo privado, cuota llena). */
export function guardarLocal(k: string, v: unknown): void { try { localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); } catch { /* sin almacenamiento */ } }
export function leerLocal<T>(k: string, def: T): T { try { const r = localStorage.getItem(k); return r === null ? def : (JSON.parse(r) as T); } catch { return def; } }
