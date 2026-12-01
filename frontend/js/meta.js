/* Meta de campaña · motor. Aritmética sobre agregados (sección → municipio → distrito → estado), sin DOM ni red.
   Ninguna constante vive aquí: todo supuesto entra por `params` (data/meta/parametros.json).
     Meta.calcular(datos, params, rival) → { secciones, municipio, distrito, estado, avisos }
     Meta.escenarios(datos, params, escenarios, rival) → { base, optimista, pesimista }
   datos = { resultados: {seccion: {...2024}}, catalogo: {seccion: {...}}, encuesta, bloque }  */
(function (global) {
  'use strict';
  const v = (p) => (p && p.valor !== null && p.valor !== undefined && p.valor !== '' && Number.isFinite(Number(p.valor)) ? Number(p.valor) : null);
  const mul = (...xs) => (xs.some((x) => x === null || x === undefined) ? null : xs.reduce((a, b) => a * b, 1));
  const SUMAS = ['lista', 'esperados', 'rival', 'meta', 'casillas', 'reps', 'rep_min', 'rep_max'];

  function aplicar(params, cambios) {
    const o = {};
    Object.keys(params).forEach((k) => { o[k] = Object.assign({}, params[k]); });
    Object.keys(cambios || {}).forEach((k) => { o[k] = Object.assign({}, o[k], { valor: cambios[k] }); });
    return o;
  }

  function calcular(datos, params, rival, porSeccion) {
    const avisos = [];
    const sobreescribe = porSeccion || {};
    const ids = Object.keys(datos.catalogo);
    const con = ids.filter((s) => datos.resultados[s]);
    const suma2024 = con.reduce((a, s) => a + datos.resultados[s].lista_nominal, 0);
    const total = v(params.lista_nominal);
    const escala = total !== null && suma2024 > 0 ? total / suma2024 : null;
    const partEstatal = v(params.participacion_pct);
    const margen = v(params.margen_pp);
    if (margen === null) avisos.push('Margen sin capturar: se usa 0, así que la meta es igual a los votos esperados del rival.');
    const rpc = v(params.rep_por_casilla), pmin = v(params.pago_rep_min), pmax = v(params.pago_rep_max);

    const filas = ids.map((s) => {
      const c = datos.catalogo[s], r = datos.resultados[s];
      const f = { seccion: s, cve_mun: c.cve_mun, municipio: c.nombre_municipio, distrito: c.distrito_local, sinHistorico: !r };
      if (!r || escala === null) return Object.assign(f, { participacion: partEstatal === null ? null : partEstatal / 100 });
      const part = sobreescribe[s] !== undefined ? sobreescribe[s] / 100
        : (params.participacion_2024 && params.participacion_2024.valor && r.total > 0 ? r.total / r.lista_nominal : (partEstatal === null ? null : partEstatal / 100));
      f.lista = r.lista_nominal * escala;
      f.participacion = part;
      f.esperados = mul(f.lista, part);
      f.rival = f.esperados === null || !r.validos ? null : f.esperados * ((r.bloques[rival] || 0) / r.validos);
      f.meta = f.rival === null ? null : f.rival + f.esperados * (margen || 0) / 100;
      f.pctMeta = f.meta === null || !f.esperados ? null : f.meta / f.esperados;
      f.casillas = r.casillas;
      f.reps = mul(r.casillas, rpc);
      f.rep_min = mul(f.reps, pmin); f.rep_max = mul(f.reps, pmax);
      return f;
    });

    const agrupa = (clave) => {
      const g = {};
      filas.forEach((f) => {
        const k = clave(f);
        const a = g[k.id] || (g[k.id] = { id: k.id, nombre: k.nombre, secciones: 0, sinHistorico: 0 });
        a.secciones++; if (f.sinHistorico) a.sinHistorico++;
        SUMAS.forEach((c) => { if (f[c] !== undefined && f[c] !== null) a[c] = (a[c] || 0) + f[c]; });
      });
      Object.values(g).forEach((a) => { a.pctMeta = a.esperados ? a.meta / a.esperados : null; });
      return Object.values(g);
    };
    const municipio = agrupa((f) => ({ id: f.cve_mun, nombre: f.municipio }));
    const distrito = agrupa((f) => ({ id: f.distrito, nombre: 'Distrito local ' + f.distrito }));
    const estado = agrupa(() => ({ id: 'estado', nombre: 'Campeche' }))[0];

    // Brecha: solo estado, con un solo factor de sesgo (la encuesta es estatal y de una sola casa).
    const dist = datos.encuesta.distancia_a_2024;
    const pctEnc = dist.pct_encuesta_ultimos_3m[datos.bloque];
    const sesgo = v(params.sesgo_pp) !== null ? v(params.sesgo_pp) : dist.diferencia_pp[datos.bloque];
    const votosEnc = estado.esperados ? (pctEnc - sesgo) / 100 * estado.esperados : null;
    estado.encuesta = { pct: pctEnc, sesgo, corregidaPct: pctEnc - sesgo, votos: votosEnc };
    estado.brecha = votosEnc === null || estado.meta === undefined ? null : estado.meta - votosEnc;

    // Estructura y transporte: solo a nivel estado (no hay dato para repartirlos).
    estado.estructura = mul(v(params.personas_estructura), v(params.pago_estructura), v(params.dias_estructura));
    const trInc = !!(params.transporte_incluir && params.transporte_incluir.valor);
    estado.transporte = { incluido: trInc, monto: v(params.transporte_monto) };
    estado.costoPorVoto = estado.estructura !== null && estado.brecha > 0 ? estado.estructura / estado.brecha : null; // métrica de resultado, no un pago
    return { secciones: filas, municipio, distrito, estado, avisos };
  }

  function escenarios(datos, params, esc, rival, porSeccion) {
    const o = {};
    Object.keys(esc).forEach((k) => { o[k] = calcular(datos, aplicar(params, esc[k].cambios), rival, porSeccion).estado; });
    return o;
  }

  /* Marcador: votos que hoy marca la encuesta para cada lado, ambos corregidos con su diferencia contra 2024
     (el propio, con el sesgo editable de la tabla). Es estatal: la encuesta no baja a sección. */
  function marcador(datos, estado, rival) {
    const d = datos.encuesta.distancia_a_2024, k = estado.esperados / 100;
    const lado = (b, sesgo) => ({ bloque: b, pct: d.pct_encuesta_ultimos_3m[b] - sesgo, votos: (d.pct_encuesta_ultimos_3m[b] - sesgo) * k });
    return { propio: lado(datos.bloque, estado.encuesta.sesgo), rival: lado(rival, d.diferencia_pp[rival] || 0) };
  }

  global.Meta = { calcular, escenarios, aplicar, marcador };
  if (typeof module !== 'undefined' && module.exports) module.exports = global.Meta;
}(typeof window !== 'undefined' ? window : globalThis));
