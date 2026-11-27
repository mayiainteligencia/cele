// Secciones electorales reales -> GeoJSON por municipio, carga bajo demanda.
//
//   node scripts/build-secciones.mjs <carpeta con los shapefiles del INE> [--out public/geo/secciones]
//
// Entrada: el Marco Geográfico Electoral del INE (shapefile de secciones, uno por entidad; .shp + .dbf + .prj).
//          Campos que usa: SECCION (obligatorio), ENTIDAD (o 2 dígitos al inicio del nombre del archivo) y TIPO (opcional).
// Salida:  {out}/{estado_id}/{municipio_id}.json  y  {out}/index.json (qué municipios tienen polígonos reales).
//
// 1. mapshaper reproyecta a WGS84 y simplifica CON TOPOLOGÍA (arcos compartidos: sin huecos ni traslapes entre secciones).
// 2. Cada sección se asigna al municipio de ceNetwork (public/geo/municipios) con el que más se traslapa y se recorta a su
//    polígono: el borde exterior coincide exacto con el límite municipal de ceNetwork.
// 3. Se calcula el punto interior de rotulado (polylabel) y se guarda en la propiedad `lab`.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mapshaper from 'mapshaper';
import polygonClipping from 'polygon-clipping';
import polylabel from 'polylabel';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const outArg = args.indexOf('--out');
const OUT = path.resolve(outArg >= 0 ? args[outArg + 1] : path.join(ROOT, 'public/geo/secciones'));
const SIMPLIFY = process.env.SIMPLIFY || '12%';   // % de vértices que se conservan
const inDir = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--out');
if (!inDir) { console.error('Uso: node scripts/build-secciones.mjs <carpeta-con-shapefiles> [--out carpeta]'); process.exit(1); }

const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const shps = walk(path.resolve(inDir)).filter((f) => /\.shp$/i.test(f));
if (!shps.length) { console.error(`No hay archivos .shp en ${inDir}`); process.exit(1); }

const states = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/geo/mx_estados.geojson'), 'utf8')).features.map((f) => f.properties);
const parts = (g) => (g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : []);
const ringArea = (r) => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] + r[i][0]) * (r[j][1] - r[i][1]); return a / 2; };
const area = (mp) => mp.reduce((s, p) => s + Math.abs(ringArea(p[0])) - p.slice(1).reduce((h, r) => h + Math.abs(ringArea(r)), 0), 0);
const bbox = (mp) => { let w = 180, s = 90, e = -180, n = -90; for (const p of mp) for (const [x, y] of p[0]) { w = Math.min(w, x); e = Math.max(e, x); s = Math.min(s, y); n = Math.max(n, y); } return [w, s, e, n]; };
const meets = (a, b) => a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1];
const r5 = (v) => Math.round(v * 1e5) / 1e5;
const roundMp = (mp) => mp.map((p) => p.map((r) => r.map(([x, y]) => [r5(x), r5(y)])));

fs.mkdirSync(OUT, { recursive: true });
const manifestPath = path.join(OUT, 'index.json');
const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : {};
const tmp = fs.mkdtempSync(path.join(OUT, '.tmp-'));

for (const shp of shps) {
  console.log(`\n${path.basename(shp)}`);
  // reproyección + simplificación con topología
  const res = await mapshaper.applyCommands(
    `-i ${JSON.stringify(shp)} encoding=utf8 -proj wgs84 -simplify visvalingam ${SIMPLIFY} keep-shapes -o ${JSON.stringify(path.join(tmp, 'wgs84.json'))} format=geojson precision=0.000001`, {});
  const fc = JSON.parse(Object.values(res)[0].toString());
  const key = (p, k) => p[Object.keys(p).find((x) => x.toLowerCase() === k)];
  const secs = fc.features.filter((f) => f.geometry && key(f.properties, 'seccion') != null)
    .map((f) => ({ id: String(Number(key(f.properties, 'seccion'))), tipo: key(f.properties, 'tipo') ?? null, ent: key(f.properties, 'entidad'), mp: parts(f.geometry) }));
  if (!secs.length) { console.error('  sin campo SECCION: se omite'); continue; }
  const entId = String(secs[0].ent ?? path.basename(shp).match(/^(\d{1,2})/)?.[1] ?? '').padStart(2, '0');
  const st = states.find((s) => s.estado_id === entId);
  if (!st) { console.error(`  no se pudo determinar la entidad (${entId}): se omite`); continue; }
  const muns = JSON.parse(fs.readFileSync(path.join(ROOT, `public/geo/municipios/${st.slug}.json`), 'utf8')).features
    .map((f) => ({ id: f.properties.municipio_id, name: f.properties.nombre, mp: parts(f.geometry) })).map((m) => ({ ...m, box: bbox(m.mp), a: area(m.mp) }));
  console.log(`  ${st.nombre}: ${secs.length} secciones, ${muns.length} municipios`);

  // cada sección va al municipio con el que más se traslapa
  const byMun = new Map();
  for (const s of secs) {
    const sb = bbox(s.mp); let best = null;
    for (const m of muns) {
      if (!meets(sb, m.box)) continue;
      const ov = area(polygonClipping.intersection(s.mp, m.mp));
      if (ov > 0 && (!best || ov > best.ov)) best = { m, ov };
    }
    if (!best) continue;
    const geom = polygonClipping.intersection(s.mp, best.m.mp);
    if (!geom.length) continue;
    (byMun.get(best.m.id) ?? byMun.set(best.m.id, []).get(best.m.id)).push({ s, geom });
  }

  fs.mkdirSync(path.join(OUT, entId), { recursive: true });
  for (const m of muns) {
    const list = byMun.get(m.id);
    if (!list?.length) { console.log(`  ${m.id} ${m.name}: sin secciones (se usará la forma aproximada)`); continue; }
    const features = list.map(({ s, geom }) => {
      const big = geom.reduce((a, b) => (Math.abs(ringArea(b[0])) > Math.abs(ringArea(a[0])) ? b : a));
      const lab = polylabel(big, 0.00005);
      const mp = roundMp(geom);
      return { type: 'Feature', properties: { seccion: s.id, ...(s.tipo ? { tipo: s.tipo } : {}), lab: [r5(lab[0]), r5(lab[1])] },
        geometry: mp.length === 1 ? { type: 'Polygon', coordinates: mp[0] } : { type: 'MultiPolygon', coordinates: mp } };
    }).sort((a, b) => Number(a.properties.seccion) - Number(b.properties.seccion));
    const cover = list.reduce((t, { geom }) => t + area(geom), 0) / m.a;
    fs.writeFileSync(path.join(OUT, entId, `${m.id}.json`), JSON.stringify({ type: 'FeatureCollection', features }));
    manifest[m.id] = { n: features.length };
    console.log(`  ${m.id} ${m.name}: ${features.length} secciones, cubren ${(cover * 100).toFixed(1)} % del municipio`);
  }
}
fs.writeFileSync(manifestPath, JSON.stringify(manifest));
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`\nListo. ${Object.keys(manifest).length} municipios con polígonos reales en ${OUT}`);
