"""Pruebas del Centro de decisión (fase 2) sin red: intervenciones, tareas, bitácora, escenarios con semilla y la separación real/DEMO.
Uso: venv/bin/python tests/test_decision.py   (usa un almacén temporal; no toca .cache)"""
import copy, json, os, sys, tempfile
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
os.environ.pop("API_TOKEN", None)
from fastapi.testclient import TestClient  # noqa: E402
import main  # noqa: E402
from social import decision, historial, monitoreo  # noqa: E402

monitoreo.DIR = Path(tempfile.mkdtemp())
historial.DIR = Path(tempfile.mkdtemp())
c = TestClient(main.app)
H = {"X-Usuario": "Ana"}
N = 1500


def pruebas():
    # ── intervenciones: el efecto es un supuesto del equipo, sin valor por defecto ──
    r = c.post("/decision/intervenciones", json={"nombre": "Visita", "tipo": "visita territorial", "costo": 100, "presupuesto": 200, "territorio": {"tipo": "municipio", "clave": "04002", "nombre": "Campeche"}}, headers=H)
    assert r.status_code == 200 and r.json()["efecto_esperado_votos"] is None, r.text
    iv = r.json()
    assert c.post("/decision/intervenciones", json={"nombre": "X", "tipo": "inventado"}, headers=H).status_code == 422
    assert c.post("/decision/intervenciones", json={"nombre": "X", "tipo": "evento", "efecto_esperado_votos": {"min": 9, "moda": 5, "max": 7}}, headers=H).status_code == 422
    assert c.post("/decision/intervenciones", json={"nombre": "X", "tipo": "evento", "territorio": {"tipo": "persona"}}, headers=H).status_code == 422   # solo agregados
    # ── escenarios: sin efecto, no entra y lo dice; con efecto, entra y reduce la brecha ──
    cfg = json.loads((decision.DATOS / "campeche_config.json").read_text())
    r1 = c.post("/decision/escenarios/corridas", json={"config": cfg, "n": N, "semilla": 7, "por": "Ana"}).json()
    assert r1["intervenciones"]["excluidas"][0]["id"] == iv["id"] and "no se inventa" in r1["intervenciones"]["excluidas"][0]["motivo"] and not r1["intervenciones"]["incluidas"]
    assert r1["metadata"]["etiqueta"] == "Sin validar" and r1["metadata"]["semilla"] == 7 and r1["metadata"]["n"] == N and r1["metadata"]["demo"] is True
    r1b = c.post("/decision/escenarios/corridas", json={"config": cfg, "n": N, "semilla": 7}).json()
    assert r1["escenarios"] == r1b["escenarios"], "misma semilla y N: los mismos números"
    assert c.post("/decision/escenarios/corridas", json={"config": cfg, "n": 5}).status_code == 422
    c.put(f"/decision/intervenciones/{iv['id']}", json={"efecto_esperado_votos": {"min": 100, "moda": 400, "max": 700}}, headers=H)
    r2 = c.post("/decision/escenarios/corridas", json={"config": cfg, "n": N, "semilla": 7}).json()
    assert r2["intervenciones"]["incluidas"][0]["id"] == iv["id"] and r2["escenarios"]["base"]["con_intervenciones"]["brecha"]["media"] < r2["escenarios"]["base"]["sin_intervenciones"]["brecha"]["media"]
    assert r2["escenarios"]["base"]["sin_intervenciones"] == r1["escenarios"]["base"]["sin_intervenciones"], "el efecto no altera el escenario sin intervenciones"
    ult = c.get("/decision/escenarios").json()
    assert ult["corrida"]["metadata"]["fecha_corrida"] == r2["metadata"]["fecha_corrida"] and ult["config"]["version"] == 1, "la interfaz lee la última corrida guardada"
    # ── supuestos de escenarios: versionados, validados, con bitácora ──
    nueva = copy.deepcopy(ult["config"]); nueva["escenarios"]["base"]["conversion_pct"] = [4, 7, 10]
    g = c.put("/decision/escenarios/config", json={**nueva, "por": "Luis"}).json()
    assert g["version"] == 2 and g["escenarios"]["base"]["origen"] == "equipo" and g["escenarios"]["adverso"]["origen"] == "demo", "solo lo editado deja de ser demo"
    malo = copy.deepcopy(g); malo["escenarios"]["base"]["retencion_pct"] = [99, 90, 100]
    assert c.put("/decision/escenarios/config", json=malo).status_code == 422
    r3 = c.post("/decision/escenarios/corridas", json={"config": cfg, "n": N, "semilla": 7}).json()
    assert r3["metadata"]["version_supuestos_escenarios"] == 2 and any(x.startswith("supuestos_escenarios.escenarios.adverso") for x in r3["metadata"]["campos_demo"]) and not any("supuestos_escenarios.escenarios.base" in x for x in r3["metadata"]["campos_demo"])
    # ── tareas: desde oportunidad (sin duplicar), estados y bitácora ──
    t = c.post("/decision/tareas", json={"origen": {"tipo": "oportunidad"}, "territorio": {"tipo": "seccion", "clave": "230", "nombre": "Sección 230"}, "puntaje": 64.4, "brecha": 621}, headers=H).json()
    assert t["estado"] == "planeada" and t["origen"]["proxy"] == "Proxy, sin encuesta" and not t["demo"]
    t2 = c.post("/decision/tareas", json={"origen": {"tipo": "oportunidad"}, "territorio": {"tipo": "seccion", "clave": "230"}}, headers=H).json()
    assert t2["id"] == t["id"] and t2["existente"], "un clic repetido no duplica la tarea"
    for e in ("en curso", "completada", "medida"):
        assert c.put(f"/decision/tareas/{t['id']}", json={"estado": e}, headers=H).json()["estado"] == e
    assert c.put(f"/decision/tareas/{t['id']}", json={"estado": "inventado"}, headers=H).status_code == 422
    # ── tarea desde una alerta de ceNetwork ──
    alerta = {"id": "a1", "scope": "h1", "nivel": "critica", "titulo": "Ataque en redes: 38 menciones", "plataformas": ["x"], "estado": "nueva"}
    historial.guardar({"id": "h1", "relevantes_posts": 1, "posts_recientes": [], "query": {"tema": "Seguridad"}, "posts_fuente": [1], "alertas": [alerta]}, "Seguridad", "tema", {"nivel": "municipio", "municipio_id": "04002", "texto": "Campeche"})
    ta = c.post("/decision/tareas", json={"origen": {"tipo": "alerta", "hid": "h1", "aid": "a1"}}, headers=H).json()
    assert ta["titulo"].startswith("Responder:") and ta["origen"]["aid"] == "a1" and ta["territorio"]["clave"] == "04002" and ta["canal"] == "x"
    assert c.post("/decision/tareas", json={"origen": {"tipo": "alerta", "hid": "h1", "aid": "a1"}}, headers=H).json()["existente"]
    assert c.post("/decision/tareas", json={"origen": {"tipo": "alerta", "hid": "h1", "aid": "nada"}}, headers=H).status_code == 404
    b = c.get("/decision/bitacora").json()
    cambios = [x for x in b if x["entidad"] == "tarea" and x["entidad_id"] == t["id"] and x["campo"] == "estado"]
    assert len(cambios) == 3 and cambios[-1]["antes"] is None or cambios[0]["por"] == "Ana", cambios
    assert any(x["entidad"] == "supuesto de escenario" and x["por"] == "Luis" and x["campo"] == "conversion_pct" and x["despues"] == [4, 7, 10] for x in b), "quién cambió qué supuesto"
    # ── demo: siempre etiquetado, nunca mezclado con lo real, reversible ──
    reales_i, reales_t = len(c.get("/decision/intervenciones").json()["items"]), len(c.get("/decision/tareas").json()["items"])
    s = c.post("/decision/demo", json={}, headers=H).json()
    assert s["intervenciones"] == 2 and s["tareas"] == 2
    items = c.get("/decision/intervenciones").json()["items"]; tareas = c.get("/decision/tareas").json()["items"]
    assert sum(1 for i in items if i["demo"]) == 2 and sum(1 for i in items if not i["demo"]) == reales_i, "lo real conserva demo=false"
    assert all(x["demo"] for x in tareas if "EJEMPLO" in x["titulo"] or x["origen"].get("tipo") == "demo") and sum(1 for x in tareas if not x["demo"]) == reales_t
    rd = c.post("/decision/escenarios/corridas", json={"config": cfg, "n": N, "semilla": 7}).json()
    assert "intervenciones.demo" in rd["metadata"]["campos_demo"] and any(i["demo"] for i in rd["intervenciones"]["incluidas"]) and any("Sin efecto" in e["motivo"] for e in rd["intervenciones"]["excluidas"])
    assert c.post("/decision/demo", json={}, headers=H).json()["tareas"] == 2 and len([i for i in c.get("/decision/intervenciones").json()["items"] if i["demo"]]) == 2, "sembrar dos veces no duplica"
    q = c.delete("/decision/demo", headers=H).json()
    assert q["intervenciones"] == 2 and q["tareas"] == 2
    assert len(c.get("/decision/intervenciones").json()["items"]) == reales_i and len(c.get("/decision/tareas").json()["items"]) == reales_t, "quitar demo no toca lo real"
    print("OK: centro de decisión (fase 2)")


if __name__ == "__main__":
    pruebas()
