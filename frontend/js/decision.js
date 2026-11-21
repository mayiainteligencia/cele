/* ============================================
   CEREBRO ELECTORAL — CENTRO DE DECISIÓN · MOTOR
   ============================================
   Fase 1: meta y brecha, mapa de oportunidades y segmentos.
   Todo es aritmética determinista sobre datos agregados (sección,
   municipio): sin IA, sin red, sin aleatoriedad. Por eso corre en el
   navegador y se puede comprobar a mano (ver explicar()).

   Decisión sobre el Monte Carlo (fase 2): el proyecto congela las
   simulaciones en el pipeline con semilla fija (ver vistas/prediccion.js)
   para que sean auditables. Cuando llegue ese bloque seguirá ese criterio.

   Regla de procedencia de este módulo:
     · Cada campo de la configuración trae `origen`:
         dato      sale de una fuente oficial
         equipo    lo definió el equipo (meta, supuestos)
         supuesto  valor por defecto editable, sin respaldo propio
         demo      simulado para la demostración
     · Si algún campo con origen "demo" interviene en un resultado, ese
       resultado sale con demo:true y la interfaz lo etiqueta DEMO.
     · Nada se mezcla sin etiqueta: calcular() devuelve la lista exacta de
       campos demo que usó (resultado.camposDemo).

     Decision.calcular(datos, config)
     Decision.explicar(fila, config)      pasos para comprobar a mano
     Decision.aplanar(config)             {ruta: valor} para versionar
     Decision.diferencias(a, b)           cambios entre dos configuraciones
   ============================================ */

(function (global) {
  'use strict';

  const num = (x) => (Number.isFinite(Number(x)) ? Number(x) : 0);
  const valor = (c) => (c && typeof c === 'object' && !Array.isArray(c) && 'valor' in c ? c.valor : c);
  const origenDe = (c) => (c && typeof c === 'object' && 'origen' in c ? c.origen : 'supuesto');
  const redondeo = (x, d = 0) => { const k = Math.pow(10, d); return Math.round(x * k) / k; };

  const NOTA_SEGMENTOS = 'Proxy, sin encuesta: salen del reparto de 2024 por sección, no de una medición de intención de voto.';

  /** Campos de la configuración que tienen origen "demo" (los que vuelven DEMO a todo lo calculado). */
  function camposDemo(cfg) {
    const out = [];
    const rec = (obj, ruta) => {
      if (!obj || typeof obj !== 'object') return;
      if (obj.origen === 'demo') out.push(ruta);
      Object.keys(obj).forEach((k) => { if (k !== 'origen' && obj[k] && typeof obj[k] === 'object') rec(obj[k], ruta ? ruta + '.' + k : k); });
    };
    rec(cfg, '');
    return out;
  }

  function validar(cfg) {
    const errores = [];
    const meta = valor(cfg.meta);
    if (!valor(cfg.bloque)) errores.push('Falta el bloque o partido objetivo.');
    if (!(num(meta) > 0)) errores.push('La meta debe ser mayor que cero.');
    if (cfg.meta && cfg.meta.tipo !== 'votos' && num(meta) > 100) errores.push('La meta en porcentaje no puede pasar de 100.');
    const ret = valor((cfg.supuestos || {}).retencion_pct);
    if (!(num(ret) >= 0 && num(ret) <= 200)) errores.push('La retención debe estar entre 0 y 200 por ciento.');
    const pe = valor((cfg.supuestos || {}).participacion_esperada_pct);
    if (pe !== null && pe !== undefined && !(num(pe) > 0 && num(pe) <= 100)) errores.push('La participación esperada debe estar entre 0 y 100 por ciento (o vacía para usar la de 2024).');
    const w = cfg.pesos_oportunidad || {};
    if (!(num(w.brecha) + num(w.probabilidad) + num(w.costo) > 0)) errores.push('Los pesos del puntaje no pueden sumar cero.');
    return errores;
  }

  /**
   * datos: { secciones: {sec: {lista_nominal, total, validos, bloques:{}, cve_mun}}, catalogo: {sec: {tipo, nombre_municipio, cve_mun}},
   *          municipios: {cve: {nombre}}, fuentes: {resultados:{nombre,fecha_corte}, catalogo:{nombre,fecha_corte}} }
   * Devuelve filas por sección y por municipio, el total, los segmentos y las fuentes.
   */
  function calcular(datos, cfg) {
    const errores = validar(cfg);
    if (errores.length) return { errores };
    const bloque = valor(cfg.bloque);
    const adverso = valor(cfg.bloque_adverso) || null;
    const meta = valor(cfg.meta);
    const metaVotos = cfg.meta.tipo === 'votos';
    const s = cfg.supuestos || {};
    const partEsp = valor(s.participacion_esperada_pct);
    const ret = num(valor(s.retencion_pct)) / 100;
    const w = cfg.pesos_oportunidad || { brecha: 0.4, probabilidad: 0.35, costo: 0.25 };
    const pr = cfg.probabilidad || { competitividad: 0.5, abstencion: 0.5, tope_distancia_pp: 30 };
    const costos = cfg.costo_por_tipo || {};

    const filas = [];
    const sinDato = [];
    Object.keys(datos.secciones).forEach((sec) => {
      const r = datos.secciones[sec];
      const L = num(r.lista_nominal), T = num(r.total), V = num(r.validos);
      if (!(L > 0 && T > 0 && V > 0) || !r.bloques) { sinDato.push(sec); return; }
      const cat = (datos.catalogo || {})[sec] || {};
      const B = num(r.bloques[bloque]);
      const A = adverso ? num(r.bloques[adverso]) : 0;
      const otrosMax = Math.max(0, ...Object.keys(r.bloques).filter((k) => k !== bloque).map((k) => num(r.bloques[k])));
      const p = T / L;
      const pe = partEsp === null || partEsp === undefined ? p : num(partEsp) / 100;
      const Te = L * pe;
      const Ve = Te * (V / T);
      filas.push({
        seccion: sec, cve_mun: r.cve_mun || cat.cve_mun || null, municipio: cat.nombre_municipio || ((datos.municipios || {})[r.cve_mun] || {}).nombre || null,
        tipo: cat.tipo || null, distrito_local: r.distrito_local || null,
        lista_nominal: L, participacion_2024: p, participacion_esperada: pe, validos_2024: V, validos_esperados: Ve,
        votos_bloque_2024: B, votos_adverso_2024: A, otros_max_2024: otrosMax,
        base: B * ret * (Ve / V),
        procedencia: 'calculo',
      });
    });

    const sumVe = filas.reduce((a, f) => a + f.validos_esperados, 0);
    filas.forEach((f) => {
      f.meta = metaVotos ? num(meta) * (f.validos_esperados / sumVe) : (num(meta) / 100) * f.validos_esperados;
      f.brecha = f.meta - f.base;
      const V = f.validos_2024;
      f.segmentos = {
        base: f.votos_bloque_2024,
        adversos: f.votos_adverso_2024,
        persuadibles: Math.max(0, V - f.votos_bloque_2024 - f.votos_adverso_2024),
        abstencionistas: Math.max(0, f.lista_nominal - (f.participacion_2024 * f.lista_nominal)),
      };
    });

    // ── Puntaje de oportunidad: tres componentes normalizados, pesos editables ──
    const maxBrecha = Math.max(1, ...filas.map((f) => Math.max(0, f.brecha)));
    const maxAbst = Math.max(1e-9, ...filas.map((f) => 1 - f.participacion_2024));
    const factores = filas.map((f) => num(costos[f.tipo]) || 1);
    const minFactor = Math.min(...factores);
    const sw = num(w.brecha) + num(w.probabilidad) + num(w.costo);
    filas.forEach((f, i) => {
      const distPp = (100 * (f.otros_max_2024 - f.votos_bloque_2024)) / f.validos_2024;
      const competitividad = 1 - Math.min(Math.abs(distPp), num(pr.tope_distancia_pp) || 30) / (num(pr.tope_distancia_pp) || 30);
      const abstencion = (1 - f.participacion_2024) / maxAbst;
      const prob = (num(pr.competitividad) * competitividad + num(pr.abstencion) * abstencion) / ((num(pr.competitividad) + num(pr.abstencion)) || 1);
      const comp = { brecha: Math.max(0, f.brecha) / maxBrecha, probabilidad: prob, costo: minFactor / factores[i] };
      f.oportunidad = {
        componentes: comp,
        aportes: { brecha: (100 * num(w.brecha) * comp.brecha) / sw, probabilidad: (100 * num(w.probabilidad) * comp.probabilidad) / sw, costo: (100 * num(w.costo) * comp.costo) / sw },
        distancia_al_lider_pp: distPp, factor_costo: factores[i],
        procedencia: 'estimacion', etiqueta: 'Proxy, sin encuesta',
      };
      f.oportunidad.puntaje = f.oportunidad.aportes.brecha + f.oportunidad.aportes.probabilidad + f.oportunidad.aportes.costo;
    });

    // ── Agregados: municipio y estado ──
    const sumar = (xs) => xs.reduce((a, f) => ({
      lista_nominal: a.lista_nominal + f.lista_nominal, base: a.base + f.base, meta: a.meta + f.meta, brecha: a.brecha + f.brecha,
      secciones: a.secciones + 1,
      segmentos: { base: a.segmentos.base + f.segmentos.base, adversos: a.segmentos.adversos + f.segmentos.adversos, persuadibles: a.segmentos.persuadibles + f.segmentos.persuadibles, abstencionistas: a.segmentos.abstencionistas + f.segmentos.abstencionistas },
    }), { lista_nominal: 0, base: 0, meta: 0, brecha: 0, secciones: 0, segmentos: { base: 0, adversos: 0, persuadibles: 0, abstencionistas: 0 } });
    const porMun = {};
    filas.forEach((f) => { (porMun[f.cve_mun || 'sin_municipio'] = porMun[f.cve_mun || 'sin_municipio'] || []).push(f); });
    const municipios = Object.keys(porMun).map((cve) => {
      const xs = porMun[cve];
      const t = sumar(xs);
      const pesoTotal = xs.reduce((a, f) => a + Math.max(0, f.brecha), 0);
      const puntaje = pesoTotal > 0 ? xs.reduce((a, f) => a + f.oportunidad.puntaje * Math.max(0, f.brecha), 0) / pesoTotal : xs.reduce((a, f) => a + f.oportunidad.puntaje, 0) / xs.length;
      return Object.assign({ cve_mun: cve, nombre: ((datos.municipios || {})[cve] || {}).nombre || xs[0].municipio || cve, puntaje, procedencia: 'calculo' }, t);
    }).sort((a, b) => b.brecha - a.brecha);
    const total = sumar(filas);

    const demoCampos = camposDemo(cfg);
    return {
      errores: [],
      config: { version: cfg.version, bloque, adverso, meta: { valor: meta, tipo: cfg.meta.tipo || 'porcentaje' }, participacion_esperada_pct: partEsp, retencion_pct: ret * 100 },
      secciones: filas.sort((a, b) => b.oportunidad.puntaje - a.oportunidad.puntaje),
      municipios, total,
      sin_dato: sinDato,
      demo: demoCampos.length > 0, camposDemo: demoCampos,
      notaSegmentos: NOTA_SEGMENTOS,
      fuentes: datos.fuentes || {},
    };
  }

  /** Pasos para comprobar a mano la brecha de una sección con la misma aritmética del motor. */
  function explicar(f, cfg) {
    const r = valor((cfg.supuestos || {}).retencion_pct);
    const metaVotos = cfg.meta.tipo === 'votos';
    return [
      `Lista nominal: ${f.lista_nominal}. Participación ${redondeo(f.participacion_esperada * 100, 2)} % (2024: ${redondeo(f.participacion_2024 * 100, 2)} %).`,
      `Votos válidos esperados = lista nominal x participación x (válidos / total de 2024) = ${redondeo(f.validos_esperados, 1)}.`,
      `Base = votos del bloque en 2024 (${f.votos_bloque_2024}) x retención ${r} % x (válidos esperados / válidos 2024) = ${redondeo(f.base, 1)}.`,
      metaVotos ? `Meta de la sección = meta total repartida en proporción a los válidos esperados = ${redondeo(f.meta, 1)}.`
        : `Meta de la sección = ${valor(cfg.meta)} % x válidos esperados = ${redondeo(f.meta, 1)}.`,
      `Brecha = meta - base = ${redondeo(f.meta, 1)} - ${redondeo(f.base, 1)} = ${redondeo(f.brecha, 1)}.`,
    ];
  }

  function aplanar(cfg) {
    const out = {};
    const rec = (o, ruta) => {
      if (o && typeof o === 'object' && !Array.isArray(o)) Object.keys(o).forEach((k) => rec(o[k], ruta ? ruta + '.' + k : k));
      else out[ruta] = o;
    };
    rec(cfg, '');
    delete out.version;
    return out;
  }

  function diferencias(a, b) {
    const x = aplanar(a), y = aplanar(b);
    return Object.keys(Object.assign({}, x, y)).filter((k) => JSON.stringify(x[k]) !== JSON.stringify(y[k])).map((k) => ({ campo: k, antes: x[k] === undefined ? null : x[k], despues: y[k] === undefined ? null : y[k] }));
  }

  global.Decision = { calcular, explicar, aplanar, diferencias, validar, camposDemo, valor, origenDe, NOTA_SEGMENTOS };
  if (typeof module !== 'undefined' && module.exports) module.exports = global.Decision;
}(typeof window !== 'undefined' ? window : globalThis));
