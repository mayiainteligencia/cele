import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/jetbrains-mono/500.css';
import './styles/tokens.css';
import './styles/app.css';
import { icon } from './components/icons';
import { esc } from './components/ui';
import { cobertura } from './screens/cobertura';
import { inicio } from './screens/inicio';
import { ruta } from './screens/ruta';
import { visita } from './screens/visita';
import { go, setRole, state, subscribe, type Screen } from './state';

const NAV: [Screen, string, string][] = [['inicio', 'Inicio', 'home'], ['ruta', 'Ruta del día', 'route'], ['visita', 'Registrar visita', 'clipboard'], ['cobertura', 'Cobertura', 'map']];
const SCREENS: Record<Screen, (r: HTMLElement) => () => void> = { inicio, ruta, visita, cobertura };

const app = document.getElementById('app')!;
app.innerHTML = `
  <header class="top">
    <div class="brand" aria-label="ceField"><img class="brand-logo" src="./cerebro-logo-dark.png" alt="Cerebro Electoral">${icon('pin', 22)}<span>ce<strong>Field</strong></span></div>
    <div class="seg seg--role" role="radiogroup" aria-label="Rol">
      <button type="button" role="radio" data-role="brigadista">Brigadista</button>
      <button type="button" role="radio" data-role="coordinador">Coordinador</button>
    </div>
    <button type="button" class="terrchip" id="terrchip" aria-label="Cambiar territorio"></button>
    <span class="offline" id="offline" role="status" hidden>${icon('wifioff', 18)}Sin conexión</span>
  </header>
  <nav class="nav" aria-label="Secciones de la app">${NAV.map(([id, l, i]) => `<button type="button" data-nav="${id}">${icon(i, 24)}<span>${l}</span></button>`).join('')}</nav>
  <main id="main" tabindex="-1"></main>`;
const main = document.getElementById('main')!;
let cleanup: () => void = () => {};

function shell(): void {
  document.body.dataset.role = state.role;
  app.querySelectorAll<HTMLElement>('[data-role]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.role === state.role)));
  app.querySelectorAll<HTMLElement>('[data-nav]').forEach((b) => { const on = b.dataset.nav === state.screen; b.classList.toggle('is-on', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  const tc = document.getElementById('terrchip')!;
  tc.hidden = !state.municipioId;
  tc.innerHTML = state.municipioName ? `${icon('pin', 16)}<span>${esc(state.municipioName)}</span>` : '';
  document.getElementById('offline')!.hidden = state.online;
}
function render(): void {
  cleanup();
  main.innerHTML = '';
  cleanup = SCREENS[state.screen](main);
  main.scrollTop = 0; window.scrollTo(0, 0);
  shell();
}
app.querySelectorAll<HTMLElement>('[data-role]').forEach((b) => b.addEventListener('click', () => setRole(b.dataset.role as 'brigadista' | 'coordinador')));
app.querySelectorAll<HTMLElement>('[data-nav]').forEach((b) => b.addEventListener('click', () => go(b.dataset.nav as Screen)));
document.getElementById('terrchip')!.addEventListener('click', () => go('inicio'));
subscribe((t) => { if (t === 'screen') render(); else if (t === 'shell') shell(); });
render();
