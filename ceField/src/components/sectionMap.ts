import maplibre from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { Feature, FeatureCollection, Geometry, Point } from 'geojson';
import { bounds } from '../data/geo';
import { coverageOf } from '../data/demo';
import type { Section } from '../types';
import { icon } from './icons';

const css = (n: string): string => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const reduced = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

export interface SectionMap {
  /** ids visibles; el resto se atenúa. null = todas. */
  setVisible(ids: Set<string> | null): void;
  select(id: string): void;
  destroy(): void;
}
interface Opts {
  sections: Section[]; municipio: Feature<Geometry>; selectedId: string;
  /** texto sobre cada sección (por defecto, su número); null la deja sin etiqueta. */
  label?: (s: Section) => string | null;
  cooperative?: boolean;
  /** Encuadre inicial: todo el municipio (por defecto) o solo las secciones dadas. */
  fit?: 'municipio' | 'secciones';
  /** Forma aproximada: se rotula sobre el mapa para no pasar por cartografía oficial. */
  approx?: boolean;
  onSelect: (id: string) => void;
}

export function createSectionMap(el: HTMLElement, o: Opts): SectionMap {
  el.innerHTML = `<div class="map__canvas" role="region" aria-label="Mapa de secciones"></div>
    ${o.approx ? `<div class="map__approx" role="note">${icon('alert', 16)}Forma aproximada</div>` : ''}
    <div class="map__ctl" role="group" aria-label="Controles del mapa">
      <button type="button" class="map__btn" data-z="in" aria-label="Acercar">${icon('plus')}</button>
      <button type="button" class="map__btn" data-z="out" aria-label="Alejar">${icon('minus')}</button>
      <button type="button" class="map__btn" data-z="fit" aria-label="Ver todo el municipio">${icon('reset')}</button>
    </div>`;
  const canvas = el.querySelector<HTMLElement>('.map__canvas')!;
  const polys: FeatureCollection = {
    type: 'FeatureCollection',
    features: o.sections.map((s) => ({ type: 'Feature', properties: { id: s.id, cov: coverageOf(s) }, geometry: s.geometry })),
  };
  const labels: FeatureCollection<Point> = {
    type: 'FeatureCollection',
    features: o.sections.flatMap((s) => {
      const text = o.label ? o.label(s) : s.id.replace(/^D-0?/, '');
      return text === null ? [] : [{ type: 'Feature' as const, properties: { id: s.id, t: text }, geometry: { type: 'Point' as const, coordinates: s.center } }];
    }),
  };
  const box = o.fit === 'secciones' && o.sections.length ? bounds(polys) : bounds({ type: 'FeatureCollection', features: [o.municipio] });
  const map = new maplibre.Map({
    container: canvas,
    // Las fuentes tipográficas vienen del mismo servidor de glifos que usa ceNetwork; sin red el mapa funciona pero sin números.
    style: { version: 8, glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf', sources: {}, layers: [{ id: 'bg', type: 'background', paint: { 'background-color': css('--map-bg') } }] },
    bounds: box, fitBoundsOptions: { padding: 28 },
    attributionControl: false, dragRotate: false, pitchWithRotate: false, touchPitch: false,
    cooperativeGestures: !!o.cooperative,
    locale: {
      'CooperativeGesturesHandler.WindowsHelpText': 'Usa Ctrl + rueda del ratón para acercar el mapa',
      'CooperativeGesturesHandler.MacHelpText': 'Usa ⌘ + rueda del ratón para acercar el mapa',
      'CooperativeGesturesHandler.MobileHelpText': 'Usa dos dedos para mover el mapa',
    },
  });
  map.touchZoomRotate.disableRotation();
  let selected = '', hovered = '';
  let visible: Set<string> | null = null;
  const isDim = (id: string): boolean => !!visible && !visible.has(id);

  const paintState = (): void => {
    if (!map.getSource('sec')) return;
    for (const s of o.sections) {
      const st = { selected: s.id === selected, hover: s.id === hovered && !isDim(s.id), dim: isDim(s.id) };
      map.setFeatureState({ source: 'sec', id: s.id }, st);
      map.setFeatureState({ source: 'lab', id: s.id }, st);
    }
  };
  const flag = (k: string): maplibre.ExpressionSpecification => ['boolean', ['feature-state', k], false];

  map.on('load', () => {
    map.addSource('mun', { type: 'geojson', data: o.municipio });
    map.addSource('sec', { type: 'geojson', data: polys, promoteId: 'id' });
    map.addSource('lab', { type: 'geojson', data: labels, promoteId: 'id' });
    map.addLayer({ id: 'mun-fill', type: 'fill', source: 'mun', paint: { 'fill-color': css('--map-mexico'), 'fill-opacity': 0.5 } });
    map.addLayer({
      id: 'sec-fill', type: 'fill', source: 'sec',
      paint: {
        'fill-color': ['match', ['get', 'cov'], 'cubierta', css('--cov-done'), 'parcial', css('--cov-partial'), css('--cov-none')],
        'fill-opacity': ['case', flag('dim'), 0.12, flag('hover'), 1, ['match', ['get', 'cov'], 'sin-tocar', 0.9, 'parcial', 0.72, 0.95]],
      },
    });
    map.addLayer({
      id: 'sec-line', type: 'line', source: 'sec', layout: { 'line-join': 'round' },
      paint: {
        'line-color': ['case', flag('selected'), '#ffffff', flag('hover'), css('--accent-cyan'), css('--cov-none-line')],
        'line-width': ['case', flag('selected'), 3, flag('hover'), 2, 0.8],
        'line-opacity': ['case', flag('dim'), 0.3, 1],
      },
    });
    map.addLayer({ id: 'mun-line', type: 'line', source: 'mun', paint: { 'line-color': css('--accent-mint'), 'line-width': 1.6, 'line-opacity': 0.9 } });
    map.addLayer({
      id: 'sec-label', type: 'symbol', source: 'lab',
      layout: { 'text-field': ['get', 't'], 'text-font': ['Noto Sans Bold'], 'text-size': ['interpolate', ['linear'], ['zoom'], 8, 9, 12, 12, 15, 15], 'text-allow-overlap': false, 'text-padding': 1 },
      paint: { 'text-color': '#ffffff', 'text-halo-color': '#02070c', 'text-halo-width': 1.6, 'text-opacity': ['case', flag('dim'), 0.25, 1] },
    });
    paintState();
  });

  const hitId = (pt: maplibre.PointLike): string => String(map.queryRenderedFeatures(pt, { layers: ['sec-fill'] })[0]?.id ?? '');
  map.on('click', (ev) => { const id = hitId(ev.point); if (id && !isDim(id)) o.onSelect(id); });
  map.on('mousemove', (ev) => {
    const id = hitId(ev.point);
    map.getCanvas().style.cursor = id && !isDim(id) ? 'pointer' : '';
    if (id !== hovered) { hovered = id; paintState(); }
  });
  map.on('mouseout', () => { hovered = ''; paintState(); });

  const fit = (): void => { map.fitBounds(box, { padding: 28, duration: reduced() ? 0 : 500 }); };
  el.querySelector('[data-z=in]')!.addEventListener('click', () => map.zoomIn());
  el.querySelector('[data-z=out]')!.addEventListener('click', () => map.zoomOut());
  el.querySelector('[data-z=fit]')!.addEventListener('click', fit);
  const ro = new ResizeObserver(() => map.resize()); ro.observe(el);

  selected = o.selectedId;
  return {
    setVisible(ids) { visible = ids; paintState(); },
    select(id) {
      selected = id; paintState();
      const s = o.sections.find((x) => x.id === id);
      if (s) map.easeTo({ center: s.center, duration: reduced() ? 0 : 400 });
    },
    destroy() { ro.disconnect(); map.remove(); },
  };
}
