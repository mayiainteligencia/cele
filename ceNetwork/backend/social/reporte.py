"""Reporte PDF de una búsqueda guardada: cifras en código + una sola llamada a Gemini para el porqué, qué mejorar, quiénes mencionan y positivismo."""
import io
import json
import re
import unicodedata
from pathlib import Path
from datetime import datetime
from typing import Any, Dict, List, Optional
from xml.sax.saxutils import escape

import requests
from PIL import Image, ImageDraw
from reportlab.lib.colors import HexColor
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.lib.utils import ImageReader
from reportlab.platypus import BaseDocTemplate, Image as RLImage, Frame, KeepTogether, PageTemplate, Paragraph, Spacer, Table, TableStyle

from social import llm

NEON, NEON2, NEGRO, PANEL, TEXTO, GRIS = "#C6FF00", "#E4FF5C", "#050505", "#101410", "#F2F5F2", "#8A9A8A"
ROJO, AMBAR = "#FF4D6A", "#FFC83D"
LOGO = Path(__file__).parent / "assets" / "logo.png"
LOGO_W, LOGO_H = (Image.open(LOGO).size if LOGO.exists() else (1, 1))
TIPO_ETQ = {"persona": "La persona", "oficial": "Oficial", "afin": "Afín", "medio": "Medios", "ciudadano": "Ciudadanos", "sin_clasificar": "Sin clasificar"}


def _t(x: Any) -> str:
    """Texto seguro para Helvetica (Latin-1): quita emojis y símbolos fuera de rango y escapa XML."""
    s = "" if x is None else str(x)
    return escape("".join(c for c in s if ord(c) < 256 or c in "–—“”‘’…•"))


def _tokens(t: str) -> List[str]:
    return re.sub(r"[^a-z0-9 ]+", " ", unicodedata.normalize("NFKD", str(t or "")).encode("ascii", "ignore").decode().lower()).split()


def foto(entrada: Dict[str, Any]) -> Optional[bytes]:
    """Foto de la persona buscada (solo modo persona): 1) la de su propia cuenta si ya vino en los posts; 2) Wikipedia si el título coincide con el nombre.
    PNG recortado en círculo, o None. Nunca falla el reporte."""
    if entrada.get("modo") != "persona":
        return None
    nombre = str(entrada.get("tema") or "").strip()
    toks = _tokens(nombre)
    if len(toks) < 2:
        return None
    urls: List[str] = []
    for p in (entrada.get("resumen") or {}).get("posts_recientes") or []:
        u = p.get("user") or {}
        if u.get("profilePic") and p.get("tipo_fuente") == "persona" and _tokens(u.get("name")) == toks:
            urls.append(u["profilePic"])
            break
    try:
        h = {"User-Agent": "ceNetwork-reporte/1.0"}
        w = requests.get("https://es.wikipedia.org/w/api.php", params={"action": "query", "list": "search", "srsearch": nombre, "srlimit": 1, "format": "json"}, headers=h, timeout=4).json()
        t = (w.get("query", {}).get("search") or [{}])[0].get("title")
        if t and len(_tokens(t)) >= 2 and all(x in toks for x in _tokens(t)):   # el título (a veces sin segundo apellido) debe estar contenido en el nombre buscado
            sm = requests.get(f"https://es.wikipedia.org/api/rest_v1/page/summary/{requests.utils.quote(t.replace(' ', '_'))}", headers=h, timeout=4).json()
            if sm.get("type") == "standard" and (sm.get("thumbnail") or {}).get("source"):
                urls.append(sm["thumbnail"]["source"])
    except Exception:
        pass
    for u in urls:
        try:
            im = Image.open(io.BytesIO(requests.get(u, headers={"User-Agent": "ceNetwork-reporte/1.0"}, timeout=5).content)).convert("RGB")
            m = min(im.size)
            im = im.crop(((im.width - m) // 2, 0, (im.width - m) // 2 + m, m)).resize((300, 300), Image.LANCZOS)   # recorte desde arriba: la cara
            mask = Image.new("L", (300, 300), 0)
            ImageDraw.Draw(mask).ellipse((0, 0, 299, 299), fill=255)
            im.putalpha(mask)
            out = io.BytesIO()
            im.save(out, "PNG")
            return out.getvalue()
        except Exception:
            continue
    return None


def datos(entrada: Dict[str, Any]) -> Dict[str, Any]:
    """Cifras del reporte calculadas en código a partir de lo ya extraído (sin costo)."""
    r = entrada.get("resumen") or {}
    posts = r.get("posts_recientes") or []
    cuentas: Dict[str, Dict[str, Any]] = {}
    for p in posts:
        nombre = ((p.get("user") or {}).get("name") or p.get("sharedFromUser") or "Sin nombre")
        m = p.get("metricas") or {}
        c = cuentas.setdefault(nombre, {"cuenta": nombre, "posts": 0, "interaccion": 0, "tipo": p.get("tipo_fuente") or "sin_clasificar", "plataforma": p.get("plataforma") or "", "sent": {}})
        c["posts"] += 1
        c["interaccion"] += int(m.get("reacciones") or 0) + int(m.get("comentarios") or 0) + int(m.get("compartidos") or 0)
        s = p.get("sentimiento") or "sin_clasificar"
        c["sent"][s] = c["sent"].get(s, 0) + 1
    top = sorted(cuentas.values(), key=lambda c: (-c["interaccion"], -c["posts"]))[:10]
    qs = r.get("que_se_sabe") or {}
    return {
        "tema": entrada.get("tema") or (r.get("query") or {}).get("tema") or "",
        "modo": entrada.get("modo") or "",
        "periodo": (r.get("periodo") or {}).get("etiqueta") or "",
        "fecha": (entrada.get("fecha") or "")[:10],
        "plataformas": sorted((r.get("plataformas") or {}).keys()) or r.get("plataformas_solicitadas") or [],
        "total_posts": r.get("total_posts") or len(posts),
        "relevantes": r.get("relevantes_posts") or 0,
        "interacciones": r.get("interacciones_totales") or 0,
        "sentimiento": r.get("sentimiento") or {},
        "por_tipo": qs.get("por_tipo_fuente") or {},
        "por_plataforma": qs.get("por_plataforma") or {},
        "confianza": qs.get("confianza") or {},
        "narrativas": [{k: n.get(k) for k in ("titulo", "tipo_fuente", "posts", "cuentas", "interaccion")} for n in (qs.get("narrativas") or [])[:6]],
        "cuentas": top,
        "palabras": {k: [f.get("palabra") for f in ((r.get("palabras") or {}).get(k) or [])[:8]] for k in ("positivas", "negativas")},
        "temas": [t.get("tema") for t in ((r.get("temas") or {}).get("temas") or [])[:6]],
        "ejemplos": [(p.get("text") or "")[:200] for p in sorted(posts, key=lambda p: -int((p.get("metricas") or {}).get("reacciones") or 0))[:5]],
    }


def narrativa(d: Dict[str, Any]) -> Dict[str, Any]:
    """Una llamada a Gemini. Si no hay clave o se agotó la cuota, devuelve solo el aviso: el PDF sale igual con las cifras."""
    vacio = {"ia": False, "resumen": "", "por_que": [], "mejorar": [], "quienes": [], "positivismo": {"lectura": "", "puntos": []}}
    prompt = (
        "Eres analista de comunicación pública. Con los datos de una escucha social responde SOLO JSON con las claves exactas: "
        '{"resumen": str, "por_que": [str], "mejorar": [str], "quienes": [{"cuenta": str, "postura": "a favor"|"en contra"|"neutral"|"informativa", "nota": str}], '
        '"positivismo": {"lectura": str, "puntos": [str]}}. '
        "REGLAS: usa SOLO los datos dados, no inventes cifras ni cuentas; declara la base («Con N posts…»); si la muestra de ciudadanos/medios es baja o vacía, dilo y no concluyas opinión pública. "
        "resumen: 2-3 frases. por_que: 3-5 razones concretas de por qué la conversación está así. mejorar: 3-5 acciones concretas, claras y breves. "
        "quienes: las cuentas de la lista que más mencionan el tema y su postura. positivismo: lectura de lo positivo (sentimiento positivo, palabras positivas, aliados) y 2-4 puntos para reforzarlo. "
        "Frases cortas, español de México.\n"
        f"Datos: {json.dumps(d, ensure_ascii=False)}"
    )
    try:
        r = llm.generar_json(prompt, analisis=True, tag="reporte")
    except llm.CuotaAgotada:
        return {**vacio, "aviso": llm.mensaje_cuota(analisis=True)}
    except Exception as exc:   # el reporte nunca debe fallar por la IA
        return {**vacio, "aviso": f"IA no disponible: {exc}"}
    if r is None or not isinstance(r[0], dict):
        return {**vacio, "aviso": "Sin respuesta de IA (revisa GEMINI_API_KEY)."}
    j = r[0]
    pos = j.get("positivismo") if isinstance(j.get("positivismo"), dict) else {}
    lista = lambda v: [str(x) for x in v if x] if isinstance(v, list) else []   # noqa: E731
    return {"ia": True, "modelo": r[1], "resumen": str(j.get("resumen") or ""), "por_que": lista(j.get("por_que")), "mejorar": lista(j.get("mejorar")),
            "quienes": [q for q in (j.get("quienes") or []) if isinstance(q, dict)][:10],
            "positivismo": {"lectura": str(pos.get("lectura") or ""), "puntos": lista(pos.get("puntos"))}}


def _estilos() -> Dict[str, ParagraphStyle]:
    b = dict(fontName="Helvetica", textColor=HexColor(TEXTO), leading=14, fontSize=10, alignment=TA_LEFT)
    return {
        "body": ParagraphStyle("body", **b),
        "small": ParagraphStyle("small", **{**b, "fontSize": 8.5, "leading": 11, "textColor": HexColor(GRIS)}),
        "h1": ParagraphStyle("h1", **{**b, "fontName": "Helvetica-Bold", "fontSize": 26, "leading": 30, "textColor": HexColor(NEON)}),
        "h2": ParagraphStyle("h2", **{**b, "fontName": "Helvetica-Bold", "fontSize": 14, "leading": 18, "textColor": HexColor(NEON), "spaceBefore": 14, "spaceAfter": 6, "keepWithNext": 1}),
        "kpi": ParagraphStyle("kpi", **{**b, "fontName": "Helvetica-Bold", "fontSize": 20, "leading": 24, "textColor": HexColor(NEON2)}),
        "cell": ParagraphStyle("cell", **{**b, "fontSize": 9, "leading": 12}),
        "head": ParagraphStyle("head", **{**b, "fontName": "Helvetica-Bold", "fontSize": 8.5, "textColor": HexColor(NEGRO)}),
    }


def _fondo(c, doc) -> None:
    w, h = A4
    c.saveState()
    c.setFillColor(HexColor(NEGRO))
    c.rect(0, 0, w, h, stroke=0, fill=1)
    c.setFillColor(HexColor(NEON))
    c.rect(0, h - 5 * mm, w, 5 * mm, stroke=0, fill=1)
    if LOGO.exists():   # logo de Cerebro Electoral (versión para fondo negro) arriba a la derecha en todas las páginas
        lw = 28 * mm   # el contenido arranca 38 mm bajo el borde (topMargin): el logo ocupa de 10 a ~32 mm y nunca lo pisa
        c.drawImage(ImageReader(str(LOGO)), w - 15 * mm - lw, h - 10 * mm - lw * LOGO_H / LOGO_W, width=lw, height=lw * LOGO_H / LOGO_W, mask="auto")
    c.setFont("Helvetica", 8)
    c.setFillColor(HexColor(GRIS))
    c.drawString(15 * mm, 8 * mm, "ceNetwork · Reporte de escucha social · Generado con apoyo de IA: validar antes de publicar")
    c.drawRightString(w - 15 * mm, 8 * mm, f"Pág. {doc.page}")
    c.restoreState()


def _tabla(filas: List[List[Any]], anchos: List[float], cabecera: bool = True) -> Table:
    t = Table(filas, colWidths=anchos, repeatRows=1 if cabecera else 0)
    est = [("BACKGROUND", (0, 0), (-1, -1), HexColor(PANEL)), ("LINEBELOW", (0, 0), (-1, -1), 0.4, HexColor("#1F2A1F")),
           ("VALIGN", (0, 0), (-1, -1), "MIDDLE"), ("TOPPADDING", (0, 0), (-1, -1), 5), ("BOTTOMPADDING", (0, 0), (-1, -1), 5)]
    if cabecera:
        est.append(("BACKGROUND", (0, 0), (-1, 0), HexColor(NEON)))
    t.setStyle(TableStyle(est))
    return t


def _lista(items: List[str], e: Dict[str, ParagraphStyle], color: str = NEON) -> List[Any]:
    return [Paragraph(f'<font color="{color}">■</font>&nbsp;&nbsp;{_t(i)}', e["body"]) for i in items] if items else [Paragraph("Sin datos suficientes.", e["small"])]


def pdf(entrada: Dict[str, Any], d: Dict[str, Any], n: Dict[str, Any], img: Optional[bytes] = None) -> bytes:
    e = _estilos()
    buf = io.BytesIO()
    doc = BaseDocTemplate(buf, pagesize=A4, leftMargin=15 * mm, rightMargin=15 * mm, topMargin=38 * mm, bottomMargin=16 * mm, title=f"Reporte · {d['tema']}", author="ceNetwork")
    ancho = A4[0] - 30 * mm
    doc.addPageTemplates([PageTemplate(id="p", frames=[Frame(doc.leftMargin, doc.bottomMargin, ancho, A4[1] - doc.bottomMargin - doc.topMargin, id="f", leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)], onPage=_fondo)])
    s: List[Any] = []
    # Portada
    portada = [Paragraph("REPORTE DE ESCUCHA SOCIAL", e["small"]), Spacer(1, 4), Paragraph(_t(d["tema"]), e["h1"]), Spacer(1, 4),
               Paragraph(_t(f"{d['periodo']} · {', '.join(d['plataformas']) or 'sin plataforma'} · {d['fecha']}"), e["small"])]
    if img:
        tp = Table([[RLImage(io.BytesIO(img), 30 * mm, 30 * mm), portada]], colWidths=[36 * mm, ancho - 36 * mm])
        tp.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "MIDDLE"), ("LEFTPADDING", (0, 0), (-1, -1), 0)]))
        s += [tp, Spacer(1, 12)]
    else:
        s += [*portada, Spacer(1, 12)]
    sent = d["sentimiento"] or {}
    kp = [("Posts analizados", d["total_posts"]), ("Relevantes", d["relevantes"]), ("Interacciones", d["interacciones"]), ("Muestra de terceros", (d["confianza"].get("nivel") or "—").upper())]
    t = Table([[Paragraph(_t(v), e["kpi"]) for _, v in kp], [Paragraph(_t(k), e["small"]) for k, _ in kp]], colWidths=[ancho / 4] * 4)
    t.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, -1), HexColor(PANEL)), ("BOX", (0, 0), (-1, -1), 0.8, HexColor(NEON)), ("INNERGRID", (0, 0), (-1, -1), 0.3, HexColor("#1F2A1F")),
                           ("TOPPADDING", (0, 0), (-1, -1), 8), ("BOTTOMPADDING", (0, 0), (-1, -1), 8)]))
    s += [t, Spacer(1, 10)]
    if n.get("resumen"):
        s += [Paragraph("Resumen", e["h2"]), Paragraph(_t(n["resumen"]), e["body"])]
    if n.get("aviso"):
        s += [Spacer(1, 6), Paragraph(_t(f"Aviso IA: {n['aviso']} Las secciones de análisis salen con cifras en código."), e["small"])]
    # Sentimiento
    base = sent.get("base") or 0
    s += [Paragraph("Sentimiento (ciudadanos y medios)", e["h2"])]
    if base:
        filas = [[Paragraph(x, e["head"]) for x in ("Positivo", "Neutral", "Negativo", "Base")],
                 [Paragraph(f'<font color="{NEON}">{sent.get("positive", 0)}%</font>', e["kpi"]), Paragraph(f'<font color="{AMBAR}">{sent.get("neutral", 0)}%</font>', e["kpi"]),
                  Paragraph(f'<font color="{ROJO}">{sent.get("negative", 0)}%</font>', e["kpi"]), Paragraph(f"{base} posts", e["body"])]]
        s.append(_tabla(filas, [ancho / 4] * 4))
    else:
        s.append(Paragraph("Sin sentimiento calculado en esta búsqueda (se mide solo con posts de ciudadanos y medios; lo oficial no cuenta como opinión).", e["small"]))
    # Qué se extrajo
    s += [Paragraph("Lo que se extrajo", e["h2"])]
    filas = [[Paragraph("Tipo de fuente", e["head"]), Paragraph("Posts", e["head"]), Paragraph("Plataforma", e["head"]), Paragraph("Posts", e["head"])]]
    tipos, plats = [(TIPO_ETQ.get(k, k), v) for k, v in d["por_tipo"].items()], list(d["por_plataforma"].items())
    for i in range(max(len(tipos), len(plats), 1)):
        a = tipos[i] if i < len(tipos) else ("", "")
        b = plats[i] if i < len(plats) else ("", "")
        filas.append([Paragraph(_t(a[0]), e["cell"]), Paragraph(_t(a[1]), e["cell"]), Paragraph(_t(b[0]), e["cell"]), Paragraph(_t(b[1]), e["cell"])])
    s.append(_tabla(filas, [ancho * .3, ancho * .2, ancho * .3, ancho * .2]))
    # Quiénes mencionan
    posturas = {q.get("cuenta"): q for q in n.get("quienes") or []}
    s += [Paragraph("Quiénes mencionan", e["h2"])]
    if d["cuentas"]:
        filas = [[Paragraph(x, e["head"]) for x in ("Cuenta", "Tipo", "Posts", "Interac.", "Postura / nota")]]
        for c in d["cuentas"]:
            q = posturas.get(c["cuenta"]) or {}
            nota = f"<b>{_t(q.get('postura'))}</b> · {_t(q.get('nota'))}" if q else "—"
            filas.append([Paragraph(_t(c["cuenta"]), e["cell"]), Paragraph(_t(TIPO_ETQ.get(c["tipo"], c["tipo"])), e["cell"]), Paragraph(str(c["posts"]), e["cell"]), Paragraph(str(c["interaccion"]), e["cell"]), Paragraph(nota, e["cell"])])
        s.append(_tabla(filas, [ancho * .27, ancho * .13, ancho * .08, ancho * .1, ancho * .42]))
    else:
        s.append(Paragraph("Sin cuentas en el periodo.", e["small"]))
    # Narrativas
    if d["narrativas"]:
        s += [Paragraph("Narrativas principales", e["h2"])]
        filas = [[Paragraph(x, e["head"]) for x in ("Narrativa", "Fuente", "Posts", "Interac.")]]
        for x in d["narrativas"]:
            filas.append([Paragraph(_t(x["titulo"]), e["cell"]), Paragraph(_t(TIPO_ETQ.get(x["tipo_fuente"], x["tipo_fuente"])), e["cell"]), Paragraph(_t(x["posts"]), e["cell"]), Paragraph(_t(x["interaccion"]), e["cell"])])
        s.append(_tabla(filas, [ancho * .55, ancho * .17, ancho * .12, ancho * .16]))
    # Análisis IA
    s += [KeepTogether([Paragraph("¿Por qué pasa?", e["h2"]), *_lista(n.get("por_que") or [], e)]),
          KeepTogether([Paragraph("Qué mejorar", e["h2"]), *_lista(n.get("mejorar") or [], e, NEON2)])]
    pz = n.get("positivismo") or {}
    pal = ", ".join(x for x in d["palabras"]["positivas"] if x)
    s += [KeepTogether([Paragraph("Positivismo: lo que sí suma", e["h2"]), Paragraph(_t(pz.get("lectura") or "Sin lectura de IA."), e["body"]), Spacer(1, 4), *_lista(pz.get("puntos") or [], e),
                        *([Spacer(1, 4), Paragraph(_t(f"Palabras positivas más repetidas: {pal}"), e["small"])] if pal else [])])]
    if d["confianza"].get("vacio") or d["confianza"].get("nivel") == "baja":
        s += [Spacer(1, 10), Paragraph(_t(f"Confianza baja: mínimo {d['confianza'].get('minimo', 5)} posts de terceros para concluir opinión pública. Amplía periodo, plataformas o extrae comentarios."), e["small"])]
    doc.build(s)
    return buf.getvalue()


def generar(entrada: Dict[str, Any], refrescar: bool = False) -> tuple:
    """(pdf_bytes, narrativa). Reusa la narrativa guardada para no gastar otra petición a Gemini."""
    d = datos(entrada)
    previa = (entrada.get("resumen") or {}).get("reporte_ia")
    n = previa if previa and previa.get("ia") and not refrescar else narrativa(d)
    return pdf(entrada, d, n, foto(entrada)), n


def nombre_archivo(entrada: Dict[str, Any]) -> str:
    """reporte_<Persona|Mencion>_<Tema>_<AAAA-MM-DD>.pdf, solo ASCII."""
    modo = {"persona": "Persona", "lugar": "Lugar"}.get(entrada.get("modo") or "", "Mencion")
    tema = unicodedata.normalize("NFKD", str(entrada.get("tema") or "busqueda")).encode("ascii", "ignore").decode()
    tema = re.sub(r"[^A-Za-z0-9]+", "", tema.title())[:40] or "busqueda"
    return f"reporte_{modo}_{tema}_{(entrada.get('fecha') or '')[:10] or datetime.now().strftime('%Y-%m-%d')}.pdf"
