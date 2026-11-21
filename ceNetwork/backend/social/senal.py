"""Medidor de sentimiento social: índice 0 a 100 calculado en código (sin IA, sin Apify) solo con terceros no afines (ciudadano y medio, más sus comentarios).
indice = 50 + 50 x (peso_positivos - peso_negativos) / peso_total; peso = tipo x (1 + min(interacciones, tope) / escala). Configuración: config/sentimiento.json."""
import json
from pathlib import Path
from typing import Any, Dict, List, Optional

from social import historial, quesesabe

CFG = Path(__file__).resolve().parents[1] / "config" / "sentimiento.json"
NIVELES = [("favorable", "Favorable", "verde"), ("dividido", "Dividido", "ambar"), ("adverso", "Adverso", "rojo"), ("critico", "Crítico", "rojo")]
FORMULA = ("indice = 50 + 50 x (positivos - negativos) / total. Cada post o comentario de terceros suma 1 (los comentarios, la mitad), "
           "más un extra por interacción con tope por post para que uno viral no domine. Los neutros cuentan en el total.")


def cfg() -> Dict[str, Any]:
    return json.loads(CFG.read_text(encoding="utf-8"))


def inter(p: Dict[str, Any]) -> int:
    return int(p.get("likesCount") or 0) + int(p.get("commentsCount") or 0) + int(p.get("sharesCount") or 0)


def peso(p: Dict[str, Any], c: Optional[Dict[str, Any]] = None) -> float:
    c = c or cfg()
    base = c["peso_comentario"] if p.get("es_comentario") else c["peso_post"]
    return base * (1 + min(inter(p), c["tope_interaccion"]) / c["escala_interaccion"])


def nivel(indice: Optional[float], c: Optional[Dict[str, Any]] = None) -> Dict[str, str]:
    u = (c or cfg())["umbrales"]
    k = "sin_datos" if indice is None else "favorable" if indice >= u["favorable"] else "dividido" if indice >= u["dividido"] else "adverso" if indice >= u["adverso"] else "critico"
    for clave, etiqueta, color in NIVELES:
        if clave == k:
            return {"nivel": clave, "etiqueta": etiqueta, "color": color}
    return {"nivel": "sin_datos", "etiqueta": "Sin datos", "color": "gris"}


def calcular(resumen: Dict[str, Any], c: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    c = c or cfg()
    tp, tc = quesesabe.terceros(resumen)
    usados = [x for x in [*tp, *tc] if x.get("sentimiento") in ("pos", "neu", "neg")]
    npost, ncom = sum(1 for x in usados if not x.get("es_comentario")), sum(1 for x in usados if x.get("es_comentario"))
    conf = quesesabe.confianza(npost, ncom)
    w = {k: sum(peso(x, c) for x in usados if x["sentimiento"] == k) for k in ("pos", "neu", "neg")}
    total = sum(w.values())
    indice = int(50 + 50 * (w["pos"] - w["neg"]) / total + 0.5) if total else None   # redondeo hacia arriba en .5 (no el de Python, que va al par)
    def top(k: str) -> List[Dict[str, Any]]:
        return [{"texto": (x.get("text") or "")[:200], "url": x.get("url") or "", "plataforma": x.get("plataforma", "facebook"), "fuente": "comentario" if x.get("es_comentario") else x.get("tipo_fuente"),
                 "interacciones": inter(x), "peso": round(peso(x, c), 2), "pct": round(100 * peso(x, c) / total, 1)}
                for x in sorted((y for y in usados if y["sentimiento"] == k), key=lambda y: -peso(y, c))[:3]]
    per = resumen.get("periodo") or {}
    return {"indice": indice, **nivel(indice, c), "preliminar": conf["preliminar"], "confianza": conf, "base": {"posts": npost, "comentarios": ncom},
            "plataformas": sorted({x.get("plataforma", "facebook") for x in usados}), "periodo": per.get("etiqueta") or "periodo de la búsqueda", "formula": FORMULA,
            "pesos": {k: round(v, 2) for k, v in w.items()}, "positivos_top": top("pos"), "negativos_top": top("neg"),
            "negativos_pct": round(100 * w["neg"] / total) if total else 0}


def tendencia(actual: Optional[int], previo: Optional[int], c: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    if actual is None or previo is None:
        return {"direccion": "sin_dato", "delta": None, "previo": previo}
    d = actual - previo
    e = (c or cfg())["tendencia_estable"]
    return {"direccion": "sube" if d > e else "baja" if d < -e else "estable", "delta": d, "previo": previo}


def serie(hid: str, resumen: Dict[str, Any]) -> List[Dict[str, Any]]:
    """Índice de las búsquedas guardadas del mismo tema y modo, de la más antigua a la actual. Solo lee el historial."""
    actual = historial.obtener(hid) or {}
    tema, modo = (actual.get("tema") or "").strip().lower(), actual.get("modo")
    out = []
    for m in sorted((h for h in historial.listar() if (h.get("tema") or "").strip().lower() == tema and h.get("modo") == modo and h["id"] != hid), key=lambda h: h.get("fecha") or ""):
        e = historial.obtener(m["id"])
        if e:
            out.append({"id": m["id"], "fecha": e["fecha"], "indice": calcular(e["resumen"])["indice"]})
    out.append({"id": hid, "fecha": actual.get("fecha") or "", "indice": calcular(resumen)["indice"]})
    out.sort(key=lambda s: s["fecha"])
    return out[-cfg()["series_max"]:]


def panel(hid: str, resumen: Dict[str, Any]) -> Dict[str, Any]:
    c = cfg()
    s = calcular(resumen, c)
    ser = serie(hid, resumen)
    i = next((n for n, x in enumerate(ser) if x["id"] == hid), len(ser) - 1)
    previos = [x for x in ser[:i] if x["indice"] is not None]   # el periodo anterior es la búsqueda guardada inmediatamente previa a esta
    return {**s, "tendencia": tendencia(s["indice"], previos[-1]["indice"] if previos else None, c), "serie": ser}
