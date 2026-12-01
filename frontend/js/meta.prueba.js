/* Fórmulas de Meta de campaña, comprobadas a mano. node frontend/js/meta.prueba.js */
const assert = require('assert');
const M = require('./meta.js');
const cerca = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' != ' + b);

/* Dos secciones con resultado y una sin histórico.
   Lista 2024: 1000 + 500 = 1500; total vigente 3000 -> escala 2.
   S1: lista 2000, S2: lista 1000. Participación 50 % -> esperados 1000 y 500.
   Rival B: S1 40/100 = 40 % -> 400; S2 60/100 -> 300. Margen 2 pp: +20 y +10.
   Meta S1 = 420, S2 = 310; estado 730 sobre 1500 esperados. */
const datos = {
  resultados: {
    1: { lista_nominal: 1000, total: 600, validos: 100, casillas: 4, bloques: { A: 50, B: 40 } },
    2: { lista_nominal: 500, total: 100, validos: 100, casillas: 2, bloques: { A: 30, B: 60 } },
  },
  catalogo: {
    1: { cve_mun: 'M1', nombre_municipio: 'Uno', distrito_local: 1 },
    2: { cve_mun: 'M1', nombre_municipio: 'Uno', distrito_local: 2 },
    3: { cve_mun: 'M2', nombre_municipio: 'Dos', distrito_local: 2 },
  },
  encuesta: { distancia_a_2024: { pct_encuesta_ultimos_3m: { A: 40 }, diferencia_pp: { A: 5 } } },
  bloque: 'A',
};
const P = (o) => Object.assign({
  lista_nominal: { valor: 3000 }, participacion_pct: { valor: 50 }, participacion_2024: { valor: false }, margen_pp: { valor: 2 },
  sesgo_pp: { valor: null }, rep_por_casilla: { valor: 1 }, pago_rep_min: { valor: 100 }, pago_rep_max: { valor: 200 },
  personas_estructura: { valor: null }, pago_estructura: { valor: null }, dias_estructura: { valor: null },
  transporte_incluir: { valor: false }, transporte_monto: { valor: null },
}, o);

let r = M.calcular(datos, P(), 'B');
const [s1, s2, s3] = r.secciones;
cerca(s1.lista, 2000); cerca(s1.esperados, 1000); cerca(s1.rival, 400); cerca(s1.meta, 420); cerca(s1.pctMeta, 0.42);
cerca(s2.meta, 310);
assert.strictEqual(s3.sinHistorico, true); assert.strictEqual(s3.meta, undefined);
cerca(r.estado.meta, 730); cerca(r.estado.pctMeta, 730 / 1500);
// Hacia arriba: distrito 2 = S2 sola (S3 no suma); municipio M1 = S1 + S2.
cerca(r.distrito.find((d) => d.id === 2).meta, 310); cerca(r.municipio.find((m) => m.id === 'M1').meta, 730);
assert.strictEqual(r.distrito.find((d) => d.id === 2).sinHistorico, 1);
// Brecha: encuesta 40 % - sesgo 5 pp (por defecto, del dato) = 35 % x 1500 = 525; 730 - 525 = 205.
cerca(r.estado.encuesta.votos, 525); cerca(r.estado.brecha, 205);
// Sesgo editable: 0 -> 40 % x 1500 = 600; brecha 130.
cerca(M.calcular(datos, P({ sesgo_pp: { valor: 0 } }), 'B').estado.brecha, 130);
// Representantes: 6 casillas x 1 x 100..200.
cerca(r.estado.rep_min, 600); cerca(r.estado.rep_max, 1200);
// Estructura vacía -> null; completa -> personas x pago x días; costo por voto = estructura / brecha.
assert.strictEqual(r.estado.estructura, null); assert.strictEqual(r.estado.costoPorVoto, null);
r = M.calcular(datos, P({ personas_estructura: { valor: 10 }, pago_estructura: { valor: 100 }, dias_estructura: { valor: 5 } }), 'B');
cerca(r.estado.estructura, 5000); cerca(r.estado.costoPorVoto, 5000 / 205);
// Margen vacío: meta = rival y aviso.
r = M.calcular(datos, P({ margen_pp: { valor: null } }), 'B');
cerca(r.estado.meta, 700); assert.ok(r.avisos.length === 1);
// Participación 2024 por sección: S1 600/1000, S2 100/500.
r = M.calcular(datos, P({ participacion_2024: { valor: true }, margen_pp: { valor: 0 } }), 'B');
cerca(r.secciones[0].esperados, 1200); cerca(r.secciones[1].esperados, 200);
// Escenarios: solo cambian parámetros.
const e = M.escenarios(datos, P(), { base: { cambios: {} }, alto: { cambios: { participacion_pct: 100 } } }, 'B');
cerca(e.base.esperados, 1500); cerca(e.alto.esperados, 3000);
// Marcador: A 40 % - sesgo 5 = 35 % x 1500 = 525; B (sin dato en la encuesta de prueba) usa su propia diferencia.
datos.encuesta.distancia_a_2024.pct_encuesta_ultimos_3m.B = 30; datos.encuesta.distancia_a_2024.diferencia_pp.B = 2;
const mk = M.marcador(datos, M.calcular(datos, P(), 'B').estado, 'B');
cerca(mk.propio.votos, 525); cerca(mk.rival.votos, 28 * 15);
console.log('meta.prueba.js: todo bien');
