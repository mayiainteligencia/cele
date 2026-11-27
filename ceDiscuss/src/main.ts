import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/inter/800.css';
import './styles/tokens.css';
import './styles/app.css';
import './styles/panel.css';
import { initMap, type MapApi } from './components/map';
import { mountMethodology } from './components/methodology';
import { mountMonitor } from './components/monitor';
import { mountPanel } from './components/panel';
import { bindPlaceSelects } from './components/placeSelects';
import { mountStats } from './components/stats';
import { mountVoiceForm } from './components/voiceForm';
import { mountWall } from './components/wall';
import { location } from './state/location';
import { statesList } from './data/geo';

const $ = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel)!;

type ViewName = 'monitoreo' | 'panel' | 'landing' | 'metodologia';

const TITLES: Record<ViewName, string> = {
  monitoreo: 'Monitoreo nacional — México Escucha',
  panel: 'Inteligencia social — México Escucha',
  landing: 'Participación ciudadana y muro — México Escucha',
  metodologia: 'Metodología y límites — México Escucha',
};

const LANDING_ANCHORS = new Set(['#inicio', '#como-funciona', '#mapa', '#compartir', '#voces', '#cifras', '#privacidad']);

/**
 * Cuatro vistas en una sola página:
 * - Vista inicial por defecto (sin hash o #/monitoreo): Monitoreo nacional (32 estados, fotos y videos).
 * - #/panel: Inteligencia social ciudadana.
 * - #/participar (o anclas #compartir, #voces, #mapa, #cifras, #privacidad): Captura ciudadana y muro.
 * - #/metodologia: Metodología y límites.
 */
function startRouter(cta: HTMLElement, onLandingShown: () => void): void {
  const mains = [...document.querySelectorAll<HTMLElement>('main[data-view]')];
  const navLinks = [...document.querySelectorAll<HTMLAnchorElement>('[data-nav]')];
  const panel = mountPanel($('#panel-root'));
  const monitor = mountMonitor($('#monitoreo-root'));
  mountMethodology($('#metodologia-root'));
  let current = '';

  const resolveView = (h: string): ViewName => {
    if (!h || h === '#' || h.startsWith('#/monitoreo')) return 'monitoreo';
    if (h.startsWith('#/panel')) return 'panel';
    if (h.startsWith('#/metodologia')) return 'metodologia';
    if (h.startsWith('#/participar') || LANDING_ANCHORS.has(h)) return 'landing';
    return 'monitoreo';
  };

  const route = (): void => {
    const h = window.location.hash;
    if (h === '#contenido') return;   // enlace "Saltar al contenido"
    const view = resolveView(h);
    mains.forEach((m) => {
      const on = m.dataset.view === view;
      m.hidden = !on;
      if (on) m.id = 'contenido'; else m.removeAttribute('id');
    });
    navLinks.forEach((a) => {
      if (a.dataset.nav === view) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    cta.hidden = view !== 'landing';
    document.title = TITLES[view];
    if (view === 'monitoreo') monitor.show();
    if (view === 'panel') panel.show();
    if (view === 'landing') {
      onLandingShown();
      if (LANDING_ANCHORS.has(h)) document.getElementById(h.slice(1))?.scrollIntoView();
      else if (view !== current) window.scrollTo(0, 0);
    } else if (view !== current) {
      window.scrollTo(0, 0);
    }
    if (view !== current && current) mains.find((m) => m.dataset.view === view)?.focus({ preventScroll: true });
    current = view;
  };
  window.addEventListener('hashchange', route);
  route();
}

async function start(): Promise<void> {
  let mapApi: MapApi | null = null;
  let pendingCounts: Record<string, number> | null = null;
  let mapInitStarted = false;

  const ensureLandingMap = async (): Promise<void> => {
    if (mapInitStarted) return;
    mapInitStarted = true;
    try {
      mapApi = await initMap($('#map'));
      if (pendingCounts) mapApi.setParticipation(pendingCounts);
    } catch (e) {
      $('#map').innerHTML = '<p class="map__fallback">No se pudo cargar el mapa en este navegador. Usa las listas de estado y municipio para elegir tu lugar.</p>';
      console.warn('Mapa no disponible:', e);
    }
  };

  // Mapa y su alternativa accesible (selects) en la vista de participación
  void bindPlaceSelects($<HTMLSelectElement>('#m-state'), $<HTMLSelectElement>('#m-mun'));
  mountStats($('#stats'), (counts) => { pendingCounts = counts; mapApi?.setParticipation(counts); });
  mountVoiceForm($('#form-root'));
  void mountWall($('#wall-root'));

  startRouter($('#cta-sticky'), () => { void ensureLandingMap(); });

  const summary = $('#place-summary');
  const names = new Map((await statesList().catch(() => [])).map((s) => [s.id, s.name]));
  const paint = () => {
    const { stateId, municipalityId } = location.get();
    const mun = municipalityId ? ($<HTMLSelectElement>('#m-mun').selectedOptions[0]?.textContent ?? '') : '';
    summary.textContent = stateId ? `Tu lugar: ${names.get(stateId) ?? ''}${mun && municipalityId ? ` › ${mun}` : ''}. Ahora puedes compartir tu voz desde aquí.` : 'Aún no eliges un lugar. Toca un estado en el mapa o usa las listas.';
  };
  location.subscribe(() => setTimeout(paint, 0));   // espera a que el select de municipios se llene
  paint();

  // El botón fijo del celular se esconde cuando el formulario ya está a la vista
  const cta = $('#cta-sticky');
  new IntersectionObserver((entries) => { cta.classList.toggle('is-hidden', entries.some((e) => e.isIntersecting)); }, { threshold: 0.08 }).observe($('#compartir'));
}

void start();
