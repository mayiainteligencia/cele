"""Botón «Proponer alternativa»: 2 o 3 alternativas según el sentimiento del contexto (negativo, positivo o neutro).
Una sola petición a Gemini con los datos del contexto, la ficha y los patrones del radar; se guarda en el historial y no se repite.
Sin cuota de IA entrega plantillas base. Si el sentimiento positivo es sobre todo afín o de pocos posts, lo dice el código (no el modelo)."""
import hashlib
import json
from typing import Any, Dict, List, Optional

from social import alertas, historial, llm, quesesabe

ETIQUETA = "Borrador: validar antes de publicar"
SENTS = ("pos", "neg", "neu")


def clave(ctx: Dict[str, Any]) -> str:
    return hashlib.sha1(f"{ctx.get('tipo')}|{ctx.get('sentimiento')}|{ctx.get('titulo')}".encode("utf-8")).hexdigest()[:12]


def honestidad(resumen: Dict[str, Any], sent: str) -> Optional[str]:
    """Aviso cuando el sentimiento positivo viene sobre todo de cuentas afines (o de la propia persona) o de pocos posts de terceros."""
    if sent != "pos":
        return None
    pos = [p for p in quesesabe.atribuidos(resumen) if p.get("sentimiento") == "pos"]
    ter = [p for p in pos if p.get("tipo_fuente") in ("ciudadano", "medio")]
    if pos and len(ter) < len(pos) / 2:
        return (f"La base positiva es mayormente afín: {len(pos) - len(ter)} de {len(pos)} posts positivos vienen de cuentas afines, oficiales o de la propia persona. "
                "Antes de amplificar, prioriza medir la opinión de terceros.")
    if pos and len(ter) < quesesabe.minimo():
        return f"La base positiva viene de pocos posts de terceros ({len(ter)}; mínimo {quesesabe.minimo()}): es preliminar. Prioriza medir la opinión de terceros antes de amplificar."
    return None


def _alt(titulo: str, msg: str, formato: str, canal: str, horario: str, borrador: str, riesgos: List[str], no_hacer: List[str]) -> Dict[str, Any]:
    return {"titulo": titulo, "mensaje_central": msg, "formato": formato, "canal": canal, "horario": horario, "borrador": borrador, "riesgos": riesgos, "no_hacer": no_hacer}


def plantillas(ctx: Dict[str, Any], radar: Optional[Dict[str, Any]], honesta: Optional[str]) -> List[Dict[str, Any]]:
    h = alertas._horarios(radar)
    canal = (ctx.get("datos") or {}).get("canal") or "facebook"
    tema = ctx.get("titulo") or "el tema"
    nh = ["No usar cuentas falsas, bots ni difusión simulada.", "No afirmar que algo es falso sin pruebas."]
    sent = ctx.get("sentimiento")
    if sent == "neg":
        alts = [_alt("Responder", "Reconocer la inquietud y dar información verificable.", "publicación breve", canal, h, f"Sobre {tema}: [DATO A VALIDAR: hechos y postura].", ["Puede amplificar la crítica si se responde sin datos."], nh),
                _alt("Corregir", "Aclarar con datos lo que sea impreciso, sin confrontar.", "infografía o hilo", canal, h, "Aclaración: [DATO A VALIDAR: dato corregido y fuente].", ["Corregir sin evidencia se percibe como evasión."], nh),
                _alt("Redirigir", "Llevar la conversación a una acción concreta que sí se está haciendo.", "video corto", canal, h, "Esto es lo que estamos haciendo: [DATO A VALIDAR: acción y resultado].", ["Si parece desvío del tema, genera más rechazo."], nh)]
    elif sent == "pos":
        alts = [_alt("Amplificar", "Repetir el formato que ya funcionó y darle más alcance.", "mismo formato de la mención positiva", canal, h, f"Gracias por el reconocimiento sobre {tema}. [DATO A VALIDAR: logro concreto].", ["Amplificar una base afín puede sobreestimar el apoyo real."], nh),
                _alt("Sostener", "Pedir a referentes locales que repliquen con su propia voz, con transparencia.", "colaboración con creadores locales", canal, h, "[DATO A VALIDAR: invitación a replicar y condiciones].", ["Contenido pagado sin transparencia es un riesgo legal y de reputación."], nh)]
        if honesta:
            alts.insert(0, _alt("Medir antes de amplificar", "Medir la opinión de terceros (ciudadanos y medios) antes de invertir en amplificar.", "búsqueda de Persona con comentarios", "ceNetwork", "esta semana", "[DATO A VALIDAR: plataformas y periodo a medir].", ["Decidir con una muestra chica."], nh))
    else:
        alts = [_alt("Mover hacia lo favorable", "Dar un motivo concreto para opinar a favor: un logro verificable.", "publicación con dato", canal, h, "[DATO A VALIDAR: logro y cifra verificable].", ["Si el logro no es verificable, empeora la percepción."], nh),
                _alt("Abrir conversación", "Preguntar qué le importa a la gente y responder en público.", "pregunta o encuesta", canal, h, "¿Qué es lo más importante para ti sobre {tema}?".replace("{tema}", tema), ["Puede abrir críticas; preparar respuestas."], nh)]
    return alts[:3]


def generar(ctx: Dict[str, Any], resumen: Dict[str, Any], ficha: Optional[Dict[str, Any]], usar_ia: bool = True) -> Dict[str, Any]:
    sent = ctx.get("sentimiento") if ctx.get("sentimiento") in SENTS else "neu"
    ctx = {**ctx, "sentimiento": sent}
    radar = resumen.get("radar")
    honesta = honestidad(resumen, sent)
    base = {"clave": clave(ctx), "contexto": {k: ctx.get(k) for k in ("tipo", "sentimiento", "titulo")}, "etiqueta": ETIQUETA, "nota_normativa": alertas.NOTA_NORMATIVA, "honestidad": honesta,
            "apoyos": alertas.apoyos(radar, ctx.get("titulo", "")) if sent == "pos" else [], "atendida": False, "guardada": False}
    plan = {**base, "plantilla": True, "aviso": "Plantillas base (la IA no estuvo disponible).", "alternativas": plantillas(ctx, radar, honesta)}
    if not usar_ia or not llm.hay_clave():
        return plan
    objetivo = {"neg": "responder, corregir o redirigir", "pos": "amplificar y sostener lo favorable (qué formato repetir, quién puede replicarlo, cuándo publicar)", "neu": "mover la opinión hacia lo favorable"}[sent]
    contenido = {k: ((radar or {}).get("contenido") or {}).get(k) for k in ("por_formato", "mejores_dias", "mejores_horas", "hashtags")}
    prompt = ("Eres analista de comunicación política. Responde SOLO JSON: "
              '{"alternativas": [{"titulo": str, "mensaje_central": str, "formato": str, "canal": str, "horario": str, "borrador": str, "riesgos": [str], "no_hacer": [str]}]}. '
              f"Entrega 2 o 3 alternativas para {objetivo}. REGLAS: marca [DATO A VALIDAR] donde falte un dato; nunca acuses a personas ni afirmes que algo es falso; sin cuentas falsas, bots, "
              "difusión simulada ni contenido pagado sin transparencia; usa los horarios medidos si existen.\n"
              + (f"ADVERTENCIA: {honesta} La primera alternativa debe ser medir la opinión de terceros.\n" if honesta else "")
              + f"Contexto: {json.dumps(ctx, ensure_ascii=False)[:2500]}\nPersona: {(ficha or {}).get('nombre')} ({(ficha or {}).get('cargo') or 'sin cargo'})\nPatrones del radar: {json.dumps(contenido, ensure_ascii=False)}")
    try:
        r = llm.generar_json(prompt, analisis=True, tag="alternativas")
    except llm.CuotaAgotada:
        return {**plan, "aviso": f"{llm.mensaje_cuota(True)}. Plantillas base."}
    if r is None or not isinstance(r[0], dict):
        return {**plan, "aviso": "La IA no devolvió alternativas válidas. Plantillas base."}
    ls = lambda v: [str(x) for x in v or [] if str(x).strip()][:5]
    alts = [{k: str(a.get(k) or "") for k in ("titulo", "mensaje_central", "formato", "canal", "horario", "borrador")} | {"riesgos": ls(a.get("riesgos")), "no_hacer": ls(a.get("no_hacer"))}
            for a in r[0].get("alternativas") or [] if isinstance(a, dict)][:3]
    if not alts:
        return {**plan, "aviso": "La IA no devolvió alternativas. Plantillas base."}
    if honesta and "medi" not in alts[0]["titulo"].lower():   # lo garantiza el código: con base afín, primero medir
        alts = (plantillas(ctx, radar, honesta)[:1] + alts)[:3]
    return {**base, "plantilla": False, "aviso": None, "modelo": r[1], "alternativas": alts}


def obtener_o_generar(hid: Optional[str], ctx: Dict[str, Any], ficha_de) -> Dict[str, Any]:
    """Si ya existe una propuesta guardada para este contexto la devuelve sin llamar a Gemini. Las plantillas no se guardan solas."""
    e = historial.obtener(hid) if hid and hid != "demo" else None
    k = clave({**ctx, "sentimiento": ctx.get("sentimiento") if ctx.get("sentimiento") in SENTS else "neu"})
    previo = ((e or {}).get("resumen", {}).get("alternativas") or {}).get(k)
    if previo and not previo.get("plantilla"):
        return previo
    if hid == "demo":   # demostración: solo plantillas, sin IA ni historial
        return {**generar(ctx, {}, None, usar_ia=False), "aviso": "Demostración: plantillas base."}
    p = generar(ctx, (e or {}).get("resumen") or {}, ficha_de(e) if e else None)
    if e and not p.get("plantilla"):
        guardar(hid, p)
    return p


def guardar(hid: str, p: Dict[str, Any]) -> bool:
    e = historial.obtener(hid)
    if e is None:
        return False
    d = dict(e["resumen"].get("alternativas") or {})
    d[p["clave"]] = p
    return historial.anexar(hid, "alternativas", d)
