import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/inter/800.css';
import './styles/tokens.css';
import './styles/app.css';
import { initMap, type MapApi } from './components/map';
import { bindPlaceSelects } from './components/placeSelects';
import { mountStats } from './components/stats';
import { mountVoiceForm } from './components/voiceForm';
import { mountWall } from './components/wall';
import { location } from './state/location';
import { statesList } from './data/geo';

const $ = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel)!;

async function start(): Promise<void> {
  // Mapa y su alternativa accesible (selects)
  void bindPlaceSelects($<HTMLSelectElement>('#m-state'), $<HTMLSelectElement>('#m-mun'));
  let mapApi: MapApi | null = null;
  let pendingCounts: Record<string, number> | null = null;
  mountStats($('#stats'), (counts) => { pendingCounts = counts; mapApi?.setParticipation(counts); });
  mountVoiceForm($('#form-root'));
  void mountWall($('#wall-root'));

  const summary = $('#place-summary');
  const names = new Map((await statesList().catch(() => [])).map((s) => [s.id, s.name]));
  const paint = () => {
    const { stateId, municipalityId } = location.get();
    const mun = municipalityId ? ($<HTMLSelectElement>('#m-mun').selectedOptions[0]?.textContent ?? '') : '';
    summary.textContent = stateId ? `Tu lugar: ${names.get(stateId) ?? ''}${mun && municipalityId ? ` › ${mun}` : ''}. Ahora puedes compartir tu voz desde aquí.` : 'Aún no eliges un lugar. Toca un estado en el mapa o usa las listas.';
  };
  location.subscribe(() => setTimeout(paint, 0));   // espera a que el select de municipios se llene
  paint();

  try {
    mapApi = await initMap($('#map'));
    if (pendingCounts) mapApi.setParticipation(pendingCounts);
  } catch (e) {
    $('#map').innerHTML = '<p class="map__fallback">No se pudo cargar el mapa en este navegador. Usa las listas de estado y municipio para elegir tu lugar.</p>';
    console.warn('Mapa no disponible:', e);
  }

  // El botón fijo del celular se esconde cuando el formulario ya está a la vista
  const cta = $('#cta-sticky');
  new IntersectionObserver((entries) => { cta.classList.toggle('is-hidden', entries.some((e) => e.isIntersecting)); }, { threshold: 0.08 }).observe($('#compartir'));
}

void start();
