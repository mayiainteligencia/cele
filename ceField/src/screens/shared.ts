import { COVERAGE_LABEL, coverageOf, progressPct } from '../data/demo';
import type { Section } from '../types';

export const covChip = (s: Section): string => `<span class="chip chip--${coverageOf(s)}">${COVERAGE_LABEL[coverageOf(s)]}</span>`;
export const progress = (s: Section): string => {
  const p = progressPct(s);
  return `<div class="prog" role="img" aria-label="Avance ${p} por ciento"><div class="prog__bar"><i style="width:${p}%"></i></div><span>${p} %</span></div>`;
};
export const pending = (s: Section): number => s.streetsTotal - s.streetsDone;

export const approxNote = `<p class="approx" role="note"><b>Forma aproximada.</b> Aún no hay polígonos oficiales del INE para este municipio: las secciones se dibujan como un diagrama de Voronoi a partir de puntos de demostración, recortado al límite municipal. No es cartografía oficial.</p>`;
