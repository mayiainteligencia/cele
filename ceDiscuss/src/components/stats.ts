import { CATEGORIES, categoryLabel } from '../data/catalogs';
import { VOICES_CHANGED, bus } from '../state/events';
import { isExample, voicesService } from '../services/voicesService';
import type { Voice, VoiceCategory } from '../types';
import { icon } from './icons';

const TOTAL_STATES = 32;

/** Cifras generales. Devuelve el total por estado para pintar el mapa. */
export function mountStats(root: HTMLElement, onCounts: (counts: Record<string, number>) => void): void {
  async function render(): Promise<void> {
    const voices = (await voicesService.list()) as Voice[];
    const byState: Record<string, number> = {};
    const byCat: Partial<Record<VoiceCategory, number>> = {};
    voices.forEach((v) => { byState[v.stateId] = (byState[v.stateId] ?? 0) + 1; byCat[v.category] = (byCat[v.category] ?? 0) + 1; });
    onCounts(byState);
    const top = CATEGORIES.map((c) => ({ id: c.id, n: byCat[c.id] ?? 0 })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n).slice(0, 5);
    const max = Math.max(1, ...top.map((t) => t.n));
    const examples = voices.filter(isExample).length;
    const states = Object.keys(byState).length;
    root.innerHTML = `
      <div class="stat"><p class="stat__num">${voices.length}</p><p class="stat__label">voces compartidas</p></div>
      <div class="stat"><p class="stat__num">${states}<span class="stat__of"> de ${TOTAL_STATES}</span></p><p class="stat__label">estados con participación</p></div>
      <div class="stat stat--wide"><p class="stat__label stat__label--top">Categorías más frecuentes</p>
        <ol class="bars">${top.map((t) => `<li><span class="bars__name">${icon(t.id, 18)}${categoryLabel(t.id)}</span><span class="bars__track" aria-hidden="true"><i style="width:${(100 * t.n) / max}%"></i></span><span class="bars__n">${t.n}</span></li>`).join('')}</ol></div>
      ${examples ? `<p class="stats__note">Estas cifras incluyen ${examples} voces de ejemplo mientras no haya suficientes voces reales.</p>` : ''}`;
  }
  bus.addEventListener(VOICES_CHANGED, () => void render());
  void render();
}
