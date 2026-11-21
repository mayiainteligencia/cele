"""Alertas emergentes por gravedad (critica, atencion, informativa) y plan de respuesta. Las reglas son código (config/alertas.json; una ficha puede
traer 'alertas_umbrales' propios). Evaluar no consulta Apify ni Gemini: solo lee lo ya guardado. Lenguaje: nunca se acusa a personas ni se afirma que algo sea falso."""
from datetime import datetime, timedelta, timezone
import hashlib
import json
import os
from pathlib import Path
from typing import Any, Dict, List, Optional

from social import historial, llm, monitoreo, quesesabe, senal
from social.pipeline import parse_iso_datetime

BASE = Path(__file__).resolve().parents[1]
ETIQUETA = "Por verificar"
NOTA_NORMATIVA = "Verifica la normativa electoral vigente y la divulgación de contenido pagado antes de colaborar con creadores"
ETIQUETA_BORRADOR = "Borrador: validar antes de publicar"
NIVELES = ("critica", "atencion", "informativa")


def cfg(ficha: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    c = json.loads((BASE / "config" / "alertas.json").read_text(encoding="utf-8"))
    if os.getenv("PICO_DESVIACIONES"):
        c["pico_desviaciones"] = float(os.environ["PICO_DESVIACIONES"])
    return {**c, **((ficha or {}).get("alertas_umbrales") or {})}


def _id(*partes: str) -> str:
    return hashlib.sha1("|".join(partes).encode("utf-8")).hexdigest()[:12]


def items_de_resumen(resumen: Dict[str, Any]) -> List[Dict[str, Any]]:
    """Posts y comentarios de terceros no afines con sentimiento, en el formato que usan las reglas."""
    tp, tc = quesesabe.terceros(resumen)
    out = []
    for x in [*tp, *tc]:
        if x.get("sentimiento") not in ("pos", "neu", "neg"):
            continue
        u = x.get("user") or {}
        out.append({"texto": (x.get("text") or "")[:400], "url": x.get("url") or "", "plataforma": x.get("plataforma", "facebook"), "tipo_fuente": "comentario" if x.get("es_comentario") else x.get("tipo_fuente"),
                    "sent": x["sentimiento"], "inter": senal.inter(x), "time": x.get("time") or "", "cuenta_hash": monitoreo._hash(str(u.get("id") or u.get("name") or x.get("url") or "")),
                    "cuenta": None})
    return out


def _meta(g: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Datos de presentación del grupo: plataformas, última actividad y alcance (interacción total). No intervienen en las reglas."""
    ts = [t for t in (_t(i) for i in g) if t]
    return {"plataformas": sorted({i["plataforma"] for i in g}), "ultima": max(ts).isoformat() if ts else None, "alcance": sum(i["inter"] for i in g)}


def _evid(items: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    return [{"texto": i["texto"][:200], "url": i["url"], "plataforma": i["plataforma"], "fuente": i["tipo_fuente"], "interacciones": i["inter"]}
            for i in sorted(items, key=lambda i: -i["inter"])[:3]]


def _t(i: Dict[str, Any]) -> Optional[datetime]:
    return parse_iso_datetime(i.get("time") or "")


def evaluar(items: List[Dict[str, Any]], indice_ahora: Optional[int], indice_antes: Optional[int], base_neg: List[int], c: Dict[str, Any], base: int = 0) -> List[Dict[str, Any]]:
    """Reglas puras. base_neg: negativos recientes de búsquedas previas del mismo tema (línea base). Devuelve alertas sin id ni estado."""
    out: List[Dict[str, Any]] = []
    neg = [i for i in items if i["sent"] == "neg"]
    cifras = lambda g: {"menciones": len(g), "cuentas": len({i["cuenta_hash"] for i in g}), "indice_antes": indice_antes, "indice_ahora": indice_ahora}
    tiempos = [t for t in (_t(i) for i in neg) if t]
    if tiempos:   # la ventana se ancla en la publicación más reciente (una búsqueda guardada puede no ser de hoy)
        fin = max(tiempos)
        ventana = [i for i in neg if (t := _t(i)) and t >= fin - timedelta(hours=c["ventana_horas"])]
        n = len(ventana)
        if len(base_neg) >= 3:
            import statistics
            media, desv = statistics.mean(base_neg), max(statistics.pstdev(base_neg), 1.0)
            z = (n - media) / desv
            pico = n >= c["pico_min_negativos"] and z >= c["pico_desviaciones"]
            regla = {"regla": "pico_negativos", "umbral": f"{c['pico_desviaciones']} desviaciones sobre el promedio ({media:.1f}) y al menos {c['pico_min_negativos']} menciones", "z": round(z, 1)}
        else:
            pico, regla = n >= c["pico_min_sin_base"], {"regla": "pico_negativos", "umbral": f"{c['pico_min_sin_base']} menciones negativas (sin línea base aún)"}
        if pico:
            out.append({"clave": "pico", "tipo": "pico_negativos", "nivel": "critica", "titulo": f"Pico de negativos: {n} menciones negativas en {c['ventana_horas']} horas",
                        "que_paso": f"Se concentraron {n} menciones negativas de terceros en {c['ventana_horas']} horas, por encima de lo habitual. Por sí solo no implica difusión coordinada.",
                        "desde": (fin - timedelta(hours=c["ventana_horas"])).isoformat(), "cifras": cifras(ventana), "evidencia": _evid(ventana), **_meta(ventana),
                        "clasificacion": {"etiqueta": ETIQUETA, "lectura": "Crítica legítima probable; verificar si hay un hecho que la detone."}, "detalle": regla})
    for g in monitoreo.agrupar_narrativas(neg, c["narrativa_similitud"]):
        s = monitoreo._resumen_grupo(g)
        if s["posts"] >= c["narrativa_min_posts"] and s["cuentas"] >= c["narrativa_min_cuentas"]:
            out.append({"clave": "narrativa-" + monitoreo._hash(sorted(g, key=lambda p: p["texto"])[0]["texto"][:80]), "tipo": "narrativa_repetida", "nivel": "critica",
                        "titulo": f"Narrativa negativa repetida por {s['cuentas']} cuentas",
                        "que_paso": f"Patrón consistente con difusión coordinada: {s['cuentas']} cuentas distintas publicaron textos casi idénticos. Requiere verificación por una persona.",
                        "desde": s["primera"], "cifras": cifras(g), "evidencia": _evid(g), **_meta(g),
                        "clasificacion": {"etiqueta": ETIQUETA, "lectura": "Posible ataque coordinado o contenido replicado de buena fe; no se atribuye a ninguna persona."},
                        "detalle": {"regla": "narrativa_repetida", "umbral": f"{c['narrativa_min_cuentas']} cuentas y {c['narrativa_min_posts']} posts con texto similar (>= {c['narrativa_similitud']})"}})
    if indice_ahora is not None and indice_antes is not None:
        d = indice_antes - indice_ahora
        if d >= c["caida_critica"]:
            out.append({"clave": "caida", "tipo": "caida_indice", "nivel": "critica", "titulo": f"El índice de sentimiento cayó {d} puntos",
                        "que_paso": f"El índice pasó de {indice_antes} a {indice_ahora} entre dos periodos guardados.", "desde": None, "cifras": cifras(neg), "evidencia": _evid(neg), **_meta(neg),
                        "clasificacion": {"etiqueta": ETIQUETA, "lectura": "Crítica legítima probable; revisar qué cambió entre ambos periodos."},
                        "detalle": {"regla": "caida_indice", "umbral": f"caída de {c['caida_critica']} puntos o más"}})
        elif d >= c["caida_atencion"]:
            out.append({"clave": "caida", "tipo": "caida_indice", "nivel": "atencion", "titulo": f"El índice de sentimiento bajó {d} puntos",
                        "que_paso": f"El índice pasó de {indice_antes} a {indice_ahora}.", "desde": None, "cifras": cifras(neg), "evidencia": _evid(neg), **_meta(neg),
                        "clasificacion": {"etiqueta": ETIQUETA, "lectura": "Vigilar la tendencia."}, "detalle": {"regla": "caida_indice", "umbral": f"caída de {c['caida_atencion']} puntos o más"}})
    medios = [i for i in neg if i["tipo_fuente"] == "medio" and i["inter"] >= c["alcance_alto"]]
    if medios:
        out.append({"clave": "medio", "tipo": "noticia_negativa", "nivel": "critica", "titulo": f"Noticia negativa de alto alcance en {len(medios)} medio{'s' if len(medios) > 1 else ''}",
                    "que_paso": "Un medio publicó una nota negativa que menciona a la persona y alcanzó mucha interacción.", "desde": min((i["time"] for i in medios if i["time"]), default=None),
                    "cifras": cifras(medios), "evidencia": _evid(medios), **_meta(medios),
                    "clasificacion": {"etiqueta": ETIQUETA, "lectura": "Distinguir crítica legítima, posible desinformación o ataque revisando la nota; aquí no se afirma que sea falsa."},
                    "detalle": {"regla": "noticia_negativa", "umbral": f"interacción de {c['alcance_alto']} o más"}})
    if items and base >= quesesabe.minimo() and 100 * len(neg) / len(items) >= c["negativos_atencion_pct"] and not any(a["nivel"] == "critica" for a in out):
        out.append({"clave": "predominio", "tipo": "predominio_negativo", "nivel": "atencion", "titulo": f"Predominan las menciones negativas ({round(100 * len(neg) / len(items))}%)",
                    "que_paso": f"{len(neg)} de {len(items)} menciones de terceros son negativas.", "desde": None, "cifras": cifras(neg), "evidencia": _evid(neg), **_meta(neg),
                    "clasificacion": {"etiqueta": ETIQUETA, "lectura": "Revisar los temas más repetidos en la pestaña de palabras."}, "detalle": {"regla": "predominio_negativo", "umbral": f"{c['negativos_atencion_pct']}% o más"}})
    if base < quesesabe.minimo():
        out.append({"clave": "preliminar", "tipo": "muestra_preliminar", "nivel": "informativa", "titulo": "Muestra preliminar: las cifras pueden cambiar",
                    "que_paso": f"Hay {base} publicaciones de terceros; el mínimo recomendado es {quesesabe.minimo()}.", "desde": None, "cifras": cifras(items), "evidencia": [], **_meta(items),
                    "clasificacion": {"etiqueta": ETIQUETA, "lectura": "Ampliar el periodo o las plataformas antes de concluir."}, "detalle": {"regla": "muestra_preliminar", "umbral": f"menos de {quesesabe.minimo()}"}})
    return out


def oportunidades(items: List[Dict[str, Any]], c: Dict[str, Any]) -> List[Dict[str, Any]]:
    """Menciones positivas de terceros con buena interacción y narrativas favorables repetidas. Aditivo: no toca las reglas de riesgo."""
    pos = [i for i in items if i["sent"] == "pos"]
    out: List[Dict[str, Any]] = []
    cif = lambda g: {"menciones": len(g), "cuentas": len({i["cuenta_hash"] for i in g}), "indice_antes": None, "indice_ahora": None}
    clas = {"etiqueta": ETIQUETA, "lectura": "Posible oportunidad: validar que la opinión sea de terceros antes de amplificarla."}
    buenas = [i for i in pos if i["inter"] >= c.get("oportunidad_inter", 100)]
    if buenas:
        out.append({"clave": "oportunidad", "tipo": "oportunidad_positiva", "nivel": "informativa", "titulo": f"Oportunidad: {len(buenas)} menciones positivas con buena interacción",
                    "que_paso": "Terceros publicaron menciones favorables que obtuvieron interacción por encima del umbral.", "desde": None, "cifras": cif(buenas), "evidencia": _evid(buenas), **_meta(buenas),
                    "clasificacion": clas, "detalle": {"regla": "oportunidad_positiva", "umbral": f"interacción de {c.get('oportunidad_inter', 100)} o más"}})
    for g in monitoreo.agrupar_narrativas(pos, c["narrativa_similitud"]):
        s_ = monitoreo._resumen_grupo(g)
        if s_["posts"] >= c["narrativa_min_posts"] and s_["cuentas"] >= c["narrativa_min_cuentas"]:
            out.append({"clave": "opnarr-" + monitoreo._hash(sorted(g, key=lambda p: p["texto"])[0]["texto"][:80]), "tipo": "oportunidad_narrativa", "nivel": "informativa",
                        "titulo": f"Narrativa favorable repetida por {s_['cuentas']} cuentas", "que_paso": f"{s_['cuentas']} cuentas distintas publicaron textos favorables casi idénticos.",
                        "desde": s_["primera"], "cifras": cif(g), "evidencia": _evid(g), **_meta(g), "clasificacion": clas,
                        "detalle": {"regla": "oportunidad_narrativa", "umbral": f"{c['narrativa_min_cuentas']} cuentas y {c['narrativa_min_posts']} posts con texto similar"}})
    return out


# ───────── estado y antirruido ─────────
def _ahora() -> datetime:
    return datetime.now(timezone.utc)


def registrar(guardadas: List[Dict[str, Any]], nuevas: List[Dict[str, Any]], scope: str, ahora: Optional[datetime] = None) -> List[Dict[str, Any]]:
    """Fusiona alertas nuevas con las guardadas: misma clave = misma alerta (se actualiza, no se duplica); una atendida no vuelve."""
    ahora = ahora or _ahora()
    por_id = {a["id"]: a for a in guardadas}
    for n in nuevas:
        aid = _id(scope, n["clave"])
        if aid in por_id:
            a = por_id[aid]
            if a["estado"] != "atendida":   # refresca cifras y evidencia sin tocar el estado
                a.update({k: n[k] for k in ("titulo", "que_paso", "cifras", "evidencia", "clasificacion", "detalle", "desde", "plataformas", "ultima", "alcance")})
            continue
        por_id[aid] = {**n, "id": aid, "scope": scope, "estado": "nueva", "creada": ahora.isoformat(), "atendida_por": None, "pospuesta_hasta": None, "plan": None}
    return list(por_id.values())


def categoria(a: Dict[str, Any]) -> str:
    """Bandeja del centro de alertas: riesgo (critica y atencion), oportunidad (positivas) o informacion."""
    return "oportunidad" if str(a.get("tipo", "")).startswith("oportunidad") else "riesgo" if a.get("nivel") in ("critica", "atencion") else "informacion"


def normalizar(a: Dict[str, Any]) -> Dict[str, Any]:
    """Completa campos de alertas guardadas antes de las bandejas."""
    a["categoria"] = categoria(a)
    a.setdefault("plataformas", sorted({e.get("plataforma") for e in a.get("evidencia") or [] if e.get("plataforma")}))
    a.setdefault("ultima", a.get("creada"))
    a.setdefault("alcance", sum(int(e.get("interacciones") or 0) for e in a.get("evidencia") or []))
    return a


def visible(a: Dict[str, Any], ahora: Optional[datetime] = None) -> bool:
    ahora = ahora or _ahora()
    if a["estado"] == "atendida":
        return False
    if a["estado"] == "pospuesta":
        return (parse_iso_datetime(a.get("pospuesta_hasta") or "") or ahora) <= ahora
    return True


def cambiar(a: Dict[str, Any], estado: Optional[str], por: Optional[str] = None, plan: Optional[Dict[str, Any]] = None, ahora: Optional[datetime] = None) -> Dict[str, Any]:
    ahora = ahora or _ahora()
    if estado == "pospuesta":
        a["pospuesta_hasta"] = (ahora + timedelta(hours=cfg()["posponer_horas"])).isoformat()
    if estado == "atendida":
        a["atendida_por"] = por or "usuario"
        a["atendida_en"] = ahora.isoformat()
    if estado in ("nueva", "vista", "pospuesta", "atendida"):
        a["estado"] = estado
    if plan is not None:
        a["plan"] = plan
    return a


def evaluar_busqueda(hid: str) -> List[Dict[str, Any]]:
    """Evalúa y guarda en el historial las alertas de una búsqueda guardada. No llama a Apify ni a Gemini."""
    e = historial.obtener(hid)
    if e is None:
        return []
    r = e["resumen"]
    ficha = None
    try:
        from social import entidades
        ficha = entidades.obtener((r.get("ficha") or {}).get("id") or "") if (r.get("ficha") or {}).get("id") else None
    except Exception:
        pass
    c = cfg(ficha)
    items = items_de_resumen(r)
    s = senal.panel(hid, r)
    base_neg = []
    for p in s["serie"][:-1]:
        pe = historial.obtener(p["id"])
        if pe:
            its = [i for i in items_de_resumen(pe["resumen"]) if i["sent"] == "neg"]
            ts = [t for t in (_t(i) for i in its) if t]
            base_neg.append(len([i for i in its if (t := _t(i)) and ts and t >= max(ts) - timedelta(hours=c["ventana_horas"])]))
    nuevas = evaluar(items, s["indice"], s["tendencia"]["previo"], base_neg, c, s["confianza"]["base"]) + oportunidades(items, c)
    todas = registrar(r.get("alertas") or [], nuevas, hid)
    historial.anexar(hid, "alertas", todas)
    return todas


# ───────── plan de respuesta ─────────
def apoyos(radar: Optional[Dict[str, Any]], tema: str = "") -> List[Dict[str, Any]]:
    """Hasta 3 referentes del radar con tono favorable o neutral y audiencia local o afín al tema, con sus datos medidos."""
    filas = [f for f in (radar or {}).get("medidos") or [] if f.get("estado_medicion") == "medido" and f.get("tono") in ("favorable", "neutral")
             and (f.get("ambito") in ("municipio", "estado") or (tema and any(tema.lower() in str(x).lower() for x in [*(f.get("temas") or []), f.get("razon") or ""])))]
    filas.sort(key=lambda f: -(f.get("puntaje") or 0))
    return [{"nombre": f["nombre"], "plataformas": [p.get("plataforma") for p in f.get("plataformas") or []], "seguidores": f.get("seguidores"), "interaccion_promedio": f.get("interaccion_promedio"),
             "ambito": f.get("ambito"), "tono": f.get("tono"), "motivo": f"Tono {f.get('tono')}, audiencia {f.get('ambito')}, interacción medida {f.get('interaccion_promedio')}", "etiqueta": "Sugerido, requiere validación humana"}
            for f in filas[:3]]


def _horarios(radar: Optional[Dict[str, Any]]) -> str:
    c = ((radar or {}).get("contenido") or {})
    dias, horas = [x["clave"] for x in c.get("mejores_dias") or []][:2], [x["clave"] for x in c.get("mejores_horas") or []][:2]
    return (f"{' y '.join(dias)} a las {' o '.join(horas)} (mejores días y horas medidos en el radar)" if dias and horas else "horario por definir: no hay mediciones del radar")


def plan_base(a: Dict[str, Any], ficha: Optional[Dict[str, Any]], radar: Optional[Dict[str, Any]]) -> Dict[str, Any]:
    """Plan por plantillas en código: tipo de alerta, tema, canal sugerido y mejores horarios."""
    nombre = (ficha or {}).get("nombre") or "la persona"
    h = _horarios(radar)
    canal = (a.get("evidencia") or [{}])[0].get("plataforma") or "facebook"
    tipo = a.get("tipo")
    msg = {"narrativa_repetida": "Aclarar con datos verificables y sin entrar en la disputa con las cuentas.", "noticia_negativa": "Responder con un posicionamiento breve y los hechos comprobables, solicitando la corrección si procede.",
           "caida_indice": "Reforzar los logros verificables y atender las quejas más repetidas.", "pico_negativos": "Atender el motivo de las quejas con una acción concreta y comunicarla."}.get(tipo, "Responder con información verificable.")
    return {"plantilla": True, "aviso": "Plan base por plantillas (la IA no estuvo disponible).", "etiqueta": ETIQUETA_BORRADOR,
            "resumen": [a["titulo"], a["que_paso"], f"Tipo de alerta: {tipo}. Clasificación: {ETIQUETA}."], "mensaje_central": msg,
            "piezas": [{"formato": "publicación breve", "canal": canal, "horario": h, "borrador": f"{nombre}: [DATO A VALIDAR: postura y hechos]. {msg}"},
                       {"formato": "respuesta a comentarios", "canal": canal, "horario": h, "borrador": "Gracias por escribir. [DATO A VALIDAR: acción o respuesta concreta]."}],
            "acciones": {"2h": ["Revisar la evidencia y confirmar los hechos con el equipo.", "Preparar la postura oficial."], "24h": ["Publicar la respuesta validada.", "Dar seguimiento a las menciones."],
                         "72h": ["Medir el índice de sentimiento de nuevo.", "Ajustar el mensaje según el resultado."]},
            "no_hacer": ["No acusar a personas ni afirmar que algo es falso sin pruebas.", "No usar cuentas falsas, bots ni difusión simulada.", "No borrar ni ocultar críticas legítimas."],
            "apoyos": apoyos(radar, a.get("titulo", "")), "nota_normativa": NOTA_NORMATIVA}


def plan(a: Dict[str, Any], ficha: Optional[Dict[str, Any]], radar: Optional[Dict[str, Any]]) -> Dict[str, Any]:
    """Una sola petición a Gemini con los datos de la alerta, la ficha y los patrones del radar. Los apoyos salen de código, no del modelo."""
    base = plan_base(a, ficha, radar)
    if not llm.hay_clave():
        return base
    contenido = {k: ((radar or {}).get("contenido") or {}).get(k) for k in ("por_formato", "mejores_dias", "mejores_horas", "hashtags")}
    prompt = ("Eres analista de comunicación política. Responde SOLO JSON: "
              '{"resumen": [3 frases], "mensaje_central": str, "piezas": [{"formato": str, "canal": str, "horario": str, "borrador": str}], '
              '"acciones": {"2h": [str], "24h": [str], "72h": [str]}, "no_hacer": [str]}. '
              "REGLAS: 2 o 3 piezas; en cada borrador marca [DATO A VALIDAR] donde falte un dato; nunca acuses a personas ni afirmes que algo es falso; "
              "sin cuentas falsas, bots, difusión simulada ni contenido pagado sin transparencia; usa los horarios medidos si existen.\n"
              f"Alerta: {json.dumps({k: a.get(k) for k in ('titulo', 'que_paso', 'cifras', 'clasificacion', 'evidencia')}, ensure_ascii=False)}\n"
              f"Persona: {(ficha or {}).get('nombre')} ({(ficha or {}).get('cargo') or 'sin cargo'})\nPatrones del radar: {json.dumps(contenido, ensure_ascii=False)}")
    try:
        r = llm.generar_json(prompt, analisis=True, tag="plan-alerta")
    except llm.CuotaAgotada:
        return {**base, "aviso": f"{llm.mensaje_cuota(True)}. Plan base por plantillas."}
    if r is None or not isinstance(r[0], dict):
        return {**base, "aviso": "La IA no devolvió un plan válido. Plan base por plantillas."}
    d, modelo = r
    ls = lambda v: [str(x) for x in v or [] if str(x).strip()][:6]
    acc = d.get("acciones") or {}
    piezas = [{k: str(p.get(k) or "") for k in ("formato", "canal", "horario", "borrador")} for p in d.get("piezas") or [] if isinstance(p, dict)][:3]
    if not piezas:
        return {**base, "aviso": "La IA no devolvió piezas. Plan base por plantillas."}
    return {"plantilla": False, "aviso": None, "etiqueta": ETIQUETA_BORRADOR, "modelo": modelo, "resumen": ls(d.get("resumen"))[:3], "mensaje_central": str(d.get("mensaje_central") or ""),
            "piezas": piezas, "acciones": {k: ls(acc.get(k)) for k in ("2h", "24h", "72h")}, "no_hacer": ls(d.get("no_hacer")) or base["no_hacer"],
            "apoyos": base["apoyos"], "nota_normativa": NOTA_NORMATIVA}


# ───────── demostración ─────────
def demo() -> Dict[str, Any]:
    """Alerta crítica de ejemplo con datos de fixture (fixtures/alerta_critica.json). No consulta nada ni se guarda."""
    d = json.loads((BASE / "fixtures" / "alerta_critica.json").read_text(encoding="utf-8"))
    return normalizar({**d, "id": "demo-critica", "scope": "demo", "estado": "nueva", "demo": True, "creada": _ahora().isoformat(), "atendida_por": None, "pospuesta_hasta": None, "plan": None,
                       "plataformas": ["facebook", "x"], "ultima": _ahora().isoformat(), "alcance": 1280, "tema": "Demostración"})


# ───────── monitoreo programado ─────────
def _indice_items(its: List[Dict[str, Any]]) -> Optional[int]:
    return round(50 + 50 * (sum(i["sent"] == "pos" for i in its) - sum(i["sent"] == "neg" for i in its)) / len(its)) if its else None


def evaluar_monitoreo(ficha: Dict[str, Any], agregados: List[Dict[str, Any]], previos: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Corrida de POST /monitoreo/ejecutar: evalúa las mismas reglas con los agregados del punto y las guarda en la última búsqueda guardada de la ficha."""
    its = [{"texto": a["texto"], "url": a.get("url") or "", "plataforma": "facebook", "tipo_fuente": a["tipo_fuente"], "sent": a["sentimiento"], "inter": 0, "time": a["time"],
            "cuenta_hash": a["cuenta_hash"], "cuenta": a.get("cuenta")} for a in agregados if a.get("tipo_fuente") in ("ciudadano", "medio") and a.get("sentimiento") in ("pos", "neu", "neg")]
    ult = max(previos, key=lambda p: p["fecha"], default=None)
    antes = round(50 + 50 * (ult["sentimiento"]["pos"] - ult["sentimiento"]["neg"]) / 100) if ult and ult.get("sentimiento") else None
    nuevas = evaluar(its, _indice_items(its), antes, [], cfg(ficha), len(its)) + oportunidades(its, cfg(ficha))
    for h in historial.listar()[:30]:
        e = historial.obtener(h["id"])
        if e and (e["resumen"].get("ficha") or {}).get("id") == ficha["id"]:
            historial.anexar(h["id"], "alertas", registrar(e["resumen"].get("alertas") or [], nuevas, h["id"]))
            return nuevas
    return []


def demo_bandejas() -> List[Dict[str, Any]]:
    """12 alertas de ejemplo (5 riesgos, 4 oportunidades, 3 informativas; las 4 plataformas) para revisar filtros, agrupación y orden. No se guardan."""
    ahora = _ahora()
    ev = lambda p, n: [{"texto": f"Publicación de ejemplo {k + 1} en {p}.", "url": f"https://ejemplo.mx/{p}/{k + 1}", "plataforma": p, "fuente": "ciudadano", "interacciones": 40 * (3 - k) + n} for k in range(3)]
    filas = [
        ("critica", "pico_negativos", ["facebook", "x"], "Ataque en redes: 38 menciones negativas en 3 horas", 38, 14, 58, 37, 20, "nueva", "Seguridad", 900),
        ("critica", "noticia_negativa", ["facebook"], "Noticia negativa de alto alcance en 2 medios", 2, 2, 52, 47, 95, "nueva", "Obras", 1500),
        ("atencion", "narrativa_repetida", ["tiktok", "instagram"], "Narrativa negativa repetida por 5 cuentas", 9, 5, 55, 51, 240, "nueva", "Agua", 300),
        ("atencion", "caida_indice", ["x"], "El índice de sentimiento bajó 9 puntos", 14, 11, 60, 51, 600, "pospuesta", "Seguridad", 120),
        ("atencion", "predominio_negativo", ["instagram"], "Predominan las menciones negativas (64%)", 16, 12, 48, 44, 1500, "atendida", "Baches", 60),
        ("informativa", "oportunidad_positiva", ["instagram", "tiktok"], "Oportunidad: 6 menciones positivas con buena interacción", 6, 6, None, None, 45, "nueva", "Parques", 700),
        ("informativa", "oportunidad_narrativa", ["facebook"], "Narrativa favorable repetida por 4 cuentas", 7, 4, None, None, 180, "nueva", "Obras", 100),
        ("informativa", "oportunidad_positiva", ["x", "facebook"], "Oportunidad: 3 menciones positivas con buena interacción", 3, 3, None, None, 2880, "nueva", "Agua", 40),
        ("informativa", "oportunidad_positiva", ["tiktok"], "Oportunidad: video favorable de un vecino con 4 mil vistas", 1, 1, None, None, 360, "nueva", "Parques", 400),
        ("informativa", "muestra_preliminar", ["facebook"], "Muestra preliminar: las cifras pueden cambiar", 3, 3, None, None, 30, "nueva", "Baches", 0),
        ("informativa", "muestra_preliminar", ["x", "tiktok"], "Muestra preliminar en X y TikTok", 4, 4, None, None, 5000, "nueva", "Seguridad", 0),
        ("informativa", "muestra_preliminar", ["instagram"], "Poca actividad en Instagram en el periodo", 2, 2, None, None, 12000, "nueva", "Agua", 0),
    ]
    out = []
    for k, (nivel, tipo, pl, titulo, m, cu, ia, ib, min_atras, estado, tema, alc) in enumerate(filas, 1):
        a = {"id": f"demo-b{k:02d}", "scope": "demo", "clave": f"demo-b{k}", "tipo": tipo, "nivel": nivel, "titulo": titulo, "que_paso": "Alerta de ejemplo con datos de fixture.", "desde": None,
             "cifras": {"menciones": m, "cuentas": cu, "indice_antes": ia, "indice_ahora": ib}, "evidencia": ev(pl[0], alc), "plataformas": pl,
             "ultima": (ahora - timedelta(minutes=min_atras)).isoformat(), "alcance": alc, "tema": tema,
             "clasificacion": {"etiqueta": ETIQUETA, "lectura": "Ejemplo; no describe datos reales."}, "detalle": {"regla": tipo, "umbral": "demostración"},
             "estado": estado, "creada": (ahora - timedelta(minutes=min_atras)).isoformat(), "atendida_por": "Operador" if estado == "atendida" else None,
             "pospuesta_hasta": (ahora + timedelta(minutes=40)).isoformat() if estado == "pospuesta" else None, "plan": None, "demo": True}
        out.append(normalizar(a))
    return out
