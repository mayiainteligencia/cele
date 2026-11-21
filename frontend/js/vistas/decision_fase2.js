/* Vista: Centro de decisión, fase 2 — escenarios, intervenciones y tareas.
   · Los escenarios NO se calculan aquí: los corre el pipeline (backend/datalab/pipeline/build_escenarios.py) con semilla fija.
     Esta vista lee la última corrida guardada en la API de ceNetwork (o, sin API, el archivo que dejó el pipeline) y pide corridas nuevas.
   · Intervenciones, tareas y bitácora viven en la API de ceNetwork (Firestore si hay credenciales, JSON local si no), no en el navegador.
   · Solo datos agregados. El efecto esperado de una intervención es un supuesto del equipo: no hay valores por defecto. */

(function () {
  'use strict';

  const C = window.CentroDecision;
  const { esc, fmt, cuando, demoBadge, leer, guardar, usuario } = C;
  const KAPI = 'ce-decision-api';
  const ORDEN = ['adverso', 'base', 'optimista'];
  const NOMBRE_ESC = { adverso: 'Adverso', base: 'Base', optimista: 'Optimista' };
  const NOMBRE_PARAM = { participacion_delta_pp: 'Participación (pp sobre 2024)', retencion_pct: 'Retención (%)', conversion_pct: 'Conversión de persuadibles (%)' };
  const ESTADOS = ['planeada', 'en curso', 'completada', 'medida'];

  let corrida = null, escConfig = null, intervenciones = [], tareas = [], tipos = ['visita territorial', 'contenido', 'evento', 'respuesta a alerta'], bitacoraApi = [];
  let apiOk = false, errorApi = '', origenEscenarios = '';

  const conf = () => Object.assign({ url: 'http://localhost:8000', token: '' }, leer(KAPI, {}));

  async function api(ruta, op = {}) {
    const a = conf();
    const headers = { 'Content-Type': 'application/json', 'X-Usuario': usuario() };
    if (a.token) headers['X-API-Token'] = a.token;
    const r = await fetch(a.url.replace(/\/$/, '') + ruta, { method: op.metodo || 'GET', headers, body: op.cuerpo ? JSON.stringify(op.cuerpo) : undefined });
    if (!r.ok) {
      let d = 'Error HTTP ' + r.status;
      try { d = (await r.json()).detail || d; } catch (e) { /* mensaje por defecto */ }
      throw new Error(d);
    }
    return r.json();
  }
  const cuerpoConUsuario = (o) => Object.assign({ por: usuario() }, o);

  /* ───────── Carga ───────── */
  async function cargar() {
    try {
      const [e, i, t, b] = await Promise.all([api('/decision/escenarios'), api('/decision/intervenciones'), api('/decision/tareas'), api('/decision/bitacora?limite=60')]);
      apiOk = true; errorApi = '';
      corrida = e.corrida; corridaPor = e.por || ''; escConfig = e.config; intervenciones = i.items; tipos = i.tipos; tareas = t.items; bitacoraApi = b;
      origenEscenarios = corrida ? 'API de ceNetwork (última corrida guardada)' : '';
    } catch (err) {
      apiOk = false; errorApi = err.message || String(err);
      intervenciones = []; tareas = []; bitacoraApi = [];
      try {
        const [c, f] = await Promise.all([fetch('data/decision/escenarios.json').then((r) => (r.ok ? r.json() : null)), fetch('data/decision/escenarios_config.json').then((r) => r.json())]);
        corrida = c; escConfig = f; origenEscenarios = c ? 'Archivo que dejó el pipeline (la API no está disponible: solo lectura)' : '';
      } catch (e2) { corrida = null; }
    }
    pintar();
    C.repintarCiclo();
  }

  /* ───────── Ciclo: estado real de las etapas 4 y 5 ───────── */
  C.ajustarEtapa = (e) => {
    if (e.id === 'escenarios' && corrida) {
      const m = corrida.metadata;
      return Object.assign(e, { estado: 'en curso', nota: `${m.etiqueta}${m.demo ? ' · DEMO' : ''} · semilla ${m.semilla}, N ${fmt(m.n)}. No pasa a completada sin validación.`, fecha: m.fecha_corrida, por: (m.por || corridaPor) || 'Pipeline' });
    }
    if (e.id === 'ejecucion' && tareas.length) {
      const abiertas = tareas.filter((t) => t.estado === 'planeada' || t.estado === 'en curso').length;
      const solo = tareas.every((t) => t.demo);
      const ult = tareas.slice().sort((a, b) => (b.actualizada || '').localeCompare(a.actualizada || ''))[0];
      return Object.assign(e, { estado: abiertas ? 'en curso' : 'completada', nota: `${tareas.length} tareas (${abiertas} abiertas)${solo ? ' · solo ejemplos DEMO' : tareas.some((t) => t.demo) ? ' · incluye ejemplos DEMO' : ''}`, fecha: ult.actualizada, por: ult.por });
    }
    return e;
  };
  let corridaPor = '';

  /* ───────── Pintado ───────── */
  const badgeTipo = (m) => `${m.demo ? demoBadge() : ''}<span class="dec-sinvalidar" title="No hay resultados 2021 por sección para comparar el modelo contra una elección real">${esc(m.etiqueta)}</span>`;

  function pintarEscenarios() {
    const host = document.getElementById('dec-escenarios');
    if (!corrida) {
      host.innerHTML = `<div class="dec-vacio-caja">${apiOk ? 'Todavía no hay una corrida guardada. Pide una abajo.' : esc('No se pudo leer ninguna corrida. ' + errorApi)}</div>`;
      return;
    }
    const m = corrida.metadata;
    const cmd = `backend/datalab/venv/bin/python backend/datalab/pipeline/build_escenarios.py --semilla ${m.semilla} --n ${m.n}`;
    const tarjeta = (k) => {
      const e = corrida.escenarios[k], s = e.sin_intervenciones, c = e.con_intervenciones;
      const maxO = Math.max(1, ...e.sensibilidad.map((x) => x.oscilacion_votos));
      return `<article class="dec-esc dec-esc--${k}"><h3>${NOMBRE_ESC[k]}</h3>
        <dl><div><dt>Brecha media</dt><dd>${fmt(s.brecha.media)}</dd></div><div><dt>Intervalo 90 %</dt><dd>${fmt(s.intervalo_brecha_90[0])} a ${fmt(s.intervalo_brecha_90[1])}</dd></div>
        <div><dt>Probabilidad de cerrar la brecha</dt><dd>${fmt(100 * s.prob_cerrar_brecha, 1)} %</dd></div></dl>
        ${c ? `<p class="dec-con">Con intervenciones que tienen efecto declarado: brecha media <strong>${fmt(c.brecha.media)}</strong>, probabilidad ${fmt(100 * c.prob_cerrar_brecha, 1)} %</p>` : ''}
        <h4>Qué supuesto mueve más el resultado</h4>
        ${e.sensibilidad.map((x) => `<div class="dec-sens"><span>${esc(NOMBRE_PARAM[x.supuesto])}</span><div class="dec-barra"><i style="width:${100 * x.oscilacion_votos / maxO}%;background:var(--serie-1)"></i></div><b>${fmt(x.oscilacion_votos)} votos</b></div>`).join('')}
        <h4>Rangos usados [mín, moda, máx]</h4><ul class="dec-rangos">${Object.keys(NOMBRE_PARAM).map((p) => `<li>${esc(NOMBRE_PARAM[p])}: ${e.supuestos[p].map((v) => fmt(v, 1)).join(' · ')}</li>`).join('')}</ul>
        <h4>Municipios con más brecha (media)</h4><ol class="dec-top">${s.municipios.slice(0, 3).map((x) => `<li>${esc(x.nombre)}: ${fmt(x.brecha.media)} (cierra en ${fmt(100 * x.prob_cerrar_brecha, 1)} % de las corridas)</li>`).join('')}</ol></article>`;
    };
    const inc = corrida.intervenciones;
    host.innerHTML = `
      <div class="dec-meta-esc">${badgeTipo(m)}<span class="dec-nota-corta">${esc(m.nota)}</span></div>
      <p class="dec-fuente">${esc(m.fuente)} · corte ${esc(m.fecha_corte)} · corrida ${esc(cuando(m.fecha_corrida))} · semilla ${esc(m.semilla)} · N ${fmt(m.n)} · supuestos de la fase 1 v${esc(m.version_supuestos_fase1)} · supuestos de escenarios v${esc(m.version_supuestos_escenarios)} · ${esc(origenEscenarios)}</p>
      ${m.demo ? `<p class="dec-proxy">Resultado DEMO: usa valores de ejemplo (${esc(m.campos_demo.join(', '))}).</p>` : ''}
      <div class="dec-esc-grid">${ORDEN.map(tarjeta).join('')}</div>
      <p class="dec-fuente">Validación: ${esc(m.validacion.estado === 'validado' ? 'error medio ' + fmt(m.validacion.error_absoluto_medio_votos, 1) + ' votos por sección; error total ' + fmt(m.validacion.error_total_pct, 2) + ' %' : m.validacion.motivo)}</p>
      <p class="dec-fuente">Corrida sin ruido con los supuestos de la fase 1: base ${fmt(corrida.determinista.base)} · meta ${fmt(corrida.determinista.meta)} · brecha ${fmt(corrida.determinista.brecha)} (coincide con Meta y brecha).</p>
      ${inc.excluidas.length ? `<div class="dec-aviso"><strong>No entran al escenario:</strong> ${inc.excluidas.map((x) => esc(x.nombre || x.id)).join(', ')}. ${esc(inc.excluidas[0].motivo)}</div>` : ''}
      ${inc.incluidas.length ? `<p class="dec-fuente">Entran: ${inc.incluidas.map((x) => esc(x.nombre) + (x.demo ? ' (DEMO)' : '') + ` [${x.efecto_esperado_votos.map((v) => fmt(v)).join(' · ')} votos]`).join('; ')}</p>` : ''}
      <details class="dec-detalle"><summary>Cómo reproducir esta corrida</summary><p>Con la misma semilla y N se obtienen exactamente los mismos números (las intervenciones se sortean con su propio flujo). Desde la raíz del repositorio:</p><pre class="dec-cmd">${esc(cmd)}</pre>
        <p>La salida queda en <code>frontend/data/decision/escenarios.json</code>; compara el bloque <code>escenarios</code> (la fecha de corrida sí cambia).</p></details>`;
  }

  function pintarFormEscenarios() {
    const host = document.getElementById('dec-esc-form');
    if (!escConfig) { host.innerHTML = ''; return; }
    const fila = (k) => `<tr><th scope="row">${NOMBRE_ESC[k]} ${escConfig.escenarios[k].origen === 'demo' ? demoBadge() : ''}</th>${Object.keys(NOMBRE_PARAM).map((p) => `<td class="dec-trio">${[0, 1, 2].map((j) => `<input aria-label="${NOMBRE_ESC[k]} ${NOMBRE_PARAM[p]} ${['mínimo', 'moda', 'máximo'][j]}" type="number" step="any" data-esc="${k}.${p}.${j}" value="${esc(escConfig.escenarios[k][p][j])}">`).join('')}</td>`).join('')}</tr>`;
    host.innerHTML = `<p class="dec-nota">${esc(escConfig.nota || '')} Versión ${esc(escConfig.version)}.</p>
      <div class="tabla-caja"><table class="tabla"><thead><tr><th></th>${Object.keys(NOMBRE_PARAM).map((p) => `<th>${esc(NOMBRE_PARAM[p])}<br><small>mín · moda · máx</small></th>`).join('')}</tr></thead><tbody>${ORDEN.map(fila).join('')}</tbody></table></div>
      <div class="dec-form-fila"><label class="dec-campo"><span>N (corridas)</span><input id="e-n" type="number" min="100" max="200000" value="${esc(escConfig.n)}"></label>
        <label class="dec-campo"><span>Semilla</span><input id="e-semilla" type="number" value="${esc((corrida && corrida.metadata.semilla) || escConfig.semilla)}"></label></div>
      <div class="dec-acc"><button type="button" class="dec-btn" id="e-guardar" ${apiOk ? '' : 'disabled'}>Guardar supuestos (nueva versión)</button><button type="button" class="dec-btn dec-btn--prim" id="e-correr" ${apiOk ? '' : 'disabled'}>Pedir corrida nueva</button></div>
      <p class="dec-msg" id="e-msg" role="status">${apiOk ? '' : 'Sin conexión con la API de ceNetwork: solo lectura.'}</p>`;
    document.getElementById('e-guardar').addEventListener('click', guardarSupuestos);
    document.getElementById('e-correr').addEventListener('click', pedirCorrida);
  }
  const msgE = (t) => { const e = document.getElementById('e-msg'); if (e) e.textContent = t; };

  async function guardarSupuestos() {
    const nuevo = JSON.parse(JSON.stringify(escConfig));
    document.querySelectorAll('[data-esc]').forEach((i) => { const [k, p, j] = i.dataset.esc.split('.'); nuevo.escenarios[k][p][Number(j)] = Number(i.value); });
    nuevo.n = Number(document.getElementById('e-n').value);
    try { escConfig = await api('/decision/escenarios/config', { metodo: 'PUT', cuerpo: cuerpoConUsuario(nuevo) }); await cargar(); msgE('Supuestos guardados como versión ' + escConfig.version + '. La corrida mostrada sigue siendo la anterior hasta que pidas una nueva.'); }
    catch (e) { msgE(e.message); }
  }
  async function pedirCorrida() {
    msgE('Corriendo el pipeline…');
    document.getElementById('e-correr').disabled = true;
    try {
      const cfg = C.estado().almacen.vigente;
      const r = await api('/decision/escenarios/corridas', { metodo: 'POST', cuerpo: cuerpoConUsuario({ config: cfg, n: Number(document.getElementById('e-n').value), semilla: Number(document.getElementById('e-semilla').value) }) });
      r.metadata.por = usuario(); corridaPor = usuario();
      await cargar();
      msgE(`Corrida lista: semilla ${r.metadata.semilla}, N ${fmt(r.metadata.n)}.`);
    } catch (e) { msgE(e.message); }
    const b = document.getElementById('e-correr'); if (b) b.disabled = !apiOk;
  }

  /* ───────── Intervenciones ───────── */
  const nombreTerr = (t) => (t ? (t.nombre || t.clave || t.tipo) + ` (${t.tipo})` : 'sin territorio');
  function pintarIntervenciones() {
    const host = document.getElementById('dec-interv');
    host.innerHTML = intervenciones.length ? `<div class="tabla-caja"><table class="tabla"><thead><tr><th>Intervención</th><th>Tipo</th><th>Territorio</th><th class="num">Costo</th><th class="num">Presupuesto</th><th>Responsable</th><th>Fecha</th><th>Canal</th><th>Efecto esperado (votos)</th><th></th></tr></thead><tbody>${intervenciones.map((i) => {
      const ef = i.efecto_esperado_votos;
      return `<tr><td>${esc(i.nombre)} ${i.demo ? demoBadge() : ''}</td><td>${esc(i.tipo)}</td><td>${esc(nombreTerr(i.territorio))}</td><td class="num">${i.costo == null ? 'sin dato' : fmt(i.costo)}</td><td class="num">${i.presupuesto == null ? 'sin dato' : fmt(i.presupuesto)}</td>
        <td>${esc(i.responsable || 'sin dato')}</td><td>${esc(i.fecha || 'sin dato')}</td><td>${esc(i.canal || 'sin dato')}</td>
        <td>${ef ? `${fmt(ef.min)} · <strong>${fmt(ef.moda)}</strong> · ${fmt(ef.max)}` : '<span class="dec-sinefecto">Sin efecto: no entra al escenario</span>'}</td><td><button type="button" class="dec-btn dec-btn--chico" data-edit-interv="${esc(i.id)}">Editar</button></td></tr>`;
    }).join('')}</tbody></table></div>` : '<div class="dec-vacio-caja">Sin intervenciones. Crea una abajo o carga los ejemplos DEMO.</div>';
    host.querySelectorAll('[data-edit-interv]').forEach((b) => b.addEventListener('click', () => cargarEnForm(intervenciones.find((i) => i.id === b.dataset.editInterv))));
  }
  const muns = () => Object.values(C.estado().datos.municipios).sort((a, b) => a.nombre.localeCompare(b.nombre));
  function pintarFormInterv(prev) {
    const p = prev || {}, t = p.territorio || {}, ef = p.efecto_esperado_votos || {};
    const host = document.getElementById('dec-interv-form');
    host.innerHTML = `<h3 class="dec-h3">${prev ? 'Editar: ' + esc(p.nombre) : 'Nueva intervención'}</h3>
      <div class="dec-form-fila"><label class="dec-campo"><span>Nombre</span><input id="i-nombre" type="text" maxlength="120" value="${esc(p.nombre || '')}"></label>
        <label class="dec-campo"><span>Tipo</span><select id="i-tipo">${tipos.map((x) => `<option${x === p.tipo ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select></label>
        <label class="dec-campo"><span>Canal</span><input id="i-canal" type="text" value="${esc(p.canal || '')}" placeholder="campo, facebook, evento..."></label></div>
      <div class="dec-form-fila"><label class="dec-campo"><span>Territorio</span><select id="i-terr-tipo"><option value="estado"${t.tipo === 'estado' ? ' selected' : ''}>Estado</option><option value="municipio"${t.tipo === 'municipio' ? ' selected' : ''}>Municipio</option><option value="seccion"${t.tipo === 'seccion' ? ' selected' : ''}>Sección</option></select></label>
        <label class="dec-campo"><span>Municipio</span><select id="i-terr-mun"><option value="">-</option>${muns().map((m) => `<option value="${esc(m.cve_mun)}"${t.tipo === 'municipio' && t.clave === m.cve_mun ? ' selected' : ''}>${esc(m.nombre)}</option>`).join('')}</select></label>
        <label class="dec-campo"><span>Sección</span><input id="i-terr-sec" type="number" min="1" value="${t.tipo === 'seccion' ? esc(t.clave) : ''}"></label></div>
      <div class="dec-form-fila"><label class="dec-campo"><span>Costo</span><input id="i-costo" type="number" min="0" step="any" value="${p.costo ?? ''}"></label><label class="dec-campo"><span>Presupuesto</span><input id="i-presu" type="number" min="0" step="any" value="${p.presupuesto ?? ''}"></label>
        <label class="dec-campo"><span>Responsable</span><input id="i-resp" type="text" maxlength="60" value="${esc(p.responsable || '')}"></label><label class="dec-campo"><span>Fecha</span><input id="i-fecha" type="date" value="${esc(p.fecha || '')}"></label></div>
      <fieldset class="dec-efecto"><legend>Efecto esperado en votos (supuesto del equipo; vacío = no entra al escenario)</legend>
        <div class="dec-form-fila"><label class="dec-campo"><span>Mínimo</span><input id="i-emin" type="number" step="any" value="${ef.min ?? ''}"></label><label class="dec-campo"><span>Moda</span><input id="i-emoda" type="number" step="any" value="${ef.moda ?? ''}"></label><label class="dec-campo"><span>Máximo</span><input id="i-emax" type="number" step="any" value="${ef.max ?? ''}"></label></div></fieldset>
      <div class="dec-acc"><button type="button" class="dec-btn dec-btn--prim" id="i-guardar" ${apiOk ? '' : 'disabled'}>${prev ? 'Guardar cambios' : 'Crear intervención'}</button>${prev ? '<button type="button" class="dec-btn" id="i-cancelar">Cancelar edición</button>' : ''}</div><p class="dec-msg" id="i-msg" role="status"></p>`;
    document.getElementById('i-guardar').addEventListener('click', () => guardarInterv(prev));
    if (prev) document.getElementById('i-cancelar').addEventListener('click', () => pintarFormInterv(null));
  }
  const cargarEnForm = (i) => { pintarFormInterv(i); document.getElementById('dec-interv-form').scrollIntoView({ block: 'nearest' }); };
  const num = (id) => { const v = document.getElementById(id).value; return v === '' ? null : Number(v); };
  async function guardarInterv(prev) {
    const tt = document.getElementById('i-terr-tipo').value;
    const clave = tt === 'municipio' ? document.getElementById('i-terr-mun').value : tt === 'seccion' ? document.getElementById('i-terr-sec').value : '04';
    const nombre = tt === 'municipio' ? (muns().find((m) => m.cve_mun === clave) || {}).nombre : tt === 'seccion' ? 'Sección ' + clave : 'Campeche';
    const moda = num('i-emoda');
    const cuerpo = cuerpoConUsuario({
      nombre: document.getElementById('i-nombre').value, tipo: document.getElementById('i-tipo').value, canal: document.getElementById('i-canal').value || null,
      territorio: clave ? { tipo: tt, clave, nombre } : null, costo: num('i-costo'), presupuesto: num('i-presu'), responsable: document.getElementById('i-resp').value || null, fecha: document.getElementById('i-fecha').value || null,
      efecto_esperado_votos: moda === null ? null : { min: num('i-emin'), moda, max: num('i-emax') },
    });
    try {
      await (prev ? api('/decision/intervenciones/' + prev.id, { metodo: 'PUT', cuerpo }) : api('/decision/intervenciones', { metodo: 'POST', cuerpo }));
      await cargar(); pintarFormInterv(null);
      document.getElementById('i-msg').textContent = 'Guardado. Pide una corrida nueva para que entre al escenario (si tiene efecto declarado).';
    } catch (e) { document.getElementById('i-msg').textContent = e.message; }
  }

  /* ───────── Tareas ───────── */
  const origenTxt = (o) => (o.tipo === 'alerta' ? `Alerta de ceNetwork: ${o.titulo || ''}` : o.tipo === 'oportunidad' ? `Oportunidad del mapa (${o.proxy || 'proxy'}, puntaje ${fmt(o.puntaje, 1)})` : o.tipo === 'demo' ? 'Ejemplo' : 'Manual');
  function pintarTareas() {
    const host = document.getElementById('dec-tareas');
    host.innerHTML = tareas.length ? `<div class="tabla-caja"><table class="tabla"><thead><tr><th>Tarea</th><th>Origen</th><th>Territorio</th><th>Responsable</th><th>Estado</th><th>Actualizada</th></tr></thead><tbody>${tareas.map((t) => `<tr>
      <td>${esc(t.titulo)} ${t.demo ? demoBadge() : ''}</td><td>${esc(origenTxt(t.origen || {}))}</td><td>${esc(nombreTerr(t.territorio))}</td><td>${esc(t.responsable || 'sin dato')}</td>
      <td><select class="dec-estado-sel" data-tarea="${esc(t.id)}" aria-label="Estado de ${esc(t.titulo)}" ${apiOk ? '' : 'disabled'}>${ESTADOS.map((e) => `<option${e === t.estado ? ' selected' : ''}>${e}</option>`).join('')}</select></td>
      <td>${esc(cuando(t.actualizada))} · ${esc(t.por)}</td></tr>`).join('')}</tbody></table></div>` : '<div class="dec-vacio-caja">Sin tareas. Crea una desde una oportunidad del mapa, desde una alerta de ceNetwork o carga los ejemplos DEMO.</div>';
    host.querySelectorAll('[data-tarea]').forEach((s) => s.addEventListener('change', async () => {
      try { await api('/decision/tareas/' + s.dataset.tarea, { metodo: 'PUT', cuerpo: cuerpoConUsuario({ estado: s.value }) }); await cargar(); } catch (e) { alert(e.message); }
    }));
    document.getElementById('dec-bit-api').innerHTML = bitacoraApi.length ? bitacoraApi.slice(0, 30).map((b) => `<li><time>${esc(cuando(b.fecha))}</time> <strong>${esc(b.por)}</strong> ${esc(b.accion)} ${esc(b.entidad)} ${b.campo ? `<code>${esc(b.campo)}</code>` : ''}${b.antes != null || b.despues != null ? ` de ${esc(JSON.stringify(b.antes))} a ${esc(JSON.stringify(b.despues))}` : ''} ${b.demo ? demoBadge() : ''}</li>`).join('') : '<li class="dec-vacio">Aún no hay movimientos.</li>';
  }

  function pintarConexion() {
    const a = conf();
    document.getElementById('dec-conexion').innerHTML = apiOk ? `<span class="dec-ok">Conectado a la API de ceNetwork (${esc(a.url)})</span>`
      : `<div class="dec-aviso"><strong>Sin conexión con la API de ceNetwork.</strong> ${esc(errorApi)} Las intervenciones y tareas viven allí: levanta el backend (<code>cd ceNetwork/backend && uvicorn main:app --port 8000</code>) y añade el origen de esta página a <code>CORS_ORIGINS</code>.
        <div class="dec-form-fila"><label class="dec-campo"><span>URL de la API</span><input id="c-url" value="${esc(a.url)}"></label><label class="dec-campo"><span>Token (API_TOKEN, si lo usas)</span><input id="c-token" type="password" value="${esc(a.token)}"></label><button type="button" class="dec-btn" id="c-guardar">Reconectar</button></div></div>`;
    const b = document.getElementById('c-guardar');
    if (b) b.addEventListener('click', () => { guardar(KAPI, { url: document.getElementById('c-url').value.trim(), token: document.getElementById('c-token').value }); cargar(); });
    document.getElementById('dec-demo-acc').innerHTML = `<button type="button" class="dec-btn" id="d-sembrar" ${apiOk ? '' : 'disabled'}>Cargar ejemplos DEMO</button><button type="button" class="dec-btn" id="d-quitar" ${apiOk ? '' : 'disabled'}>Quitar ejemplos DEMO</button>`;
    document.getElementById('d-sembrar').addEventListener('click', async () => { try { await api('/decision/demo', { metodo: 'POST', cuerpo: cuerpoConUsuario({}) }); await cargar(); } catch (e) { alert(e.message); } });
    document.getElementById('d-quitar').addEventListener('click', async () => { try { await api('/decision/demo', { metodo: 'DELETE' }); await cargar(); } catch (e) { alert(e.message); } });
  }

  function pintar() {
    if (!document.getElementById('dec-escenarios') || !C.estado().datos) return;   // los municipios del formulario salen de los datos de la fase 1
    pintarConexion(); pintarEscenarios(); pintarFormEscenarios(); pintarIntervenciones();
    if (!document.getElementById('i-nombre')) pintarFormInterv(null);
    pintarTareas();
  }

  /* Crear tarea desde una oportunidad del mapa (un clic) */
  document.addEventListener('click', async (ev) => {
    const b = ev.target.closest('[data-tarea-sec]');
    if (!b) return;
    const f = C.estado().res.secciones.find((x) => x.seccion === b.dataset.tareaSec);
    if (!f) return;
    b.disabled = true;
    try {
      const t = await api('/decision/tareas', { metodo: 'POST', cuerpo: cuerpoConUsuario({ origen: { tipo: 'oportunidad' }, territorio: { tipo: 'seccion', clave: f.seccion, nombre: `Sección ${f.seccion}${f.municipio ? ' · ' + f.municipio : ''}` }, puntaje: f.oportunidad.puntaje, brecha: f.brecha }) });
      b.textContent = t.existente ? 'Ya existe' : 'Tarea creada';
      await cargar();
    } catch (e) { b.disabled = false; b.title = e.message; b.textContent = 'Sin API'; }
  });

  C.alRefrescar = (C.alRefrescar || []).concat([pintar]);
  document.addEventListener('DOMContentLoaded', cargar);
}());
