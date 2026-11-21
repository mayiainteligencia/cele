/* Verificación del Centro de decisión (fase 1): aritmética de la brecha, puntaje, segmentos y la regla real/DEMO.
   node frontend/js/decision.prueba.js  — sale con 1 si algo se rompe. */

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const D = require('./decision.js');
const RAIZ = path.join(__dirname, '..');
const leer = (r) => JSON.parse(fs.readFileSync(path.join(RAIZ, r), 'utf8'));

/* ── 1. A mano, con dos secciones inventadas SOLO para la prueba ──
   S1: lista 1000, 600 votaron, 500 válidos, bloque propio 200, adverso 250, otros 50.
   S2: lista  500, 250 votaron, 200 válidos, bloque propio  50, adverso 100, otros 50.
   Meta 50 % de válidos, retención 80 %, participación de 2024.
   S1: base = 200 x 0.8 = 160; meta = 0.5 x 500 = 250; brecha = 90.
   S2: base =  50 x 0.8 =  40; meta = 0.5 x 200 = 100; brecha = 60.   Total: brecha 150. */
const mini = {
  secciones: {
    1: { lista_nominal: 1000, total: 600, validos: 500, cve_mun: 'A', bloques: { X: 200, Y: 250, Z: 50 } },
    2: { lista_nominal: 500, total: 250, validos: 200, cve_mun: 'B', bloques: { X: 50, Y: 100, Z: 50 } },
  },
  catalogo: { 1: { tipo: 'URBANO(A)' }, 2: { tipo: 'RURAL' } },
  municipios: { A: { nombre: 'Alfa' }, B: { nombre: 'Beta' } },
};
const cfgMini = (origen) => ({
  version: 1, bloque: { valor: 'X', origen }, bloque_adverso: { valor: 'Y', origen }, meta: { tipo: 'porcentaje', valor: 50, origen },
  supuestos: { participacion_esperada_pct: { valor: null, origen: 'supuesto' }, retencion_pct: { valor: 80, origen: 'supuesto' } },
  pesos_oportunidad: { brecha: 0.4, probabilidad: 0.35, costo: 0.25 }, probabilidad: { competitividad: 0.5, abstencion: 0.5, tope_distancia_pp: 30 },
  costo_por_tipo: { 'URBANO(A)': 1, RURAL: 2 },
});
const r = D.calcular(mini, cfgMini('equipo'));
const f = (s) => r.secciones.find((x) => x.seccion === s);
assert.deepStrictEqual(r.errores, []);
assert.strictEqual(Math.round(f('1').base), 160); assert.strictEqual(Math.round(f('1').meta), 250); assert.strictEqual(Math.round(f('1').brecha), 90);
assert.strictEqual(Math.round(f('2').base), 40); assert.strictEqual(Math.round(f('2').brecha), 60);
assert.strictEqual(Math.round(r.total.brecha), 150, 'la brecha total es la suma de las secciones');
assert.strictEqual(Math.round(r.total.meta - r.total.base), Math.round(r.total.brecha), 'brecha = meta - base también en el total');
assert.strictEqual(r.municipios.length, 2);
// segmentos de S1: base 200, adversos 250, persuadibles 500-200-250=50, abstencionistas 1000-600=400
assert.deepStrictEqual(Object.values(f('1').segmentos).map(Math.round), [200, 250, 50, 400]);
// costo: urbano 1, rural 2 -> eficiencia 1 y 0.5
assert.strictEqual(f('1').oportunidad.componentes.costo, 1); assert.strictEqual(f('2').oportunidad.componentes.costo, 0.5);
// los aportes suman el puntaje y el puntaje queda entre 0 y 100
r.secciones.forEach((x) => {
  const a = x.oportunidad.aportes;
  assert.ok(Math.abs(a.brecha + a.probabilidad + a.costo - x.oportunidad.puntaje) < 1e-9);
  assert.ok(x.oportunidad.puntaje >= 0 && x.oportunidad.puntaje <= 100);
  assert.strictEqual(x.oportunidad.etiqueta, 'Proxy, sin encuesta');
});
// una meta en votos se reparte en proporción a los válidos esperados
const rv = D.calcular(mini, Object.assign(cfgMini('equipo'), { meta: { tipo: 'votos', valor: 350, origen: 'equipo' } }));
assert.strictEqual(Math.round(rv.total.meta), 350);
// participación esperada editable: 50 % uniforme -> válidos esperados S1 = 500 x 0.5 x (500/600)
const rp = D.calcular(mini, Object.assign(cfgMini('equipo'), { supuestos: { participacion_esperada_pct: { valor: 50, origen: 'equipo' }, retencion_pct: { valor: 80, origen: 'supuesto' } } }));
assert.ok(Math.abs(rp.secciones.find((x) => x.seccion === '1').validos_esperados - 1000 * 0.5 * (500 / 600)) < 1e-9);
// validación
assert.ok(D.calcular(mini, Object.assign(cfgMini('equipo'), { meta: { tipo: 'porcentaje', valor: 120, origen: 'equipo' } })).errores.length);
assert.ok(D.calcular(mini, Object.assign(cfgMini('equipo'), { supuestos: { retencion_pct: { valor: 400 } } })).errores.length);

/* ── 2. Regla real/DEMO: nunca se mezclan sin etiqueta ── */
assert.strictEqual(r.demo, false, 'sin campos demo, el resultado no es DEMO');
const rd = D.calcular(mini, cfgMini('demo'));
assert.strictEqual(rd.demo, true, 'con meta o bloque demo, el resultado es DEMO');
assert.ok(rd.camposDemo.includes('meta') && rd.camposDemo.includes('bloque'));
// un solo campo demo basta para etiquetar todo el resultado
const mezcla = cfgMini('equipo'); mezcla.meta.origen = 'demo';
assert.strictEqual(D.calcular(mini, mezcla).demo, true);
assert.deepStrictEqual(D.calcular(mini, mezcla).camposDemo, ['meta']);

/* ── 3. Con los datos reales de Campeche ── */
const sec = leer('data/electoral/resultados_seccion_2024.json');
const cat = leer('data/electoral/secciones_catalogo_2026.json');
const mun = leer('data/electoral/resultados_municipio_2024.json');
const cfg = leer('data/decision/campeche_config.json');
const datos = { secciones: sec.secciones, catalogo: cat.secciones, municipios: mun.municipios, fuentes: { resultados: { nombre: sec.metadata.fuente, fecha_corte: sec.metadata.fecha_corte } } };
const real = D.calcular(datos, cfg);
assert.deepStrictEqual(real.errores, []);
assert.ok(real.secciones.length >= 530, 'casi todas las 542 secciones tienen datos');
assert.strictEqual(real.demo, true, 'la configuración que se distribuye es DEMO y el resultado lo declara');
assert.deepStrictEqual(real.camposDemo.sort(), ['bloque', 'bloque_adverso', 'meta']);
// cada fila declara procedencia; los puntajes siempre salen etiquetados como proxy
real.secciones.forEach((x) => { assert.ok(x.procedencia); assert.strictEqual(x.oportunidad.etiqueta, 'Proxy, sin encuesta'); });
// la base de MC con retención 100 % y la misma participación reproduce el resultado de 2024
const retenido = D.calcular(datos, Object.assign(JSON.parse(JSON.stringify(cfg)), {}));
const votosMC = real.secciones.reduce((a, x) => a + x.votos_bloque_2024, 0);
assert.ok(Math.abs(retenido.total.base - votosMC) < 1e-6, 'con retención 100 % y participación 2024 la base es el voto de 2024');
const mcMunicipal = Object.values(mun.municipios).reduce((a, m) => a + m.votos.MC, 0);
assert.ok(Math.abs(votosMC - mcMunicipal) / mcMunicipal < 0.01, 'las secciones suman (casi) lo que reporta el cómputo municipal');
// brecha total = meta - base, y cada municipio suma sus secciones
assert.ok(Math.abs(real.total.brecha - (real.total.meta - real.total.base)) < 1e-6);
const sumaMun = real.municipios.reduce((a, m) => a + m.brecha, 0);
assert.ok(Math.abs(sumaMun - real.total.brecha) < 1e-6);
// los segmentos nunca son negativos
real.secciones.forEach((x) => Object.values(x.segmentos).forEach((v) => assert.ok(v >= 0)));

/* ── 4. Versionado: las diferencias dicen qué cambió ── */
const c2 = JSON.parse(JSON.stringify(cfg)); c2.meta.valor = 48; c2.meta.origen = 'equipo';
assert.deepStrictEqual(D.diferencias(cfg, c2).map((d) => d.campo).sort(), ['meta.origen', 'meta.valor']);
assert.deepStrictEqual(D.diferencias(cfg, cfg), []);

/* ── 5. La interfaz etiqueta DEMO (la vista usa Decision.camposDemo; aquí se revisa el texto fuente) ── */
const vista = fs.readFileSync(path.join(RAIZ, 'js/vistas/decision.js'), 'utf8');
assert.ok(/DEMO/.test(vista) && /camposDemo|\.demo/.test(vista), 'la vista declara DEMO cuando el resultado lo es');
assert.ok(/Proxy, sin encuesta|notaSegmentos/.test(vista), 'la vista etiqueta los segmentos como proxy');

/* ── 6. Fase 2: lo que dejó el pipeline concuerda con la fase 1 y respeta la regla real/DEMO ── */
const esc = leer('data/decision/escenarios.json');
const m = esc.metadata;
assert.strictEqual(m.procedencia, 'estimacion');
assert.ok(m.semilla && m.n >= 100, 'la corrida guarda semilla y N');
assert.ok(m.version_supuestos_fase1 && m.version_supuestos_escenarios, 'la corrida guarda las versiones de supuestos usadas');
assert.strictEqual(m.etiqueta, 'Sin validar', 'sin resultados 2021 por sección no se puede validar');
assert.strictEqual(m.validacion.estado, 'sin_validar');
// misma aritmética que la pantalla de la fase 1: con la config con que se corrió, base y brecha coinciden
const fase1 = D.calcular(datos, cfg);
assert.ok(Math.abs(esc.determinista.base - fase1.total.base) < 1e-3, 'el pipeline reproduce la base de la fase 1');
assert.ok(Math.abs(esc.determinista.brecha - fase1.total.brecha) < 1e-3, 'el pipeline reproduce la brecha de la fase 1');
// real/DEMO: los campos demo de la fase 1 y de los rangos de ejemplo pasan al resultado y lo marcan
assert.strictEqual(m.demo, true);
cfg && D.camposDemo(cfg).forEach((c) => assert.ok(m.campos_demo.includes('fase1.' + c), 'falta marcar como demo: ' + c));
assert.ok(m.campos_demo.some((c) => c.startsWith('supuestos_escenarios.')), 'los rangos de ejemplo se declaran DEMO');
const escCfg = leer('data/decision/escenarios_config.json');
['adverso', 'base', 'optimista'].forEach((k) => assert.strictEqual(escCfg.escenarios[k].origen, 'demo', 'los rangos distribuidos son de ejemplo: ' + k));
['adverso', 'base', 'optimista'].forEach((k) => {
  const e = esc.escenarios[k].sin_intervenciones;
  assert.ok(e.prob_cerrar_brecha >= 0 && e.prob_cerrar_brecha <= 1 && e.intervalo_brecha_90[0] <= e.brecha.media && e.brecha.media <= e.intervalo_brecha_90[1]);
});
// ninguna intervención sin efecto entró al escenario
assert.ok(esc.intervenciones.incluidas.every((i) => i.efecto_esperado_votos && i.efecto_esperado_votos.length === 3));
// la vista declara DEMO en tareas e intervenciones y Sin validar en los escenarios, y no inventa efectos
const v2 = fs.readFileSync(path.join(RAIZ, 'js/vistas/decision_fase2.js'), 'utf8');
assert.ok(/t\.demo \? demoBadge\(\)/.test(v2) && /i\.demo \? demoBadge\(\)/.test(v2), 'tareas e intervenciones demo llevan la etiqueta DEMO');
assert.ok(/m\.etiqueta/.test(v2) && /Sin efecto: no entra al escenario/.test(v2), 'la vista muestra Sin validar y el aviso de intervenciones sin efecto');
assert.ok(!/efecto_esperado_votos:\s*\{\s*min:\s*\d/.test(v2), 'la vista no trae efectos por defecto');

console.log('decision.prueba.js: todo en orden');
