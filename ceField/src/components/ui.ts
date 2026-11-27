import { icon } from './icons';

export const esc = (s: string): string => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Etiqueta obligatoria en toda pantalla con datos de ejemplo. */
export const demoBadge = (): string => `<span class="demo-badge">${icon('flask', 16)}Datos de demostración</span>`;

export const emptyBox = (title: string, text: string, action = ''): string =>
  `<div class="statebox" role="status"><div class="statebox__ico">${icon('pin', 28)}</div><h3>${esc(title)}</h3><p>${esc(text)}</p>${action}</div>`;
export const errorBox = (text: string): string =>
  `<div class="statebox statebox--error" role="alert"><div class="statebox__ico">${icon('alert', 28)}</div><h3>No se pudo cargar</h3><p>${esc(text)}</p><button type="button" class="btn btn--primary" data-act="retry">${icon('refresh', 20)}Reintentar</button></div>`;
export const loadingBox = (label: string): string =>
  `<div class="statebox" role="status" aria-live="polite"><div class="spinner" aria-hidden="true"></div><h3>${esc(label)}</h3><div class="skel skel--line"></div><div class="skel skel--line skel--short"></div></div>`;
