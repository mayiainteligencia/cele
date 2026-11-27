import { ALERT_RULE, K_MIN } from '../services/insightsService';
import { voicesService } from '../services/voicesService';
import { VOICES_CHANGED, bus } from '../state/events';

/** Página "Metodología y límites". Los umbrales salen de insightsService para que el texto nunca diga algo distinto al código. */
export function mountMethodology(root: HTMLElement): void {
  const r = ALERT_RULE;
  root.innerHTML = `
  <div class="container container--narrow page prose">
    <header class="section__head"><p class="eyebrow">Transparencia</p><h1 class="page-title">Metodología y límites</h1>
      <p class="lead">Cómo se convierte lo que escribe la gente en indicadores, qué no se puede concluir de ellos y cómo pedir el borrado.</p></header>

    <h2>Qué es esto</h2>
    <p>México Escucha recoge voces ciudadanas (quejas, proyectos, ideas y necesidades) ubicadas hasta el municipio. El panel de inteligencia social resume esas voces. Cada cifra sale de voces reales; los datos de ejemplo se muestran aparte, con una etiqueta, y no cuentan en ningún indicador.</p>

    <h2>Cómo se clasifica cada voz</h2>
    <p>Al enviarla, un clasificador estima cuatro datos: <strong>tema</strong> (agua, seguridad, salud, educación, transporte, medio ambiente, servicios, economía u otro), <strong>tipo</strong> (queja, proyecto, idea o necesidad), <strong>urgencia</strong> (baja, media o alta) y <strong>ODS</strong> relacionado (1 a 17).</p>
    <ul class="ticks ticks--yes">
      <li>Si la persona eligió tema y tipo en el formulario, se respeta su elección. Solo se estima lo que dejó en “otro”.</li>
      <li>La urgencia y el ODS siempre se estiman, con reglas de palabras clave (por ejemplo, “sin agua”, “semanas” o “riesgo” suben la urgencia).</li>
      <li>Cada voz guarda qué campos fueron automáticos y con qué método (hoy, <code>reglas-v1</code>).</li>
    </ul>
    <p>Estas reglas son simples y <strong>pueden equivocarse</strong>: no entienden ironía, negaciones ni textos largos, y no se han contrastado todavía con revisión humana. Más adelante se podrá usar un modelo de lenguaje, siempre con una auditoría de sesgos.</p>

    <h2>Cómo protegemos a las personas</h2>
    <ul class="ticks ticks--yes">
      <li>No se guarda dirección ni IP. La ubicación llega solo hasta municipio.</li>
      <li>El contacto es opcional, se guarda <strong>separado de la voz</strong> y nunca entra al análisis ni a las descargas.</li>
      <li>El panel solo muestra grupos de <strong>${K_MIN} o más voces</strong>. Si un territorio, tema o periodo tiene menos, se dice “pocas voces” y no se muestra la cifra.</li>
      <li>La descarga CSV contiene únicamente conteos agregados por estado o municipio y tema, nunca textos ni contactos.</li>
    </ul>

    <h2>Alertas tempranas</h2>
    <p>Se avisa cuando, en los últimos ${r.recentDays} días, un tema suma al menos ${r.minRecent} voces en un municipio, ${r.ratio} veces o más el promedio semanal de las ${r.baselineWeeks} semanas anteriores, y al menos ${r.minExtra} voces por encima de ese promedio. Una alerta es una razón para mirar con atención, no una conclusión: puede deberse a una campaña, a un solo grupo organizado o a que se difundió la herramienta en ese lugar.</p>

    <h2>Qué no se puede concluir</h2>
    <ul class="ticks ticks--no">
      <li>Que un porcentaje de la población tenga un problema. La muestra es autoseleccionada y no es representativa.</li>
      <li>Que un lugar con más voces tenga más problemas que otro con menos. Puede tener más participación o más acceso a internet.</li>
      <li>Que un lugar sin voces no tenga problemas.</li>
      <li>Que una voz sea verdadera. Todavía no se verifican reportes ni se detectan duplicados o falsos.</li>
      <li>Comparaciones por habitantes: aún no hay datos de población cargados, así que la métrica “por 100 mil habitantes” está desactivada.</li>
      <li>Tendencias con pocas voces: por eso se exigen ${K_MIN} como mínimo.</li>
    </ul>

    <h2>Cómo pedir el borrado</h2>
    <p>Hoy todo se guarda <strong>solo en tu navegador</strong>: nada sale de tu dispositivo. Puedes borrarlo ahora mismo con este botón (borra todas las voces y contactos guardados aquí).</p>
    <p><button class="btn" type="button" id="m-delete">Borrar mis voces guardadas en este navegador</button></p>
    <p class="form__status" id="m-status" role="status" aria-live="polite"></p>
    <p>Cuando las voces se guarden en un servidor, cada persona recibirá un código de su voz para pedir su borrado, y el canal de solicitud se publicará aquí antes de abrir al público.</p>
  </div>`;
  const status = root.querySelector<HTMLElement>('#m-status')!;
  root.querySelector('#m-delete')!.addEventListener('click', async () => {
    if (!window.confirm('Se borrarán todas las voces y contactos guardados en este navegador. ¿Continuar?')) return;
    await voicesService.deleteLocalData();
    bus.dispatchEvent(new Event(VOICES_CHANGED));
    status.textContent = 'Listo: se borraron las voces y contactos guardados en este navegador.';
  });
}
