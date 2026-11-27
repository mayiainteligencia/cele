import { CATEGORIES, VOICE_TYPES, categoryLabel, sdgLabel, typeLabel, urgencyLabel } from '../data/catalogs';
import { municipalitiesList, statesList } from '../data/geo';
import { location } from '../state/location';
import { VOICES_CHANGED, bus } from '../state/events';
import { voicesService } from '../services/voicesService';
import type { VoiceCategory, VoiceInput, VoiceType } from '../types';
import { icon } from './icons';
import { bindPlaceSelects } from './placeSelects';

type Field = 'type' | 'stateId' | 'municipalityId' | 'category' | 'title' | 'description' | 'contact' | 'consent';
const LABEL: Record<Field, string> = { type: 'Tipo de voz', stateId: 'Estado', municipalityId: 'Municipio', category: 'Categoría', title: 'Título', description: 'Descripción', contact: 'Contacto', consent: 'Aviso de privacidad' };
const TITLE_MIN = 5, TITLE_MAX = 100, DESC_MIN = 20, DESC_MAX = 1000;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const digits = (s: string) => s.replace(/\D/g, '').length;

export function mountVoiceForm(root: HTMLElement): void {
  root.innerHTML = `
    <form class="form" id="voice-form" novalidate aria-labelledby="form-title">
      <div class="form__summary" id="form-summary" role="alert" tabindex="-1" hidden></div>

      <fieldset class="field" id="f-type" aria-describedby="e-type">
        <legend class="field__label">Qué quieres compartir <span class="req" aria-hidden="true">*</span></legend>
        <div class="choices" role="radiogroup">
          ${VOICE_TYPES.map((t) => `<label class="choice"><input type="radio" name="type" value="${t.id}" required><span class="choice__box">${icon(t.id, 22)}<span class="choice__text"><strong>${t.label}</strong><small>${t.hint}</small></span></span></label>`).join('')}
        </div>
        <p class="field__error" id="e-type" hidden></p>
      </fieldset>

      <div class="form__row">
        <div class="field"><label class="field__label" for="f-state">Estado <span class="req" aria-hidden="true">*</span></label><select id="f-state" name="stateId" required aria-describedby="e-stateId"></select><p class="field__error" id="e-stateId" hidden></p></div>
        <div class="field"><label class="field__label" for="f-mun">Municipio <span class="req" aria-hidden="true">*</span></label><select id="f-mun" name="municipalityId" required aria-describedby="e-municipalityId" disabled></select><p class="field__error" id="e-municipalityId" hidden></p></div>
      </div>
      <p class="field__hint form__place-hint">Puedes elegir el lugar en el mapa de arriba o en estas listas. Solo pedimos estado y municipio, nunca tu dirección.</p>

      <div class="field"><label class="field__label" for="f-cat">Categoría <span class="req" aria-hidden="true">*</span></label>
        <select id="f-cat" name="category" required aria-describedby="e-category"><option value="">Elige una categoría</option>${CATEGORIES.map((c) => `<option value="${c.id}">${c.label}</option>`).join('')}</select><p class="field__error" id="e-category" hidden></p></div>

      <div class="field"><label class="field__label" for="f-title">Título <span class="req" aria-hidden="true">*</span></label>
        <input id="f-title" name="title" type="text" maxlength="${TITLE_MAX}" autocomplete="off" required aria-describedby="h-title e-title" placeholder="Por ejemplo: Falta de agua en mi colonia">
        <p class="field__hint" id="h-title"><span id="c-title">0</span> de ${TITLE_MAX} caracteres</p><p class="field__error" id="e-title" hidden></p></div>

      <div class="field"><label class="field__label" for="f-desc">Cuéntanos más <span class="req" aria-hidden="true">*</span></label>
        <textarea id="f-desc" name="description" rows="6" maxlength="${DESC_MAX}" required aria-describedby="h-desc e-description" placeholder="Qué pasa, desde cuándo y a quién afecta. No incluyas datos personales de otras personas."></textarea>
        <p class="field__hint" id="h-desc"><span id="c-desc">0</span> de ${DESC_MAX} caracteres (mínimo ${DESC_MIN})</p><p class="field__error" id="e-description" hidden></p></div>

      <div class="field"><label class="field__label" for="f-contact">Nombre o contacto <span class="opt">(opcional)</span></label>
        <input id="f-contact" name="contact" type="text" maxlength="120" autocomplete="off" aria-describedby="h-contact e-contact">
        <p class="field__hint" id="h-contact">Déjalo vacío para participar de forma anónima. Si lo escribes, se guarda aparte de tu voz y no se muestra ni se usa en ningún análisis.</p><p class="field__error" id="e-contact" hidden></p></div>

      <div class="field field--consent">
        <label class="check"><input type="checkbox" id="f-consent" name="consent" required aria-describedby="e-consent"><span>He leído el aviso de privacidad y acepto que mi voz se guarde con su ubicación hasta municipio.</span></label>
        <p class="field__hint">Aviso breve: no guardamos tu dirección ni tu IP. Tu voz aparece sin tu nombre. <a href="#privacidad">Ver todo el aviso</a></p>
        <p class="field__error" id="e-consent" hidden></p>
      </div>

      <div class="form__actions"><button class="btn btn--primary btn--lg" type="submit" id="f-submit"><span class="btn__label">Enviar mi voz</span></button><p class="form__status" id="form-status" role="status" aria-live="polite"></p></div>
    </form>
    <div class="success" id="form-success" hidden tabindex="-1"></div>`;

  const $ = <T extends HTMLElement>(id: string) => root.querySelector<T>(`#${id}`)!;
  const form = $<HTMLFormElement>('voice-form'), summary = $('form-summary'), status = $('form-status'), submit = $<HTMLButtonElement>('f-submit'), success = $('form-success');
  const stateEl = $<HTMLSelectElement>('f-state'), munEl = $<HTMLSelectElement>('f-mun'), catEl = $<HTMLSelectElement>('f-cat');
  const titleEl = $<HTMLInputElement>('f-title'), descEl = $<HTMLTextAreaElement>('f-desc'), contactEl = $<HTMLInputElement>('f-contact'), consentEl = $<HTMLInputElement>('f-consent');
  void bindPlaceSelects(stateEl, munEl);

  const typeValue = (): string => form.querySelector<HTMLInputElement>('input[name="type"]:checked')?.value ?? '';
  const values = () => ({ type: typeValue(), stateId: stateEl.value, municipalityId: munEl.value, category: catEl.value, title: titleEl.value.trim(), description: descEl.value.trim(), contact: contactEl.value.trim(), consent: consentEl.checked });

  function validate(field: Field): string {
    const v = values();
    switch (field) {
      case 'type': return v.type ? '' : 'Elige qué quieres compartir.';
      case 'stateId': return v.stateId ? '' : 'Elige tu estado.';
      case 'municipalityId': return v.municipalityId ? '' : 'Elige tu municipio.';
      case 'category': return v.category ? '' : 'Elige una categoría.';
      case 'title': return v.title.length >= TITLE_MIN ? '' : `Escribe un título de al menos ${TITLE_MIN} caracteres.`;
      case 'description': return v.description.length >= DESC_MIN ? '' : `Cuéntanos un poco más: faltan ${DESC_MIN - v.description.length} caracteres como mínimo.`;
      case 'contact': return !v.contact || EMAIL.test(v.contact) || digits(v.contact) >= 8 || /^[\p{L} .'-]{2,}$/u.test(v.contact) ? '' : 'Escribe un correo, un teléfono o un nombre. Puedes dejarlo vacío.';
      case 'consent': return v.consent ? '' : 'Para enviar necesitas aceptar el aviso de privacidad.';
    }
  }
  const control = (f: Field): HTMLElement => (f === 'type' ? $('f-type') : f === 'stateId' ? stateEl : f === 'municipalityId' ? munEl : f === 'category' ? catEl : f === 'title' ? titleEl : f === 'description' ? descEl : f === 'contact' ? contactEl : consentEl);
  function show(f: Field, msg: string): void {
    const err = $(`e-${f === 'consent' ? 'consent' : f}`);
    err.textContent = msg; err.hidden = !msg;
    const c = control(f);
    if (f === 'type') c.querySelectorAll('input').forEach((i) => (msg ? i.setAttribute('aria-invalid', 'true') : i.removeAttribute('aria-invalid')));
    else if (msg) c.setAttribute('aria-invalid', 'true'); else c.removeAttribute('aria-invalid');
  }
  const ORDER: Field[] = ['type', 'stateId', 'municipalityId', 'category', 'title', 'description', 'contact', 'consent'];

  // Validación al salir de cada campo y limpieza del error al corregir
  ([['stateId', stateEl], ['municipalityId', munEl], ['category', catEl], ['title', titleEl], ['description', descEl], ['contact', contactEl]] as [Field, HTMLElement][]).forEach(([f, el]) => {
    el.addEventListener('blur', () => { if ((el as HTMLInputElement).value !== '' || f === 'stateId' || f === 'municipalityId' || f === 'category') show(f, validate(f)); });
    el.addEventListener('input', () => { if (!$(`e-${f}`).hidden) show(f, validate(f)); });
    el.addEventListener('change', () => { if (!$(`e-${f}`).hidden) show(f, validate(f)); });
  });
  form.querySelectorAll('input[name="type"]').forEach((i) => i.addEventListener('change', () => show('type', '')));
  consentEl.addEventListener('change', () => { if (!$('e-consent').hidden) show('consent', validate('consent')); });
  titleEl.addEventListener('input', () => { $('c-title').textContent = String(titleEl.value.length); });
  descEl.addEventListener('input', () => { $('c-desc').textContent = String(descEl.value.length); });

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    status.textContent = '';
    const errors = ORDER.map((f) => [f, validate(f)] as [Field, string]);
    errors.forEach(([f, m]) => show(f, m));
    const bad = errors.filter(([, m]) => m);
    if (bad.length) {
      summary.hidden = false;
      summary.className = 'form__summary';
      summary.innerHTML = `<strong>Revisa ${bad.length === 1 ? 'este campo' : `estos ${bad.length} campos`} antes de enviar:</strong><ul>${bad.map(([f, m]) => `<li><a href="#" data-focus="${f}">${LABEL[f]}</a>: ${m}</li>`).join('')}</ul>`;
      summary.focus();
      summary.querySelectorAll<HTMLAnchorElement>('[data-focus]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); const c = control(a.dataset.focus as Field); (c.querySelector('input') ?? c).focus(); }));
      return;
    }
    summary.hidden = true;
    const v = values();
    const input: VoiceInput = { type: v.type as VoiceType, category: v.category as VoiceCategory, stateId: v.stateId, municipalityId: v.municipalityId, title: v.title, description: v.description, ...(v.contact ? { contact: v.contact } : {}) };
    submit.disabled = true; submit.setAttribute('aria-busy', 'true');
    submit.querySelector('.btn__label')!.textContent = 'Enviando…';
    status.textContent = 'Enviando tu voz…';
    try {
      const saved = await voicesService.create(input);
      const [states, muns] = await Promise.all([statesList(), municipalitiesList(saved.stateId)]);
      const place = `${muns.find((m) => m.id === saved.municipalityId)?.name ?? ''}, ${states.find((s) => s.id === saved.stateId)?.name ?? ''}`;
      bus.dispatchEvent(new Event(VOICES_CHANGED));
      form.hidden = true;
      success.hidden = false;
      success.innerHTML = `<div class="success__mark">${icon('check', 28)}</div><h3 class="success__title">Gracias. Tu voz quedó registrada.</h3>
        <p>${typeLabel(saved.type)} sobre ${categoryLabel(saved.category).toLowerCase()} en ${place}.</p><p class="success__quote">“${escapeHtml(saved.title)}”</p>
        <p class="field__hint">Aparece en el muro de voces sin tu nombre ni tu contacto.${saved.analysis ? ` Para el análisis agregado se estimó automáticamente: urgencia ${urgencyLabel(saved.analysis.urgency).toLowerCase()} y ${sdgLabel(saved.analysis.sdg)}. Puede equivocarse.` : ''} <a href="#/metodologia">Cómo se clasifica</a></p>
        <div class="form__actions"><a class="btn btn--primary" href="#voces" id="s-wall">Ver el muro de voces ${icon('arrow', 18)}</a><button class="btn" type="button" id="s-again">Compartir otra voz</button></div>`;
      success.focus();
      success.querySelector('#s-again')!.addEventListener('click', () => { form.reset(); location.reset(); $('c-title').textContent = '0'; $('c-desc').textContent = '0'; success.hidden = true; form.hidden = false; status.textContent = ''; (form.querySelector('input') as HTMLElement).focus(); });
    } catch (e) {
      summary.hidden = false;
      summary.className = 'form__summary form__summary--error';
      summary.innerHTML = `<strong>No pudimos enviar tu voz.</strong> ${escapeHtml(e instanceof Error ? e.message : 'Intenta de nuevo en un momento.')} Tus datos siguen aquí: puedes volver a intentar.`;
      summary.focus();
      status.textContent = '';
    } finally {
      submit.disabled = false; submit.removeAttribute('aria-busy');
      submit.querySelector('.btn__label')!.textContent = 'Enviar mi voz';
    }
  });
}

const escapeHtml = (s: string): string => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
