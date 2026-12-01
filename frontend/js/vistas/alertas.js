/* Tablero de campaña (alertas.html): días, votos requeridos, viralización, marcador candidato vs competencia y alertas por sección.
   Cálculo en js/meta.js; los supuestos se leen de los mismos parámetros que la pestaña Meta de campaña (una sola fuente).
   Solo agregados por sección o más arriba: ningún dato personal. */
(function () {
  'use strict';
  const M = window.Meta;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const fmt = (n, d = 0) => (n === null || n === undefined || Number.isNaN(n) ? '—' : Number(n).toLocaleString('es-MX', { maximumFractionDigits: d, minimumFractionDigits: d }));
  const leer = (k, def) => { try { const r = localStorage.getItem(k); return r === null ? def : JSON.parse(r); } catch (e) { return def; } };
  const demo = '<span class="dec-demo" title="Valor simulado o de demostración">DEMO</span>';
  const IND = { participacion: 'Participación', nulos_pct: 'Voto nulo', pct_ganador: 'Concentración del ganador' };
  const NIV = { rojo: 'Roja', naranja: 'Naranja', amarillo: 'Amarilla' };

  let D, R, MK, ambito = 'estatal', filtro = 'todas';

  /* Días hasta la jornada, por fecha de calendario (no por horas). */
  const dias = (iso) => { const h = new Date(); h.setHours(0, 0, 0, 0); const f = new Date(iso + 'T00:00:00'); return Math.round((f - h) / 86400000); };

  async function cargar() {
    const j = (f) => fetch(f).then((r) => { if (!r.ok) throw new Error(r.status + ' ' + f); return r.json(); });
    const [p, res, cat, enc, cfg, fo] = await Promise.all([
      j('data/meta/parametros.json'), j('data/electoral/resultados_seccion_2024.json'), j('data/electoral/secciones_catalogo_2026.json'),
      j('data/electoral/encuestas_2026.json'), j('data/decision/campeche_config.json'), j('data/electoral/forensia_2024.json'),
    ]);
    const params = M.aplicar(p.parametros, leer('ce-meta-params', {}));
    const rival = leer('ce-meta-rival', cfg.bloque_adverso.valor);
    D = { cfg, fo, cat: cat.secciones, rival, bloque: cfg.bloque.valor, fecha: cfg.fecha_jornada };
    const datos = { resultados: res.secciones, catalogo: cat.secciones, encuesta: enc, bloque: cfg.bloque.valor };
    R = M.calcular(datos, params, rival, leer('ce-meta-part-sec', {}));
    MK = M.marcador(datos, R.estado, rival);
  }

  function grandes() {
    const e = R.estado, est = ambito === 'estatal';
    const vacio = (txt) => `<div class="tab-grande__v tab-grande__v--vacio">—</div><div class="tab-grande__s">${txt}</div>`;
    return `<div class="tab-grandes">
      <div class="tab-grande glass-strong"><div class="tab-grande__l">Días a la elección</div>
        <div class="tab-grande__v">${fmt(dias(D.fecha))}</div><div class="tab-grande__s">Jornada del ${esc(new Date(D.fecha + 'T00:00:00').toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' }))}</div></div>
      <div class="tab-grande glass-strong"><div class="tab-grande__l">Votos requeridos · ${est ? 'Estatal' : 'Nacional'} ${est && D.cfg.bloque.origen === 'demo' ? demo : ''}</div>
        ${est ? `<div class="tab-grande__v">${fmt(e.brecha)}</div><div class="tab-grande__s">Brecha entre la meta (${fmt(e.meta)}) y lo que marca la encuesta corregida. Mismos supuestos que Meta de campaña.</div>` : vacio('No hay datos nacionales cargados en Cerebro Electoral.')}</div>
      <div class="tab-grande glass-strong"><div class="tab-grande__l">Nivel de viralización · ${est ? 'Estatal' : 'Nacional'}</div>
        ${vacio('Sin conexión a ceNetwork (escucha social). Este tablero no inventa el nivel: aparecerá cuando se conecte la fuente.')}</div>
    </div>`;
  }

  function marcador() {
    if (ambito !== 'estatal') return '';
    const e = R.estado, a = MK.propio, b = MK.rival, tot = a.votos + b.votos || 1;
    return `<section class="tab-marcador glass-strong" aria-label="Marcador candidato contra competencia">
      <div class="tab-lado tab-lado--propio"><div class="tab-lado__n">Candidato (${esc(a.bloque)}) ${D.cfg.bloque.origen === 'demo' ? demo : ''}</div><div class="tab-lado__v">${fmt(a.votos)}</div><div class="tab-grande__s">votos hoy según la encuesta · ${fmt(a.pct, 1)} %</div></div>
      <div class="tab-vs">VS</div>
      <div class="tab-lado tab-lado--rival"><div class="tab-lado__n">Competencia (${esc(b.bloque)}) ${D.cfg.bloque_adverso.origen === 'demo' ? demo : ''}</div><div class="tab-lado__v">${fmt(b.votos)}</div><div class="tab-grande__s">votos hoy según la encuesta · ${fmt(b.pct, 1)} %</div></div>
      <div class="tab-barra" role="img" aria-label="Reparto entre candidato y competencia"><i style="width:${100 * a.votos / tot}%"></i><i style="width:${100 * b.votos / tot}%"></i></div>
      <div class="tab-meta-linea"><span>Meta: <strong>${fmt(e.meta)}</strong> votos</span><span>Brecha: <strong>${fmt(e.brecha)}</strong></span><span>Votantes esperados: <strong>${fmt(e.esperados)}</strong></span>
        <span>Una sola casa encuestadora (Demoscopia), medición estatal. Cada lado se corrige con su diferencia contra 2024.</span></div>
    </section>`;
  }

  function filas() {
    const porSec = {}; R.secciones.forEach((s) => { porSec[s.seccion] = s; });
    const mun = {}; Object.values(D.cat).forEach((c) => { mun[c.cve_mun] = c.nombre_municipio; });
    return D.fo.secciones.filter((s) => s.nivel !== 'verde').sort((x, y) => ['rojo', 'naranja', 'amarillo'].indexOf(x.nivel) - ['rojo', 'naranja', 'amarillo'].indexOf(y.nivel) || y.z_max - x.z_max)
      .map((s) => ({ s, f: porSec[s.seccion], mun: mun[s.cve_mun] || s.cve_mun }));
  }

  function alertas() {
    if (ambito !== 'estatal') return '';
    const todas = filas(), cuenta = (n) => todas.filter((x) => x.s.nivel === n).length;
    const ver = todas.filter((x) => filtro === 'todas' || x.s.nivel === filtro);
    const chip = (k, l, n) => `<button type="button" class="tab-chip" data-f="${k}" aria-pressed="${filtro === k}">${l} (${n})</button>`;
    const principal = (s) => { const k = Object.keys(s.z).sort((a, b) => Math.abs(s.z[b]) - Math.abs(s.z[a]))[0]; return `${IND[k]}: ${fmt(s.valores[k], 1)} % (z ${fmt(s.z[k], 2)})`; };
    return `<section class="glass-strong" style="padding:var(--space-lg); border-radius:var(--radius-lg);">
      <h3 class="text-h3">Alertas por sección</h3>
      <ul class="tab-reglas" aria-label="Reglas que operan solas">
        <li><strong>Opera sola, sin intervención</strong>Cada sección se compara con las de su mismo tamaño (quintil de lista nominal) en participación, voto nulo y concentración del ganador; el nivel sale de esa regla (forensia 2024).</li>
        <li><strong>Roja solo por resolución</strong>El nivel rojo no se alcanza por estadística: lo activa una resolución del Tribunal.</li>
        <li><strong>Candidato y competencia</strong>Por sección solo hay votos esperados de la competencia y la meta; la encuesta es estatal, así que los votos del candidato no bajan a sección.</li></ul>
      <div class="tab-chips" role="group" aria-label="Filtrar por nivel">${chip('todas', 'Todas', todas.length)}${chip('rojo', 'Roja', cuenta('rojo'))}${chip('naranja', 'Naranja', cuenta('naranja'))}${chip('amarillo', 'Amarilla', cuenta('amarillo'))}</div>
      <div class="tabla-caja tab-scroll"><table class="tabla"><thead><tr><th>Nivel</th><th>Sección</th><th>Municipio</th><th>Dist.</th><th>Indicador principal</th><th>Competencia (${esc(D.rival)}): votos esperados</th><th>Meta de la sección</th></tr></thead><tbody>
      ${ver.map(({ s, f, mun }) => `<tr><td><span class="tab-niv tab-niv--${s.nivel}">${NIV[s.nivel]}</span></td><td>${esc(s.seccion)}</td><td>${esc(mun)}</td><td>${esc(s.distrito_local)}</td>
        <td>${esc(principal(s))}${s.documental ? `<br><small>${esc(s.documental.nota)}</small>` : ''}</td><td>${f && f.rival !== undefined ? fmt(f.rival) : '—'}</td><td>${f && f.meta !== undefined ? fmt(f.meta) : '—'}</td></tr>`).join('') || '<tr><td colspan="7">Sin alertas en este nivel.</td></tr>'}
      </tbody></table></div>
      <small class="dec-fuente">Datos de forensia 2024 (IEEC): una alerta es una señal para revisar, no una acusación. La meta usa los supuestos de Meta de campaña.</small></section>`;
  }

  function pintar() {
    const raiz = document.getElementById('tablero');
    raiz.innerHTML = `<div class="tab-sel" role="radiogroup" aria-label="Ámbito"><button type="button" role="radio" data-a="estatal" aria-checked="${ambito === 'estatal'}">Estatal</button><button type="button" role="radio" data-a="nacional" aria-checked="${ambito === 'nacional'}">Nacional</button></div>
      ${grandes()}${marcador()}${alertas()}`;
    raiz.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', () => { ambito = b.dataset.a; pintar(); }));
    raiz.querySelectorAll('[data-f]').forEach((b) => b.addEventListener('click', () => { filtro = b.dataset.f; pintar(); }));
  }

  document.addEventListener('DOMContentLoaded', () => {
    cargar().then(pintar).catch((err) => {
      console.error('tablero:', err);
      document.getElementById('tablero').innerHTML = '<p class="dec-nota">No se pudieron cargar los datos del tablero.</p>';
    });
  });
}());
