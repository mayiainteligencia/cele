import maplibregl, { type ExpressionSpecification, type GeoJSONSource, type MapGeoJSONFeature } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { bounds, loadMunicipalities, loadStates } from '../data/geo';

const MEXICO: [[number, number], [number, number]] = [[-118.5, 14.3], [-86.5, 32.8]];
const css = (name: string): string => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

export interface HeatView {
  stateId: string;                                        // si hay estado, se muestran sus municipios
  municipalityId: string;
  cells: Record<string, { level: number; text: string }>; // nivel 0 (sin dato suficiente) a 5; texto para la etiqueta
}
export interface HeatApi { update(v: HeatView): Promise<void>; resize(): void; zoom(dir: 1 | -1): void }

/** Mapa de calor del panel. Pinta por nivel (0-5); cuántas voces significa cada nivel lo decide el panel. */
export async function initHeatmap(container: HTMLElement, onPick: (kind: 'estado' | 'municipio', id: string) => void): Promise<HeatApi> {
  const c = [0, 1, 2, 3, 4, 5].map((i) => css(`--heat-${i}`));
  const line = css('--map-line'), bg = css('--map-bg'), sel = css('--color-pink'), ink = css('--color-green-dark');
  const map = new maplibregl.Map({
    container,
    style: { version: 8, sources: {}, layers: [{ id: 'fondo', type: 'background', paint: { 'background-color': bg } }] },
    bounds: MEXICO, fitBoundsOptions: { padding: 12 },
    attributionControl: false, dragRotate: false, pitchWithRotate: false, touchPitch: false, cooperativeGestures: true,
    locale: {
      'CooperativeGesturesHandler.WindowsHelpText': 'Usa Ctrl + rueda del ratón para acercar el mapa',
      'CooperativeGesturesHandler.MacHelpText': 'Usa ⌘ + rueda del ratón para acercar el mapa',
      'CooperativeGesturesHandler.MobileHelpText': 'Usa dos dedos para mover el mapa',
    },
  });
  map.touchZoomRotate.disableRotation();
  const ready = new Promise<void>((r) => map.once('load', () => r()));
  const states = await loadStates();
  await ready;

  const empty = { type: 'FeatureCollection' as const, features: [] };
  map.addSource('estados', { type: 'geojson', data: states, promoteId: 'estado_id' });
  map.addSource('municipios', { type: 'geojson', data: empty, promoteId: 'municipio_id' });
  const level: ExpressionSpecification = ['match', ['coalesce', ['feature-state', 'level'], 0], 1, c[1]!, 2, c[2]!, 3, c[3]!, 4, c[4]!, 5, c[5]!, c[0]!];
  const flag = (k: string): ExpressionSpecification => ['boolean', ['feature-state', k], false];
  map.addLayer({ id: 'estados-fill', type: 'fill', source: 'estados', paint: { 'fill-color': level, 'fill-opacity': ['case', flag('dim'), 0.4, 1] } });
  map.addLayer({ id: 'estados-line', type: 'line', source: 'estados', paint: { 'line-color': ['case', flag('selected'), sel, line], 'line-width': ['case', flag('selected'), 2.5, flag('hover'), 2, 0.8] } });
  map.addLayer({ id: 'municipios-fill', type: 'fill', source: 'municipios', paint: { 'fill-color': level, 'fill-opacity': 0.97 } });
  map.addLayer({ id: 'municipios-line', type: 'line', source: 'municipios', paint: { 'line-color': ['case', flag('selected'), sel, ink], 'line-width': ['case', flag('selected'), 2.5, flag('hover'), 2, 0.6], 'line-opacity': 0.8 } });

  const texts = new Map<string, string>();
  const tip = new maplibregl.Popup({ closeButton: false, closeOnClick: false, className: 'map-tip', offset: 8 });
  let hovered: { source: string; id: string } | null = null;
  const clearHover = (): void => { if (hovered) map.setFeatureState(hovered, { hover: false }); hovered = null; tip.remove(); };
  const hit = (p: maplibregl.PointLike): { f: MapGeoJSONFeature; source: string } | null => {
    const m = map.queryRenderedFeatures(p, { layers: ['municipios-fill'] })[0];
    if (m) return { f: m, source: 'municipios' };
    const e = map.queryRenderedFeatures(p, { layers: ['estados-fill'] })[0];
    return e ? { f: e, source: 'estados' } : null;
  };
  map.on('mousemove', (ev) => {
    const h = hit(ev.point);
    map.getCanvas().style.cursor = h ? 'pointer' : '';
    if (!h) { clearHover(); return; }
    const id = String(h.f.id);
    if (!hovered || hovered.id !== id || hovered.source !== h.source) { clearHover(); hovered = { source: h.source, id }; map.setFeatureState(hovered, { hover: true }); }
    const t = texts.get(`${h.source}:${id}`);
    tip.setLngLat(ev.lngLat).setText(`${String(h.f.properties?.nombre ?? '')}${t ? `: ${t}` : ''}`).addTo(map);
  });
  map.on('mouseout', clearHover);
  map.on('click', (ev) => {
    const h = hit(ev.point);
    if (!h) return;
    if (h.source === 'municipios') onPick('municipio', String(h.f.properties?.municipio_id)); else onPick('estado', String(h.f.properties?.estado_id));
  });

  const stateIds = states.features.map((f) => String(f.properties.estado_id));
  let shown = '', munIds: string[] = [], token = 0;

  return {
    async update(v) {
      const mine = ++token;
      if (v.stateId !== shown) {
        const src = map.getSource('municipios') as GeoJSONSource;
        if (v.stateId) {
          const fc = await loadMunicipalities(v.stateId);
          if (mine !== token) return;
          src.setData(fc); munIds = fc.features.map((f) => String(f.properties.municipio_id));
          map.fitBounds(bounds(fc), { padding: 24, duration: 0 });
        } else { src.setData(empty); munIds = []; map.fitBounds(MEXICO, { padding: 12, duration: 0 }); }
        shown = v.stateId;
      }
      texts.clear();
      stateIds.forEach((id) => {
        const cell = v.stateId ? undefined : v.cells[id];
        map.setFeatureState({ source: 'estados', id }, { level: cell?.level ?? 0, dim: !!v.stateId && id !== v.stateId, selected: id === v.stateId });
        texts.set(`estados:${id}`, v.stateId ? '' : cell?.text ?? 'sin voces');
      });
      munIds.forEach((id) => {
        const cell = v.cells[id];
        map.setFeatureState({ source: 'municipios', id }, { level: cell?.level ?? 0, selected: id === v.municipalityId });
        texts.set(`municipios:${id}`, cell?.text ?? 'sin voces');
      });
      map.triggerRepaint();
      await new Promise<void>((r) => {
        const t = window.setTimeout(r, 250);
        map.once('idle', () => { window.clearTimeout(t); r(); });
      });
    },
    resize: () => map.resize(),
    zoom: (d) => { if (d > 0) map.zoomIn(); else map.zoomOut(); },
  };
}
