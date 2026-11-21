"""Centro de decisión (Cerebro Electoral, fase 2): intervenciones, tareas, bitácora y corridas de escenarios.
Persistencia: el mismo almacén de monitoreo.py (Firestore si hay credenciales, JSON local en .cache/monitoreo si no). Solo datos agregados:
ninguna entidad de este módulo guarda datos personales. Los escenarios los calcula el pipeline (backend/datalab/pipeline/build_escenarios.py)."""
from datetime import datetime, timezone
import importlib.util
import json
from pathlib import Path
from typing import Any, Dict, List, Optional
import uuid

from social import historial
from social.monitoreo import _Store

INTERV, TAREAS, BIT, CORRIDAS, CONFIG = (_Store(n) for n in ("decision_intervenciones", "decision_tareas", "decision_bitacora", "decision_corridas", "decision_config"))
ESTADOS = ("planeada", "en curso", "completada", "medida")
TIPOS = ("visita territorial", "contenido", "evento", "respuesta a alerta")
RAIZ = Path(__file__).resolve().parents[3]
PIPELINE = RAIZ / "backend" / "datalab" / "pipeline" / "build_escenarios.py"
DATOS = RAIZ / "frontend" / "data" / "decision"


def _ahora() -> str:
    return datetime.now(timezone.utc).isoformat()


def _nuevo_id() -> str:
    return uuid.uuid4().hex[:10]


def bitacora(por: str, accion: str, entidad: str, eid: str, campo: str = "", antes: Any = None, despues: Any = None, demo: bool = False) -> None:
    BIT.poner({"id": f"{_ahora()}-{_nuevo_id()}", "fecha": _ahora(), "por": (por or "Sin nombre").strip()[:60], "accion": accion, "entidad": entidad, "entidad_id": eid,
               "campo": campo, "antes": antes, "despues": despues, "demo": demo})


def listar_bitacora(limite: int = 100) -> List[Dict[str, Any]]:
    return sorted(BIT.todos(), key=lambda b: b["fecha"], reverse=True)[:limite]


# ───────── efecto esperado: supuesto del equipo, nunca un valor por defecto ─────────
def normalizar_efecto(e: Any) -> Optional[Dict[str, float]]:
    """None si está vacío. {min, moda, max} si es válido; ValueError si es incoherente."""
    if e in (None, "", {}):
        return None
    if isinstance(e, (int, float)) and not isinstance(e, bool):
        return {"min": float(e), "moda": float(e), "max": float(e)}
    if not isinstance(e, dict) or e.get("moda") in (None, ""):
        raise ValueError("El efecto esperado necesita al menos la moda (votos esperados).")
    moda = float(e["moda"])
    lo = float(e["min"]) if e.get("min") not in (None, "") else moda
    hi = float(e["max"]) if e.get("max") not in (None, "") else moda
    if not lo <= moda <= hi:
        raise ValueError("El efecto debe cumplir mínimo <= moda <= máximo.")
    return {"min": lo, "moda": moda, "max": hi}


CAMPOS_INTERV = ("nombre", "tipo", "costo", "presupuesto", "responsable", "fecha", "canal", "territorio", "efecto_esperado_votos", "notas", "estado")


def _limpiar_interv(d: Dict[str, Any], previo: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    out = dict(previo or {})
    for k in CAMPOS_INTERV:
        if k in d:
            out[k] = d[k]
    if not (out.get("nombre") or "").strip():
        raise ValueError("La intervención necesita un nombre.")
    if out.get("tipo") not in TIPOS:
        raise ValueError(f"Tipo inválido: elige uno de {', '.join(TIPOS)}.")
    for k in ("costo", "presupuesto"):
        if out.get(k) in ("", None):
            out[k] = None
        elif float(out[k]) < 0:
            raise ValueError(f"{k} no puede ser negativo.")
        else:
            out[k] = float(out[k])
    out["efecto_esperado_votos"] = normalizar_efecto(out.get("efecto_esperado_votos"))
    t = out.get("territorio") or {}
    if t and t.get("tipo") not in ("estado", "municipio", "seccion"):
        raise ValueError("El territorio debe ser estado, municipio o sección (datos agregados).")
    out["territorio"] = t or None
    out.setdefault("estado", "planeada")
    return out


def crear_intervencion(d: Dict[str, Any], por: str) -> Dict[str, Any]:
    doc = _limpiar_interv(d)
    doc.update({"id": _nuevo_id(), "creada": _ahora(), "actualizada": _ahora(), "por": por, "demo": bool(d.get("demo"))})
    INTERV.poner(doc)
    bitacora(por, "crear", "intervención", doc["id"], "nombre", None, doc["nombre"], doc["demo"])
    return doc


def actualizar_intervencion(iid: str, cambios: Dict[str, Any], por: str) -> Optional[Dict[str, Any]]:
    previo = next((x for x in INTERV.todos() if x["id"] == iid), None)
    if previo is None:
        return None
    nuevo = _limpiar_interv(cambios, previo)
    nuevo.update({"actualizada": _ahora(), "por": por})
    for k in CAMPOS_INTERV:
        if previo.get(k) != nuevo.get(k):
            bitacora(por, "cambiar", "intervención", iid, k, previo.get(k), nuevo.get(k), bool(previo.get("demo")))
    INTERV.poner(nuevo)
    return nuevo


def listar_intervenciones() -> List[Dict[str, Any]]:
    return sorted(INTERV.todos(), key=lambda x: x["creada"])


# ───────── tareas ─────────
def crear_tarea(d: Dict[str, Any], por: str) -> Dict[str, Any]:
    titulo = (d.get("titulo") or "").strip()
    if not titulo:
        raise ValueError("La tarea necesita un título.")
    t = d.get("territorio") or None
    if t and t.get("tipo") not in ("estado", "municipio", "seccion"):
        raise ValueError("El territorio debe ser estado, municipio o sección (datos agregados).")
    doc = {"id": _nuevo_id(), "titulo": titulo[:160], "estado": "planeada", "origen": d.get("origen") or {"tipo": "manual"}, "territorio": t, "intervencion_id": d.get("intervencion_id"),
           "responsable": (d.get("responsable") or "").strip()[:60] or None, "fecha": d.get("fecha") or None, "canal": d.get("canal") or None,
           "creada": _ahora(), "actualizada": _ahora(), "por": por, "demo": bool(d.get("demo"))}
    TAREAS.poner(doc)
    bitacora(por, "crear", "tarea", doc["id"], "titulo", None, doc["titulo"], doc["demo"])
    return doc


def cambiar_tarea(tid: str, cambios: Dict[str, Any], por: str) -> Optional[Dict[str, Any]]:
    previo = next((x for x in TAREAS.todos() if x["id"] == tid), None)
    if previo is None:
        return None
    nuevo = dict(previo)
    for k in ("titulo", "estado", "responsable", "fecha", "canal", "intervencion_id", "territorio"):
        if k in cambios:
            nuevo[k] = cambios[k]
    if nuevo["estado"] not in ESTADOS:
        raise ValueError(f"Estado inválido: elige uno de {', '.join(ESTADOS)}.")
    nuevo.update({"actualizada": _ahora(), "por": por})
    for k in ("titulo", "estado", "responsable", "fecha", "canal", "intervencion_id", "territorio"):
        if previo.get(k) != nuevo.get(k):
            bitacora(por, "cambiar", "tarea", tid, k, previo.get(k), nuevo.get(k), bool(previo.get("demo")))
    TAREAS.poner(nuevo)
    return nuevo


def listar_tareas() -> List[Dict[str, Any]]:
    return sorted(TAREAS.todos(), key=lambda x: x["creada"], reverse=True)


def tarea_desde_alerta(hid: str, aid: str, por: str) -> Dict[str, Any]:
    """Un clic desde una alerta de ceNetwork. Si ya hay una tarea para esa alerta, la devuelve (no duplica)."""
    for t in TAREAS.todos():
        o = t.get("origen") or {}
        if o.get("tipo") == "alerta" and o.get("hid") == hid and o.get("aid") == aid:
            return {**t, "existente": True}
    e = historial.obtener(hid)
    a = next((x for x in ((e or {}).get("resumen", {}).get("alertas") or []) if x["id"] == aid), None)
    if a is None:
        raise LookupError("Alerta no encontrada.")
    alc = (e.get("alcance") or {})
    terr = {"tipo": "municipio", "clave": alc.get("municipio_id"), "nombre": alc.get("texto")} if alc.get("nivel") == "municipio" and alc.get("municipio_id") else {"tipo": "estado", "clave": alc.get("estado_id"), "nombre": alc.get("texto")}
    return crear_tarea({"titulo": f"Responder: {a['titulo']}", "origen": {"tipo": "alerta", "hid": hid, "aid": aid, "titulo": a["titulo"], "tema": e.get("tema"), "nivel": a.get("nivel")}, "territorio": terr,
                        "canal": (a.get("plataformas") or [None])[0]}, por)


def tarea_desde_oportunidad(d: Dict[str, Any], por: str) -> Dict[str, Any]:
    """Un clic desde el mapa de oportunidades (sección o municipio). Dedupe por territorio."""
    t = d.get("territorio") or {}
    for x in TAREAS.todos():
        o = x.get("origen") or {}
        if o.get("tipo") == "oportunidad" and (x.get("territorio") or {}).get("clave") == t.get("clave") and x.get("estado") != "medida":
            return {**x, "existente": True}
    nombre = t.get("nombre") or t.get("clave")
    return crear_tarea({"titulo": f"Intervenir en {nombre}", "origen": {"tipo": "oportunidad", "puntaje": d.get("puntaje"), "brecha": d.get("brecha"), "proxy": "Proxy, sin encuesta"},
                        "territorio": t, "demo": bool(d.get("demo"))}, por)


# ───────── supuestos de los escenarios (versionados) ─────────
def _rangos_validos(c: Dict[str, Any]) -> None:
    esc = c.get("escenarios") or {}
    if set(esc) != {"adverso", "base", "optimista"}:
        raise ValueError("Se esperan los tres escenarios: adverso, base y optimista.")
    for k, e in esc.items():
        for p in ("participacion_delta_pp", "retencion_pct", "conversion_pct"):
            r = e.get(p)
            if not (isinstance(r, list) and len(r) == 3 and r[0] <= r[1] <= r[2]):
                raise ValueError(f"{k}.{p}: se espera [mínimo, moda, máximo] con mínimo <= moda <= máximo.")
    if not 100 <= int(c.get("n", 0)) <= 200_000:
        raise ValueError("N debe estar entre 100 y 200,000.")


def config_escenarios() -> Dict[str, Any]:
    guardada = next((x for x in CONFIG.todos() if x["id"] == "escenarios"), None)
    return guardada["config"] if guardada else json.loads((DATOS / "escenarios_config.json").read_text(encoding="utf-8"))


def guardar_config_escenarios(nueva: Dict[str, Any], por: str) -> Dict[str, Any]:
    _rangos_validos(nueva)
    previo = config_escenarios()
    nueva = {**nueva, "version": int(previo.get("version", 1)) + 1}
    for k, e in nueva["escenarios"].items():   # editar un rango equivale a que el equipo lo defina: deja de ser demo
        if e != previo["escenarios"][k]:
            e["origen"] = "equipo"
            for p in ("participacion_delta_pp", "retencion_pct", "conversion_pct"):
                if e.get(p) != previo["escenarios"][k].get(p):
                    bitacora(por, "cambiar", "supuesto de escenario", f"{k}.{p}", p, previo["escenarios"][k].get(p), e.get(p))
    if nueva.get("n") != previo.get("n"):
        bitacora(por, "cambiar", "supuesto de escenario", "n", "n", previo.get("n"), nueva.get("n"))
    CONFIG.poner({"id": "escenarios", "config": nueva, "actualizada": _ahora(), "por": por})
    return nueva


# ───────── corridas ─────────
def _pipeline():
    spec = importlib.util.spec_from_file_location("build_escenarios", PIPELINE)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)   # type: ignore[union-attr]
    return mod


def correr_escenarios(config_fase1: Optional[Dict[str, Any]], n: Optional[int], semilla: Optional[int], por: str) -> Dict[str, Any]:
    """Importa y ejecuta el mismo módulo del pipeline. Guarda la corrida (semilla, N, versiones de supuestos) para que la interfaz la lea."""
    mod = _pipeline()
    cfg = config_fase1 or json.loads((DATOS / "campeche_config.json").read_text(encoding="utf-8"))
    esc = config_escenarios()
    intervenciones = [i for i in listar_intervenciones() if i.get("estado") != "cancelada"]
    res = mod.correr(cfg, esc, intervenciones, n, semilla, version_fase1=cfg.get("version"))
    doc = {"id": res["metadata"]["fecha_corrida"], "por": por, "resultado": res}
    CORRIDAS.poner(doc)
    bitacora(por, "correr", "escenarios", doc["id"], "semilla/N", None, f"{res['metadata']['semilla']}/{res['metadata']['n']}", res["metadata"]["demo"])
    return res


def ultima_corrida() -> Optional[Dict[str, Any]]:
    cs = sorted(CORRIDAS.todos(), key=lambda c: c["id"], reverse=True)
    return cs[0] if cs else None


# ───────── demo (siempre marcado, siempre reversible) ─────────
DEMO_INTERV = [
    {"nombre": "Visita territorial en Hopelchén (EJEMPLO)", "tipo": "visita territorial", "canal": "campo", "responsable": "Equipo de campo (DEMO)", "costo": 20000, "presupuesto": 25000,
     "territorio": {"tipo": "municipio", "clave": "04006", "nombre": "Hopelchén"}, "efecto_esperado_votos": {"min": 200, "moda": 500, "max": 900}},
    {"nombre": "Contenido de gestión en Champotón (EJEMPLO)", "tipo": "contenido", "canal": "facebook", "responsable": "Comunicación (DEMO)", "costo": 8000, "presupuesto": 10000,
     "territorio": {"tipo": "municipio", "clave": "04004", "nombre": "Champotón"}, "efecto_esperado_votos": None},
]


def sembrar_demo(por: str) -> Dict[str, Any]:
    quitar_demo(por, silencioso=True)
    ints = [crear_intervencion({**d, "demo": True}, por) for d in DEMO_INTERV]
    tareas = [crear_tarea({"titulo": f"Ejecutar: {i['nombre']}", "intervencion_id": i["id"], "territorio": i["territorio"], "responsable": i["responsable"], "canal": i["canal"], "demo": True,
                           "origen": {"tipo": "demo"}}, por) for i in ints]
    return {"intervenciones": len(ints), "tareas": len(tareas)}


def quitar_demo(por: str, silencioso: bool = False) -> Dict[str, int]:
    n_i = n_t = 0
    for i in INTERV.todos():
        if i.get("demo"):
            INTERV.quitar(i["id"]); n_i += 1
    for t in TAREAS.todos():
        if t.get("demo"):
            TAREAS.quitar(t["id"]); n_t += 1
    if not silencioso:
        bitacora(por, "quitar demo", "demo", "demo", "registros", None, n_i + n_t, True)
    return {"intervenciones": n_i, "tareas": n_t}
