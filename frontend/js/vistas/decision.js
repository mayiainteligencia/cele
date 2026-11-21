/* Vista: Centro de decisión (fase 1: meta y brecha, oportunidades, segmentos, tablero del ciclo).
   La aritmética vive en js/decision.js. Aquí solo se carga, se pinta y se guarda lo que el equipo cambia.
   Persistencia: localStorage del navegador (supuestos versionados, bitácora, estado de etapas). No se comparte entre usuarios.
   Solo datos agregados (sección, municipio): no hay datos personales en ninguna parte de este módulo. */

(function () {
  'use strict';

  const D = window.Decision;
  const P = window.Procedencia;
  const K = { cfg: 'ce-decision-config', bit: 'ce-decision-bitacora', et: 'ce-decision-etapas', usr: 'ce-decision-usuario' };
  const RUTA = 'data/electoral/';
  const NOTA_GOBERNANZA = 'Las simulaciones y proyecciones de este módulo son escenarios, no pronósticos. Verifica los topes de gasto y la normativa electoral vigente antes de ejecutar cualquier acción. Solo se usan datos agregados por sección, distrito o municipio: ningún dato personal.';

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const fmt = (n, d = 0) => (n === null || n === undefined || Number.isNaN(n) ? 'sin dato' : Number(n).toLocaleString('es-MX', { maximumFractionDigits: d, minimumFractionDigits: d }));
  const leer = (k, def) => { try { const r = localStorage.getItem(k); return r === null ? def : JSON.parse(r); } catch (e) { return def; } };
  const guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento: la sesión sigue, no se guarda */ } };
  const ahora = () => new Date().toISOString();
  const cuando = (iso) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? 'sin fecha' : d.toLocaleString('es-MX', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }); };
  const demoBadge = (txt) => `<span class="dec-demo" title="Dato simulado o valor de demostración: no es una decisión del equipo ni una cifra de fuente">${txt || 'DEMO'}</span>`;

  let datos = null;       // resultados 2024 + catálogo INE
  let distribuida = null; // configuración que viene con el módulo
  let almacen = null;     // { vigente, versiones }
  let res = null;         // resultado del motor
  let mapa = null, capa = null;

  const usuario = () => (leer(K.usr, '') || '').trim() || 'Sin nombre';

  function cargarAlmacen() {
    const g = leer(K.cfg, null);
    almacen = g && g.vigente ? g : { vigente: JSON.parse(JSON.stringify(distribuida)), versiones: [{ version: distribuida.version, fecha: null, por: 'Configuración distribuida con el módulo', cambios: [] }] };
  }

  function bitacora(entradas) {
    const b = leer(K.bit, []);
    entradas.forEach((e) => b.unshift(Object.assign({ fecha: ahora(), por: usuario() }, e)));
    guardar(K.bit, b.slice(0, 200));
  }

  function recalcular() {
    res = D.calcular(datos, almacen.vigente);
  }

  /* ───────── Ciclo de seis etapas ───────── */
  function etapas() {
    const v = almacen.versiones[0];
    const meta = almacen.vigente.meta;
    const f = datos.fuentes.resultados;
    const hecho = (id) => leer(K.et, {})[id];
    return [
      { id: 'meta', n: 1, titulo: 'Meta y brecha', estado: res.errores && res.errores.length ? 'sin datos' : (res.demo ? 'en curso' : 'completada'),
        nota: res.demo ? 'Meta o bloque en DEMO: falta que el equipo los defina.' : 'Meta definida por el equipo.', fecha: v.fecha, por: v.por },
      { id: 'base', n: 2, titulo: 'Línea base', estado: 'completada', nota: `${f.nombre}, ${res.secciones.length} secciones.`, fecha: f.fecha_corte, por: 'Pipeline del proyecto' },
      { id: 'oportunidades', n: 3, titulo: 'Oportunidades', estado: 'en curso', nota: 'Puntaje proxy. Sin encuesta no pasa a completada.', fecha: (hecho('oportunidades') || {}).fecha || v.fecha, por: (hecho('oportunidades') || {}).por || v.por },
      { id: 'escenarios', n: 4, titulo: 'Escenarios', estado: 'sin datos', nota: 'Sin corrida guardada. Pide una corrida al pipeline.', fecha: null, por: null },
      { id: 'ejecucion', n: 5, titulo: 'Ejecución', estado: 'sin datos', nota: 'Sin tareas todavía.', fecha: null, por: null },
      { id: 'medicion', n: 6, titulo: 'Medición', estado: 'sin datos', nota: 'Fase 3: antes y después con testigos.', fecha: null, por: null },
    ].map((e) => (window.CentroDecision && window.CentroDecision.ajustarEtapa ? window.CentroDecision.ajustarEtapa(e) : e));
  }

  function pintarCiclo() {
    document.getElementById('dec-ciclo').innerHTML = etapas().map((e) => `<li class="dec-etapa dec-etapa--${e.estado.replace(' ', '-')}">
      <span class="dec-etapa__n">${e.n}</span><div><strong>${esc(e.titulo)}</strong>
      <span class="dec-estado">${esc(e.estado)}</span>
      <small>${esc(e.nota)}</small><small>${e.fecha ? `Actualizado ${esc(/^\d{4}-\d{2}$/.test(e.fecha) ? 'corte ' + e.fecha : cuando(e.fecha))}` : 'Sin actualización'}${e.por ? ` · ${esc(e.por)}` : ''}</small></div></li>`).join('');
  }

  /* ───────── Cabecera, metas y KPIs ───────── */
  function pie(f) {
    return `<small class="dec-fuente">${esc(f.nombre)} · corte ${esc(f.fecha_corte)}</small>`;
  }
  function pintarKpis() {
    const t = res.total, c = res.config, fr = datos.fuentes.resultados, cat = datos.fuentes.catalogo;
    const metaTxt = c.meta.tipo === 'votos' ? `${fmt(t.meta)} votos` : `${fmt(c.meta.valor, 1)} % de válidos`;
    const origenMeta = almacen.vigente.meta.origen;
    document.getElementById('dec-kpis').innerHTML = `
      <div class="kpi-card"><div class="kpi-card__label"><span>Meta ${origenMeta === 'demo' ? demoBadge() : ''}</span></div><div class="kpi-card__value">${fmt(t.meta)}</div>
        <div class="kpi-card__sub">votos · ${esc(metaTxt)} · origen: ${esc(origenMeta)}</div><small class="dec-fuente">Supuestos v${esc(almacen.vigente.version)} · ${almacen.versiones[0].fecha ? esc(cuando(almacen.versiones[0].fecha)) : 'configuración distribuida con el módulo'}</small></div>
      <div class="kpi-card"><div class="kpi-card__label"><span>Base proyectada ${P ? P.badge('calculo') : ''}</span></div><div class="kpi-card__value">${fmt(t.base)}</div>
        <div class="kpi-card__sub">votos de ${esc(c.bloque)} · retención ${fmt(c.retencion_pct, 0)} % · participación ${c.participacion_esperada_pct == null ? 'de 2024' : fmt(c.participacion_esperada_pct, 1) + ' %'}</div>${pie(fr)}</div>
      <div class="kpi-card"><div class="kpi-card__label"><span>Brecha total ${res.demo ? demoBadge() : ''}</span></div><div class="kpi-card__value" style="color:var(--sev-alta);">${fmt(t.brecha)}</div>
        <div class="kpi-card__sub">votos = meta - base · secciones sin dato excluidas: ${fmt(res.sin_dato.length)}</div><small class="dec-fuente">${esc(cat ? cat.nombre : '')} ${cat ? '· corte ' + esc(cat.fecha_corte) : ''}</small></div>`;
    document.getElementById('dec-demo-banner').hidden = !res.demo;
    document.getElementById('dec-demo-banner').innerHTML = res.demo ? `${demoBadge()} Este escenario usa valores de demostración (${esc(res.camposDemo.join(', '))}). Los resultados históricos de 2024 son datos reales; la meta y el bloque no son una decisión del equipo hasta que se editen y se guarden.` : '';
  }

  /* ───────── Mapa y tabla municipal ───────── */
  const ESCALA = ['--escala-1', '--escala-2', '--escala-3', '--escala-4', '--escala-5', '--escala-6'];
  function color(frac) {
    const v = ESCALA[Math.max(0, Math.min(5, Math.floor(frac * 6)))];
    return getComputedStyle(document.documentElement).getPropertyValue(v).trim() || '#a1308f';
  }
  function pintarMapa(geo) {
    const porCve = {};
    res.municipios.forEach((m) => { porCve[m.cve_mun] = m; });
    const max = Math.max(1, ...res.municipios.map((m) => Math.max(0, m.brecha)));
    if (!mapa) {
      mapa = L.map('dec-mapa', { zoomControl: true, attributionControl: false, scrollWheelZoom: false });
    }
    if (capa) mapa.removeLayer(capa);
    capa = L.geoJSON(geo, {
      style: (f) => { const m = porCve[f.properties.cve_mun]; return { color: '#0b1020', weight: 1, fillOpacity: 0.9, fillColor: m ? color(Math.max(0, m.brecha) / max) : '#4a5568' }; },
      onEachFeature: (f, l) => {
        const m = porCve[f.properties.cve_mun];
        l.bindTooltip(m ? `<strong>${esc(m.nombre)}</strong><br>Brecha: ${fmt(m.brecha)} votos<br>Base: ${fmt(m.base)} · Meta: ${fmt(m.meta)}${res.demo ? '<br>DEMO' : ''}` : esc(f.properties.nombre) + ': sin dato');
      },
    }).addTo(mapa);
    mapa.fitBounds(capa.getBounds(), { padding: [10, 10] });
    document.getElementById('dec-escala').innerHTML = `<span>Sin brecha</span><i style="background:linear-gradient(90deg,var(--escala-1),var(--escala-6));"></i><span>${fmt(max)} votos</span>`;
  }
  function pintarMunicipios() {
    document.getElementById('dec-tabla-mun').innerHTML = `<thead><tr><th>Municipio</th><th class="num">Secciones</th><th class="num">Base</th><th class="num">Meta</th><th class="num">Brecha</th><th class="num">Puntaje</th></tr></thead><tbody>${res.municipios.map((m) => `<tr>
      <td>${esc(m.nombre)}</td><td class="num">${fmt(m.secciones)}</td><td class="num">${fmt(m.base)}</td><td class="num">${fmt(m.meta)}</td><td class="num"><strong>${fmt(m.brecha)}</strong></td><td class="num">${fmt(m.puntaje, 1)}</td></tr>`).join('')}</tbody>`;
  }

  /* ───────── Oportunidades y segmentos ───────── */
  const COMP = { brecha: ['Brecha', '--serie-1'], probabilidad: ['Probabilidad (proxy)', '--serie-2'], costo: ['Costo de llegar (proxy)', '--serie-3'] };
  function barraPuntaje(o) {
    return `<div class="dec-barra" role="img" aria-label="${Object.keys(COMP).map((k) => `${COMP[k][0]} ${fmt(o.aportes[k], 1)}`).join(', ')}">${Object.keys(COMP).map((k) => `<i style="width:${o.aportes[k]}%;background:var(${COMP[k][1]})" title="${esc(COMP[k][0])}: ${fmt(o.aportes[k], 1)} puntos"></i>`).join('')}</div>`;
  }
  function pintarOportunidades() {
    const w = almacen.vigente.pesos_oportunidad;
    document.getElementById('dec-leyenda-comp').innerHTML = Object.keys(COMP).map((k) => `<span><i style="background:var(${COMP[k][1]})"></i>${esc(COMP[k][0])} · peso ${fmt(w[k], 2)}</span>`).join('');
    const top = res.secciones.slice(0, 25);
    document.getElementById('dec-tabla-sec').innerHTML = `<thead><tr><th>Sección</th><th>Municipio</th><th>Tipo</th><th class="num">Brecha</th><th class="num">Puntaje</th><th>Desglose</th><th></th></tr></thead><tbody>${top.map((f) => `<tr data-sec="${esc(f.seccion)}">
      <td>${esc(f.seccion)}</td><td>${esc(f.municipio || 'sin dato')}</td><td>${esc(f.tipo || 'sin dato')}</td><td class="num">${fmt(f.brecha)}</td><td class="num"><strong>${fmt(f.oportunidad.puntaje, 1)}</strong></td><td>${barraPuntaje(f.oportunidad)}</td><td><button type="button" class="dec-btn dec-btn--chico" data-tarea-sec="${esc(f.seccion)}">Crear tarea</button></td></tr>`).join('')}</tbody>`;
    document.querySelectorAll('#dec-tabla-sec tr[data-sec]').forEach((tr) => tr.addEventListener('click', (ev) => { if (ev.target.closest('button')) return; document.getElementById('dec-sel-sec').value = tr.dataset.sec; pintarComprobar(); document.getElementById('dec-comprobar').scrollIntoView({ block: 'nearest' }); }));
  }
  const SEG = { base: ['Base', '--serie-1'], persuadibles: ['Persuadibles', '--serie-4'], abstencionistas: ['Abstencionistas', '--serie-2'], adversos: ['Adversos', '--serie-5'] };
  function pintarSegmentos() {
    const sel = document.getElementById('dec-sel-mun').value;
    const fuente = sel ? res.municipios.find((m) => m.cve_mun === sel) : res.total;
    const s = fuente.segmentos, tot = Object.values(s).reduce((a, b) => a + b, 0) || 1;
    document.getElementById('dec-segmentos').innerHTML = `<div class="dec-barra dec-barra--alta" role="img" aria-label="${Object.keys(SEG).map((k) => `${SEG[k][0]} ${fmt(100 * s[k] / tot, 1)} %`).join(', ')}">${Object.keys(SEG).map((k) => `<i style="width:${100 * s[k] / tot}%;background:var(${SEG[k][1]})"></i>`).join('')}</div>
      <ul class="dec-leyenda">${Object.keys(SEG).map((k) => `<li><i style="background:var(${SEG[k][1]})"></i>${SEG[k][0]}: <strong>${fmt(s[k])}</strong> (${fmt(100 * s[k] / tot, 1)} %)</li>`).join('')}</ul>
      <p class="dec-proxy">${esc(res.notaSegmentos)}</p>`;
  }

  function pintarComprobar() {
    const id = document.getElementById('dec-sel-sec').value;
    const f = res.secciones.find((x) => x.seccion === id);
    document.getElementById('dec-pasos').innerHTML = f ? D.explicar(f, almacen.vigente).map((l) => `<li>${esc(l)}</li>`).join('') : '<li>Elige una sección.</li>';
  }

  /* ───────── Supuestos editables y versionados ───────── */
  const campo = (id, et, val, extra = '') => `<label class="dec-campo" for="${id}"><span>${et}</span><input id="${id}" type="number" step="any" value="${val === null || val === undefined ? '' : esc(val)}" ${extra}></label>`;
  function pintarFormulario() {
    const c = almacen.vigente, bl = Object.keys(datos.bloques);
    const opt = (sel) => bl.map((b) => `<option value="${esc(b)}"${b === sel ? ' selected' : ''}>${esc(b)} · ${esc(datos.bloques[b].nombre)}</option>`).join('');
    document.getElementById('dec-form').innerHTML = `
      <div class="dec-form-fila"><label class="dec-campo"><span>Bloque objetivo ${c.bloque.origen === 'demo' ? demoBadge() : ''}</span><select id="f-bloque">${opt(c.bloque.valor)}</select></label>
        <label class="dec-campo"><span>Bloque adverso ${c.bloque_adverso.origen === 'demo' ? demoBadge() : ''}</span><select id="f-adverso">${opt(c.bloque_adverso.valor)}</select></label></div>
      <div class="dec-form-fila"><label class="dec-campo"><span>Tipo de meta</span><select id="f-tipo"><option value="porcentaje"${c.meta.tipo !== 'votos' ? ' selected' : ''}>Porcentaje de votos válidos</option><option value="votos"${c.meta.tipo === 'votos' ? ' selected' : ''}>Votos</option></select></label>
        ${campo('f-meta', `Meta ${c.meta.origen === 'demo' ? demoBadge() : ''}`, c.meta.valor, 'min="0"')}
        ${campo('f-part', 'Participación esperada % (vacío = la de 2024)', c.supuestos.participacion_esperada_pct.valor, 'min="0" max="100"')}
        ${campo('f-ret', 'Retención de votos de 2024 %', c.supuestos.retencion_pct.valor, 'min="0" max="200"')}</div>
      <div class="dec-form-fila">${campo('f-wb', 'Peso brecha', c.pesos_oportunidad.brecha, 'min="0"')}${campo('f-wp', 'Peso probabilidad', c.pesos_oportunidad.probabilidad, 'min="0"')}${campo('f-wc', 'Peso costo', c.pesos_oportunidad.costo, 'min="0"')}</div>
      <div class="dec-form-fila">${campo('f-cu', 'Costo urbano (relativo)', c.costo_por_tipo['URBANO(A)'], 'min="0"')}${campo('f-cm', 'Costo mixto', c.costo_por_tipo['MIXTO(A)'], 'min="0"')}${campo('f-cr', 'Costo rural', c.costo_por_tipo.RURAL, 'min="0"')}</div>
      <label class="dec-check"><input type="checkbox" id="f-equipo"> Meta y bloques los definió el equipo (quita la etiqueta DEMO)</label>
      <div class="dec-form-fila"><label class="dec-campo"><span>Responsable de este cambio</span><input id="f-por" type="text" maxlength="60" value="${esc(leer(K.usr, ''))}" placeholder="Nombre"></label></div>
      <div class="dec-acc"><button type="button" class="dec-btn dec-btn--prim" id="f-guardar">Guardar nueva versión</button><button type="button" class="dec-btn" id="f-restaurar">Restaurar la configuración distribuida</button></div><p class="dec-msg" id="f-msg" role="status"></p>`;
    document.getElementById('f-guardar').addEventListener('click', guardarVersion);
    document.getElementById('f-restaurar').addEventListener('click', restaurar);
  }
  const numero = (id) => { const v = document.getElementById(id).value; return v === '' ? null : Number(v); };
  function guardarVersion() {
    const msg = document.getElementById('f-msg');
    const nuevo = JSON.parse(JSON.stringify(almacen.vigente));
    const equipo = document.getElementById('f-equipo').checked;
    nuevo.bloque.valor = document.getElementById('f-bloque').value;
    nuevo.bloque_adverso.valor = document.getElementById('f-adverso').value;
    nuevo.meta.tipo = document.getElementById('f-tipo').value;
    nuevo.meta.valor = numero('f-meta');
    nuevo.supuestos.participacion_esperada_pct.valor = numero('f-part');
    nuevo.supuestos.retencion_pct.valor = numero('f-ret');
    nuevo.pesos_oportunidad.brecha = numero('f-wb'); nuevo.pesos_oportunidad.probabilidad = numero('f-wp'); nuevo.pesos_oportunidad.costo = numero('f-wc');
    nuevo.costo_por_tipo['URBANO(A)'] = numero('f-cu'); nuevo.costo_por_tipo['MIXTO(A)'] = numero('f-cm'); nuevo.costo_por_tipo.RURAL = numero('f-cr');
    if (equipo) { nuevo.meta.origen = 'equipo'; nuevo.bloque.origen = 'equipo'; nuevo.bloque_adverso.origen = 'equipo'; }
    const errores = D.validar(nuevo);
    if (errores.length) { msg.textContent = errores.join(' '); return; }
    const cambios = D.diferencias(almacen.vigente, nuevo);
    if (!cambios.length) { msg.textContent = 'No hay cambios que guardar.'; return; }
    guardar(K.usr, document.getElementById('f-por').value.trim());
    nuevo.version = (almacen.vigente.version || 1) + 1;
    almacen.vigente = nuevo;
    almacen.versiones.unshift({ version: nuevo.version, fecha: ahora(), por: usuario(), cambios });
    guardar(K.cfg, almacen);
    bitacora(cambios.map((c) => ({ tipo: 'supuesto', version: nuevo.version, campo: c.campo, antes: c.antes, despues: c.despues })));
    refrescar();
    document.getElementById('f-msg').textContent = `Versión ${nuevo.version} guardada con ${cambios.length} ${cambios.length === 1 ? 'cambio' : 'cambios'}.`;
  }
  function restaurar() {
    const cambios = D.diferencias(almacen.vigente, distribuida);
    almacen.vigente = JSON.parse(JSON.stringify(distribuida));
    almacen.vigente.version = (almacen.versiones[0].version || 1) + 1;
    almacen.versiones.unshift({ version: almacen.vigente.version, fecha: ahora(), por: usuario(), cambios, restaurada: true });
    guardar(K.cfg, almacen);
    bitacora([{ tipo: 'restauración', version: almacen.vigente.version, campo: 'configuración completa', antes: null, despues: 'distribuida' }]);
    refrescar();
  }
  function pintarBitacora() {
    const b = leer(K.bit, []);
    document.getElementById('dec-bitacora').innerHTML = b.length ? b.slice(0, 40).map((e) => `<li><time>${esc(cuando(e.fecha))}</time> <strong>${esc(e.por)}</strong> cambió <code>${esc(e.campo)}</code> de ${esc(JSON.stringify(e.antes))} a ${esc(JSON.stringify(e.despues))} <small>(versión ${esc(e.version)})</small></li>`).join('')
      : '<li class="dec-vacio">Aún no hay cambios de supuestos. Cada edición queda aquí con quién, qué y cuándo.</li>';
  }

  function refrescar() {
    recalcular();
    if (res.errores && res.errores.length) { document.getElementById('dec-demo-banner').hidden = false; document.getElementById('dec-demo-banner').textContent = res.errores.join(' '); return; }
    pintarCiclo(); pintarKpis(); pintarMunicipios(); pintarOportunidades(); pintarSegmentos(); pintarComprobar(); pintarFormulario(); pintarBitacora();
    if (window.__decGeo) pintarMapa(window.__decGeo);
    if (window.lucide) window.lucide.createIcons();
    ((window.CentroDecision || {}).alRefrescar || []).forEach((h) => h());
  }

  // Superficie para js/vistas/decision_fase2.js (escenarios, intervenciones y tareas), que se apoya en este estado sin duplicarlo
  window.CentroDecision = Object.assign(window.CentroDecision || {}, {
    esc, fmt, cuando, demoBadge, leer, guardar, usuario, K,
    estado: () => ({ res, almacen, datos }),
    repintarCiclo: () => { if (res && !(res.errores && res.errores.length)) pintarCiclo(); },
  });

  document.addEventListener('DOMContentLoaded', () => {
    Promise.all([
      fetch(RUTA + 'resultados_seccion_2024.json').then((r) => r.json()),
      fetch(RUTA + 'secciones_catalogo_2026.json').then((r) => r.json()),
      fetch(RUTA + 'resultados_municipio_2024.json').then((r) => r.json()),
      fetch('data/decision/campeche_config.json').then((r) => r.json()),
      fetch('data/geo/municipios.geojson').then((r) => r.json()),
    ]).then(([sec, cat, mun, cfg, geo]) => {
      distribuida = cfg;
      datos = {
        secciones: sec.secciones, catalogo: cat.secciones, municipios: mun.municipios, bloques: sec.metadata.bloques,
        fuentes: { resultados: { nombre: sec.metadata.fuente, fecha_corte: sec.metadata.fecha_corte }, catalogo: { nombre: cat.metadata.fuente, fecha_corte: cat.metadata.fecha_corte } },
      };
      cargarAlmacen();
      window.__decGeo = geo;
      const selMun = document.getElementById('dec-sel-mun');
      selMun.innerHTML = '<option value="">Todo el estado</option>' + Object.values(mun.municipios).sort((a, b) => a.nombre.localeCompare(b.nombre)).map((m) => `<option value="${esc(m.cve_mun)}">${esc(m.nombre)}</option>`).join('');
      selMun.addEventListener('change', pintarSegmentos);
      const selSec = document.getElementById('dec-sel-sec');
      selSec.innerHTML = Object.keys(sec.secciones).sort((a, b) => Number(a) - Number(b)).map((s) => `<option value="${esc(s)}">Sección ${esc(s)}</option>`).join('');
      selSec.addEventListener('change', pintarComprobar);
      document.getElementById('dec-gobernanza').textContent = NOTA_GOBERNANZA;
      refrescar();
    }).catch((err) => {
      console.error('Centro de decisión:', err);
      document.getElementById('dec-demo-banner').hidden = false;
      document.getElementById('dec-demo-banner').textContent = 'No se pudieron cargar los datos. Sirve el frontend con un servidor local (cd frontend && python3 -m http.server 8899).';
    });
  });
}());
