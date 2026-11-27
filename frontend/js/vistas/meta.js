/* Vista: Meta de campaña. La aritmética vive en js/meta.js y los supuestos en data/meta/parametros.json.
   Lo que el equipo cambia se guarda en el navegador (no se comparte entre usuarios). Solo agregados: sin datos personales. */
(function () {
  'use strict';
  const M = window.Meta;
  const K = { par: 'ce-meta-params', sec: 'ce-meta-part-sec', rival: 'ce-meta-rival' };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const fmt = (n, d = 0) => (n === null || n === undefined || Number.isNaN(n) ? '—' : Number(n).toLocaleString('es-MX', { maximumFractionDigits: d, minimumFractionDigits: d }));
  const mxn = (n) => (n === null || n === undefined ? '—' : '$' + fmt(n));
  const pct = (n, d = 1) => (n === null || n === undefined ? '—' : fmt(n * 100, d) + ' %');
  const leer = (k, def) => { try { const r = localStorage.getItem(k); return r === null ? def : JSON.parse(r); } catch (e) { return def; } };
  const guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento: no se guarda */ } };
  const demo = '<span class="dec-demo" title="Valor simulado o de demostración">DEMO</span>';

  let datos, base, escenarios, cambios, porSeccion, rival, nivel = 'estado', cfg;

  const parametros = () => M.aplicar(base, cambios);

  async function cargar() {
    const j = (f) => fetch(f).then((r) => { if (!r.ok) throw new Error(r.status + ' ' + f); return r.json(); });
    const [p, res, cat, enc, c] = await Promise.all([
      j('data/meta/parametros.json'), j('data/electoral/resultados_seccion_2024.json'), j('data/electoral/secciones_catalogo_2026.json'),
      j('data/electoral/encuestas_2026.json'), j('data/decision/campeche_config.json'),
    ]);
    cfg = c; base = p.parametros; escenarios = p.escenarios;
    datos = { resultados: res.secciones, catalogo: cat.secciones, encuesta: enc, bloque: c.bloque.valor, bloques: Object.keys(res.metadata.bloques) };
    cambios = leer(K.par, {}); porSeccion = leer(K.sec, {});
    rival = leer(K.rival, c.bloque_adverso.valor);
  }

  function pintarParametros() {
    const P = parametros();
    const fila = (k) => {
      const p = P[k], b = base[k], bool = typeof b.valor === 'boolean';
      const ctl = bool ? `<input type="checkbox" data-k="${k}" ${p.valor ? 'checked' : ''} aria-label="${esc(k)}">`
        : `<input type="number" step="any" data-k="${k}" value="${p.valor === null ? '' : esc(p.valor)}" placeholder="vacío" aria-label="${esc(k)}">`;
      return `<tr><td>${esc(ETQ[k])}</td><td>${ctl}</td><td>${esc(b.unidad || '')}</td><td>${esc(p.origen)}</td><td>${esc(b.nota || '')}</td></tr>`;
    };
    document.getElementById('meta-params').innerHTML = `<thead><tr><th>Parámetro</th><th>Valor</th><th>Unidad</th><th>Origen</th><th>Nota</th></tr></thead><tbody>${Object.keys(ETQ).map(fila).join('')}</tbody>`;
  }
  const ETQ = {
    lista_nominal: 'Lista nominal vigente', participacion_pct: 'Participación previa', participacion_2024: 'Usar participación 2024 por sección',
    margen_pp: 'Margen sobre el rival', sesgo_pp: 'Sesgo de Demoscopia (estimado)', rep_por_casilla: 'Representantes por casilla',
    pago_rep_min: 'Pago por representante (mínimo)', pago_rep_max: 'Pago por representante (máximo)',
    personas_estructura: 'Personas de estructura', pago_estructura: 'Pago de estructura', dias_estructura: 'Días de estructura',
    transporte_incluir: 'Incluir transporte del día de la elección', transporte_monto: 'Monto de transporte',
  };

  function pintarResultados() {
    const P = parametros();
    const r = M.calcular(datos, P, rival, porSeccion);
    const e = r.estado, enc = e.encuesta;
    const des = M.escenarios(datos, P, escenarios, rival, porSeccion);
    const sinHist = r.secciones.filter((s) => s.sinHistorico).length;
    const demoProp = cfg.bloque.origen === 'demo' ? demo : '';
    const T = e.transporte;
    const rep = e.rep_min === undefined ? '—' : `${mxn(e.rep_min)} a ${mxn(e.rep_max)}`;

    document.getElementById('meta-res').innerHTML = `
      ${r.avisos.map((a) => `<div class="dec-banner" role="status">${esc(a)}</div>`).join('')}
      <div class="dec-kpis">
        <div class="kpi-card"><div class="kpi-card__label"><span>Votantes esperados</span></div><div class="kpi-card__value">${fmt(e.esperados)}</div>
          <div class="kpi-card__sub">lista nominal ${fmt(e.lista)} × participación</div></div>
        <div class="kpi-card"><div class="kpi-card__label"><span>Meta de votos</span></div><div class="kpi-card__value">${fmt(e.meta)}</div>
          <div class="kpi-card__sub">rival ${esc(rival)} (${fmt(e.rival)}) + margen · ${pct(e.pctMeta)} de los votantes</div></div>
        <div class="kpi-card"><div class="kpi-card__label"><span>Brecha (solo estado) ${demoProp}</span></div><div class="kpi-card__value" style="color:var(--sev-alta);">${fmt(e.brecha)}</div>
          <div class="kpi-card__sub">meta − ${fmt(enc.votos)} votos de la encuesta corregida de ${esc(datos.bloque)}</div></div>
      </div>
      <div class="dec-banner" role="note">Una sola casa encuestadora (Demoscopia), con medición estatal: la brecha existe solo a nivel estado. Por sección, municipio y distrito no hay brecha. Corrección: ${fmt(enc.pct, 2)} % de la encuesta − sesgo ${fmt(enc.sesgo, 2)} pp (estimado: mezcla sesgo y cambio de opinión, porque se mide contra 2024) = ${fmt(enc.corregidaPct, 2)} %, aplicado a los votantes esperados.</div>

      <h3 class="panel__titulo">Costos</h3>
      <div class="panel"><div class="tabla-caja"><table class="tabla"><tbody>
        <tr><td>Representantes de casilla (${fmt(e.casillas)} casillas vigentes: secciones del catálogo 2026 con resultado 2024; en 2024 fueron 1,230)</td><td>${rep}</td></tr>
        <tr><td>Estructura de movilización: coordinadores, brigadistas, material y comunicación</td><td>${mxn(e.estructura)}</td></tr>
        <tr><td>Costo por voto a asegurar (métrica de resultado: estructura ÷ brecha)</td><td>${mxn(e.costoPorVoto)}</td></tr>
        <tr><td>Transporte el día de la elección (rubro aparte, ${T.incluido ? 'incluido' : 'apagado'})</td><td>${T.incluido ? mxn(T.monto) : '—'}</td></tr>
      </tbody></table></div><small class="dec-fuente">Los costos de representantes son un rango aproximado de la junta del 26/11. Los vacíos se llenan en la tabla de parámetros.</small></div>

      <h3 class="panel__titulo">Escenarios</h3>
      <div class="panel"><div class="tabla-caja"><table class="tabla"><thead><tr><th></th>${Object.keys(des).map((k) => `<th>${esc(k)}</th>`).join('')}</tr></thead><tbody>
        ${[['Participación', (k) => fmt(escenarioPart(k), 2) + ' %'], ['Votantes esperados', (k) => fmt(des[k].esperados)], ['Meta de votos', (k) => fmt(des[k].meta)], ['% meta', (k) => pct(des[k].pctMeta)], ['Brecha', (k) => fmt(des[k].brecha)]]
          .map(([l, f]) => `<tr><td>${l}</td>${Object.keys(des).map((k) => `<td>${f(k)}</td>`).join('')}</tr>`).join('')}
      </tbody></table></div><small class="dec-fuente">${Object.keys(escenarios).map((k) => esc(k) + ': ' + esc(escenarios[k].nota)).join(' · ')}</small></div>`;

    pintarNivel(r, sinHist);
  }
  const escenarioPart = (k) => { const c = escenarios[k].cambios; return c.participacion_pct !== undefined ? c.participacion_pct : parametros().participacion_pct.valor; };

  function pintarNivel(r, sinHist) {
    const filas = nivel === 'seccion' ? r.secciones : nivel === 'estado' ? [r.estado] : r[nivel];
    const sec = nivel === 'seccion';
    const nombre = (f) => (sec ? `Sección ${esc(f.seccion)} · ${esc(f.municipio)} · D${esc(f.distrito)}` : esc(f.nombre));
    document.getElementById('meta-nivel').innerHTML = `
      <thead><tr><th>${{ seccion: 'Sección', municipio: 'Municipio', distrito: 'Distrito local', estado: 'Estado' }[nivel]}</th><th>Lista nominal</th>${sec ? '<th>Participación %</th>' : ''}<th>Votantes esperados</th><th>Votos del rival</th><th>Meta</th><th>% meta</th><th>Casillas</th></tr></thead>
      <tbody>${filas.map((f) => `<tr><td>${nombre(f)}${f.sinHistorico ? ' <span class="dec-proxy-tag">sin histórico</span>' : ''}</td><td>${fmt(f.lista)}</td>
        ${sec ? `<td>${f.sinHistorico ? fmt(f.participacion * 100, 2) : `<input type="number" step="any" min="0" max="100" data-sec="${esc(f.seccion)}" value="${porSeccion[f.seccion] !== undefined ? esc(porSeccion[f.seccion]) : ''}" placeholder="${fmt(f.participacion * 100, 2)}" aria-label="Participación de la sección ${esc(f.seccion)}">`}</td>` : ''}
        <td>${fmt(f.esperados)}</td><td>${fmt(f.rival)}</td><td>${fmt(f.meta)}</td><td>${pct(f.pctMeta)}</td><td>${fmt(f.casillas)}</td></tr>`).join('')}</tbody>`;
    document.getElementById('meta-nota-nivel').textContent = sinHist
      ? `${sinHist} secciones del catálogo 2026 no tienen resultado 2024 ("sin histórico"): no hay lista nominal por sección para ellas, así que no suman en la meta. Su participación mostrada es la estatal.`
      : '';
  }

  function pintar() {
    const rivales = datos.bloques.map((b) => `<option value="${esc(b)}"${b === rival ? ' selected' : ''}>${esc(b)}</option>`).join('');
    document.getElementById('meta-contenido').innerHTML = `
      <div class="dec-form-fila">
        <label class="dec-campo"><span>Rival más fuerte ${cfg.bloque_adverso.origen === 'demo' ? demo : ''}</span><select id="m-rival">${rivales}</select></label>
        <label class="dec-campo"><span>Nivel de la tabla</span><select id="m-nivel">${[['estado', 'Estado'], ['distrito', 'Distrito local'], ['municipio', 'Municipio'], ['seccion', 'Sección']].map(([v, l]) => `<option value="${v}"${v === nivel ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
      </div>
      <div id="meta-res"></div>
      <h3 class="panel__titulo">Parámetros</h3>
      <div class="panel"><div class="tabla-caja"><table class="tabla" id="meta-params"></table></div>
        <button type="button" class="dec-btn" id="m-reset">Volver a los valores del archivo</button></div>
      <h3 class="panel__titulo">Detalle por nivel</h3>
      <div class="panel"><div class="tabla-caja"><table class="tabla" id="meta-nivel"></table></div><small class="dec-fuente" id="meta-nota-nivel"></small></div>
      <p class="dec-nota">Procedencia: lista nominal vigente (INE, 1 oct 2026), reparto por sección de los resultados 2024 (diputaciones locales, IEEC), participación de la gubernatura 2021, encuesta de Demoscopia. Votos del rival = votantes esperados × su proporción de votos válidos en 2024. Nada de esto es un pronóstico.</p>`;
    pintarParametros(); pintarResultados();

    const raiz = document.getElementById('meta-contenido');
    raiz.addEventListener('change', (ev) => {
      const t = ev.target;
      if (t.id === 'm-rival') { rival = t.value; guardar(K.rival, rival); pintarResultados(); }
      else if (t.id === 'm-nivel') { nivel = t.value; pintarResultados(); }
      else if (t.dataset.k) {
        cambios[t.dataset.k] = t.type === 'checkbox' ? t.checked : (t.value === '' ? null : Number(t.value));
        guardar(K.par, cambios); pintarResultados();
      } else if (t.dataset.sec) {
        if (t.value === '') delete porSeccion[t.dataset.sec]; else porSeccion[t.dataset.sec] = Number(t.value);
        guardar(K.sec, porSeccion); pintarResultados();
      }
    });
    document.getElementById('m-reset').addEventListener('click', () => { cambios = {}; porSeccion = {}; guardar(K.par, cambios); guardar(K.sec, porSeccion); pintarParametros(); pintarResultados(); });
  }

  document.addEventListener('DOMContentLoaded', () => {
    cargar().then(pintar).catch((err) => {
      console.error('meta:', err);
      document.getElementById('meta-contenido').innerHTML = '<p class="dec-nota">No se pudieron cargar los datos de Meta de campaña.</p>';
    });
  });
}());
