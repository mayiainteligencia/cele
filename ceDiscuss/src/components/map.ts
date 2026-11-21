import maplibregl, { type ExpressionSpecification, type GeoJSONSource, type MapGeoJSONFeature } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { bounds, loadMunicipalities, loadStates } from '../data/geo';
import { location } from '../state/location';

const MEXICO: [[number, number], [number, number]] = [[-118.5, 14.3], [-86.5, 32.8]];
const css = (name: string): string => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

export interface MapApi {
  /** Pinta cuántas voces tiene cada estado (clave de estado -> total). */
  setParticipation(counts: Record<string, number>): void;
}

export async function initMap(container: HTMLElement): Promise<MapApi> {
  const c = { land: css('--map-land'), landHover: css('--map-land-hover'), line: css('--map-line'), bg: css('--map-bg'), sel: css('--color-green'), selMun: css('--color-pink'),
    l1: css('--map-level-1'), l2: css('--map-level-2'), l3: css('--map-level-3') };

  const map = new maplibregl.Map({
    container,
    style: { version: 8, sources: {}, layers: [{ id: 'fondo', type: 'background', paint: { 'background-color': c.bg } }] },
    bounds: MEXICO, fitBoundsOptions: { padding: 12 },
    attributionControl: false, dragRotate: false, pitchWithRotate: false, touchPitch: false,
    cooperativeGestures: true,   // en el celular el mapa se mueve con dos dedos y la página sigue desplazándose con uno
    locale: {
      'CooperativeGesturesHandler.WindowsHelpText': 'Usa Ctrl + rueda del ratón para acercar el mapa',
      'CooperativeGesturesHandler.MacHelpText': 'Usa ⌘ + rueda del ratón para acercar el mapa',
      'CooperativeGesturesHandler.MobileHelpText': 'Usa dos dedos para mover el mapa',
    },
  });
  map.touchZoomRotate.disableRotation();
  map.keyboard.enable();

  const ready = new Promise<void>((r) => map.once('load', () => r()));
  const states = await loadStates();
  await ready;

  map.addSource('estados', { type: 'geojson', data: states, promoteId: 'estado_id' });
  map.addSource('municipios', { type: 'geojson', data: { type: 'FeatureCollection', features: [] }, promoteId: 'municipio_id' });

  const hov: ExpressionSpecification = ['boolean', ['feature-state', 'hover'], false];
  map.addLayer({
    id: 'estados-fill', type: 'fill', source: 'estados',
    paint: {
      'fill-color': ['case', ['boolean', ['feature-state', 'selected'], false], c.sel, hov, c.landHover,
        ['match', ['coalesce', ['feature-state', 'level'], 0], 1, c.l1, 2, c.l2, 3, c.l3, c.land]],
      'fill-opacity': ['case', ['boolean', ['feature-state', 'dim'], false], 0.45, 1],
    },
  });
  map.addLayer({ id: 'estados-line', type: 'line', source: 'estados', paint: { 'line-color': c.line, 'line-width': 0.8 } });
  map.addLayer({
    id: 'municipios-fill', type: 'fill', source: 'municipios',
    paint: { 'fill-color': ['case', ['boolean', ['feature-state', 'selected'], false], c.selMun, hov, c.landHover, c.land], 'fill-opacity': 0.96 },
  });
  map.addLayer({ id: 'municipios-line', type: 'line', source: 'municipios', paint: { 'line-color': c.sel, 'line-width': 0.7, 'line-opacity': 0.7 } });

  /* ───── Etiqueta al pasar el cursor (en táctil, lo elegido se lee debajo del mapa) ───── */
  const tip = new maplibregl.Popup({ closeButton: false, closeOnClick: false, className: 'map-tip', offset: 8 });
  let hovered: { source: string; id: string } | null = null;
  const clearHover = () => { if (hovered) map.setFeatureState(hovered, { hover: false }); hovered = null; tip.remove(); };
  const hit = (point: maplibregl.PointLike): { f: MapGeoJSONFeature; source: string } | null => {
    const m = map.queryRenderedFeatures(point, { layers: ['municipios-fill'] })[0];
    if (m) return { f: m, source: 'municipios' };
    const e = map.queryRenderedFeatures(point, { layers: ['estados-fill'] })[0];
    return e ? { f: e, source: 'estados' } : null;
  };
  map.on('mousemove', (ev) => {
    const h = hit(ev.point);
    map.getCanvas().style.cursor = h ? 'pointer' : '';
    if (!h) { clearHover(); return; }
    const id = String(h.f.id);
    if (!hovered || hovered.id !== id || hovered.source !== h.source) {
      clearHover();
      hovered = { source: h.source, id };
      map.setFeatureState(hovered, { hover: true });
    }
    tip.setLngLat(ev.lngLat).setText(String(h.f.properties?.nombre ?? '')).addTo(map);
  });
  map.on('mouseout', clearHover);

  /* ───── Selección ───── */
  map.on('click', (ev) => {
    const h = hit(ev.point);
    if (!h) return;
    if (h.source === 'municipios') location.setMunicipality(String(h.f.properties?.municipio_id));
    else location.setState(String(h.f.properties?.estado_id));
  });

  let selState = '', selMun = '';
  const setSelected = (source: 'estados' | 'municipios', id: string, val: boolean) => { if (id) map.setFeatureState({ source, id }, { selected: val }); };

  async function showState(stateId: string): Promise<void> {
    if (selState) setSelected('estados', selState, false);
    if (selMun) setSelected('municipios', selMun, false);
    selState = stateId; selMun = '';
    states.features.forEach((f) => map.setFeatureState({ source: 'estados', id: f.properties.estado_id }, { dim: !!stateId && f.properties.estado_id !== stateId }));
    if (!stateId) {
      (map.getSource('municipios') as GeoJSONSource).setData({ type: 'FeatureCollection', features: [] });
      map.fitBounds(MEXICO, { padding: 12, duration: reduced() ? 0 : 700 });
      return;
    }
    setSelected('estados', stateId, true);
    const feat = states.features.find((f) => f.properties.estado_id === stateId);
    if (feat) map.fitBounds(bounds(feat), { padding: 24, duration: reduced() ? 0 : 700 });
    try {
      const muns = await loadMunicipalities(stateId);
      if (location.get().stateId !== stateId) return;   // el usuario ya eligió otro
      (map.getSource('municipios') as GeoJSONSource).setData(muns);
      if (location.get().municipalityId) showMunicipality(location.get().municipalityId);
    } catch { /* el mapa de estados sigue usable; los selects muestran el error */ }
  }

  function showMunicipality(id: string): void {
    if (selMun) setSelected('municipios', selMun, false);
    selMun = id;
    if (!id) return;
    setSelected('municipios', id, true);
    void loadMunicipalities(location.get().stateId).then((fc) => {
      const f = fc.features.find((x) => x.properties.municipio_id === id);
      if (f && location.get().municipalityId === id) map.fitBounds(bounds(f), { padding: 40, maxZoom: 9, duration: reduced() ? 0 : 600 });
    });
  }

  location.subscribe((s, changed) => {
    if (changed === 'municipality') showMunicipality(s.municipalityId);
    else void showState(s.stateId);
  });

  /* ───── Controles de 44 px, en el DOM de la página ───── */
  document.querySelector('[data-map="in"]')?.addEventListener('click', () => map.zoomIn());
  document.querySelector('[data-map="out"]')?.addEventListener('click', () => map.zoomOut());
  document.querySelector('[data-map="reset"]')?.addEventListener('click', () => location.reset());
  new ResizeObserver(() => map.resize()).observe(container);

  const apply = (counts: Record<string, number>) => {
    states.features.forEach((f) => {
      const n = counts[f.properties.estado_id] ?? 0;
      map.setFeatureState({ source: 'estados', id: f.properties.estado_id }, { level: n === 0 ? 0 : n < 3 ? 1 : n < 5 ? 2 : 3 });
    });
  };
  return { setParticipation: apply };
}

const reduced = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
