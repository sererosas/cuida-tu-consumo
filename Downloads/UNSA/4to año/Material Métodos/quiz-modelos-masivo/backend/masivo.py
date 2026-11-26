"""Carga masiva: el usuario sube un CSV de encuestados y se devuelven los resultados de cada uno, un resumen y
tres gráficos descriptivos. Usa los modelos ya entrenados (solo predice) y las mismas reglas que el cuestionario
individual. No guarda nada: el archivo se procesa en memoria."""
import io

import numpy as np
import pandas as pd
from fastapi import APIRouter, File, HTTPException, UploadFile

from . import no_supervisado as nosup
from . import supervisado as sup
from .cuestionarios import CUESTIONARIOS, RespuestasInvalidas, construir_variables

router = APIRouter(prefix="/api/masivo", tags=["Carga masiva"])

MAX_FILAS = 1000
MAX_BYTES = 2_000_000
VACIOS = {"", "na", "nan", "null", "none", "n/a"}
MAX_PROBLEMAS = 100


# ---------------------------------------------------------------- lectura del archivo
def _leer(contenido: bytes, preguntas: list) -> pd.DataFrame:
    if contenido[:2] == b"PK":
        raise HTTPException(422, "Parece un archivo de Excel. Guardalo como CSV (delimitado por comas o punto y coma) y volvé a subirlo.")
    for codificacion in ("utf-8-sig", "latin-1"):
        try:
            texto = contenido.decode(codificacion)
            break
        except UnicodeDecodeError:
            continue
    if not texto.strip():
        raise HTTPException(422, "El archivo está vacío.")
    primera = texto.splitlines()[0]
    sep = max((";", ",", "\t"), key=primera.count)
    try:
        df = pd.read_csv(io.StringIO(texto), sep=sep, dtype=str, keep_default_na=False)
    except (pd.errors.ParserError, pd.errors.EmptyDataError) as e:
        raise HTTPException(422, f"No se pudo leer el archivo como CSV: {str(e)[:160]}")
    df.columns = [str(c).strip().lower() for c in df.columns]
    esperadas = [p["id"] for p in preguntas]
    faltan = [c for c in esperadas if c not in df.columns]
    if faltan:
        raise HTTPException(422, "Faltan columnas en el archivo: " + ", ".join(faltan) +
                            ". La primera fila debe tener exactamente estos nombres: " + ", ".join(esperadas) + ".")
    df = df[esperadas]
    return df[~(df.apply(lambda c: c.str.strip()) == "").all(axis=1)]          # descarta filas totalmente vacías


def _celda(valor: str):
    t = valor.strip()
    if t.lower() in VACIOS:
        return None
    try:
        return float(t.replace(",", "."))
    except ValueError:
        return t


def _corto(mensaje: str, preguntas: list) -> str:
    """Reemplaza el texto largo de la pregunta por el nombre de la columna."""
    for p in preguntas:
        if p["texto"] in mensaje:
            resto = mensaje.replace(p["texto"], "").replace(" en: ", "").rstrip(": ").rstrip()
            return f"'{p['id']}': {resto}"
    return mensaje


def _variables_por_fila(quiz_id: str, df: pd.DataFrame, extra_validacion=None):
    preguntas = CUESTIONARIOS[quiz_id]["preguntas"]
    validas, problemas = [], []
    for pos, fila in enumerate(df.to_dict("records")):
        numero = int(df.index[pos]) + 2                     # la fila 1 del archivo es el encabezado
        respuestas = {k: v for k, v in ((k, _celda(v)) for k, v in fila.items()) if v is not None}
        try:
            variables = construir_variables(quiz_id, respuestas)
        except RespuestasInvalidas as e:
            problemas.append({"fila": numero, "motivo": " · ".join(_corto(m, preguntas) for m in e.errores[:3])})
            continue
        if extra_validacion:
            error = extra_validacion(variables)
            if error:
                problemas.append({"fila": numero, "motivo": error})
                continue
        validas.append((numero, variables))
    return validas, problemas


# ---------------------------------------------------------------- utilidades de presentación
def _etiquetas(quiz_id: str) -> dict:
    """variable del modelo -> {valor: etiqueta}"""
    return {p["variable"]: {o["valor"]: o["etiqueta"] for o in p["opciones"]}
            for p in CUESTIONARIOS[quiz_id]["preguntas"]
            if p.get("variable") and p["tipo"] == "opciones" and "derivada" not in p}


def _pct(parte, total) -> float:
    return round(100 * parte / total, 1) if total else 0.0


def _n(x: float) -> str:
    return f"{x:.0f}".replace(".", ",")


def _panel(titulo, base, categorias, conteos, orientacion="horizontal"):
    total = sum(conteos) if base is None else base[1]
    return {"titulo": titulo, "base": base[0] if base else None, "orientacion": orientacion,
            "categorias": categorias, "conteos": [int(c) for c in conteos],
            "porcentajes": [_pct(c, total) for c in conteos]}


def _conteo_valores(serie: pd.Series, etiquetas: dict):
    return list(etiquetas.values()), [int((serie == v).sum()) for v in etiquetas]


def _grafico(id_, titulo, paneles, lectura):
    return {"id": id_, "titulo": titulo, "paneles": paneles, "lectura": lectura}


# ---------------------------------------------------------------- supervisado
def _supervisado(df: pd.DataFrame):
    validas, problemas = _variables_por_fila("supervisado", df)
    base = {"analisis": "supervisado", "resultado_titulo": "Señales de atención"}
    if not validas:
        return {**base, "filas": [], "columnas": [], "resumen": None, "graficos": []}, problemas
    V = pd.DataFrame([v for _, v in validas])
    puntajes = sup.MODELO["modelo"].predict_proba(V[sup.MODELO["columnas"]])[:, 1]
    alto = puntajes >= sup.MODELO["umbral"]
    n = len(V)

    et = _etiquetas("supervisado")
    columnas = [("edad", "Edad"), ("ofrec", "Te ofrecieron marihuana"), ("facil", "Conseguir marihuana"),
                ("riesgo", "Riesgo de la marihuana"), ("alcohol", "Alcohol (12 meses)"), ("tabaco", "Tabaco (12 meses)")]
    filas = []
    for i, (numero, v) in enumerate(validas):
        filas.append({"fila": numero, "resultado": "Con señales" if alto[i] else "Sin señales",
                      "nivel": int(round(100 * puntajes[i])),
                      "datos": {"edad": str(v["EDAD_SEL"]), "ofrec": et["PR_05A"][v["PR_05A"]],
                                "facil": et["PR_03A"][v["PR_03A"]], "riesgo": et["PR_06_6B"][v["PR_06_6B"]],
                                "alcohol": "Sí" if v["AL_07"] >= 0 else "No", "tabaco": "Sí" if v["TA_06"] >= 1 else "No"}})

    # --- gráficos descriptivos
    tramos = ["16–24", "25–34", "35–44", "45–54", "55–64", "65–75"]
    cortes = [15, 24, 34, 44, 54, 64, 75]
    por_tramo = pd.cut(V["EDAD_SEL"], cortes, labels=tramos).value_counts().reindex(tramos).fillna(0).astype(int)
    g1 = _grafico("edad", "¿Qué edades tienen las personas?",
                  [_panel("Personas por tramo de edad", None, tramos, list(por_tramo.values), "vertical")],
                  f"El tramo más numeroso es el de {por_tramo.idxmax()} años: {_n(_pct(por_tramo.max(), n))} % de las personas.")

    c_of, v_of = _conteo_valores(V["PR_05A"], et["PR_05A"])
    c_fa, v_fa = _conteo_valores(V["PR_03A"], et["PR_03A"])
    g2 = _grafico("exposicion", "Exposición a la marihuana",
                  [_panel("¿Cuándo les ofrecieron marihuana por última vez?", None, c_of, v_of),
                   _panel("Si quisieran conseguirla, ¿qué tan fácil sería?", None, c_fa, v_fa)],
                  f"Al {_n(_pct((V['PR_05A'] == 1).sum(), n))} % le ofrecieron marihuana en los últimos 30 días y el "
                  f"{_n(_pct((V['PR_03A'] == 1).sum(), n))} % cree que sería fácil conseguirla.")

    alc, tab = V["AL_07"] >= 0, V["TA_06"] >= 1
    comb = [int((alc & ~tab).sum()), int((~alc & tab).sum()), int((alc & tab).sum()), int((~alc & ~tab).sum())]
    c_ri, v_ri = _conteo_valores(V["PR_06_6B"], et["PR_06_6B"])
    g3 = _grafico("habitos", "Hábitos y percepción de riesgo",
                  [_panel("Consumo en los últimos 12 meses", None,
                          ["Solo alcohol", "Solo tabaco", "Alcohol y tabaco", "Ninguno de los dos"], comb),
                   _panel("Riesgo que perciben en la marihuana", None, c_ri, v_ri)],
                  f"El {_n(_pct(int((alc | tab).sum()), n))} % tomó alcohol o fumó en el último año y el "
                  f"{_n(_pct((V['PR_06_6B'] == 4).sum(), n))} % percibe gran riesgo en la marihuana.")

    con = int(alto.sum())
    resumen = {"con_senales": con, "sin_senales": n - con, "porcentaje_con_senales": _pct(con, n)}
    return {**base, "filas": filas, "columnas": [{"clave": k, "titulo": t} for k, t in columnas],
            "resumen": resumen, "graficos": [g1, g2, g3]}, problemas


# ---------------------------------------------------------------- no supervisado
def _no_supervisado(df: pd.DataFrame):
    validas, problemas = _variables_por_fila("no_supervisado", df, lambda v: (
        "valores no vistos al entrenar: " + ", ".join(nosup.categorias_no_vistas(v)) if nosup.categorias_no_vistas(v) else None))
    base = {"analisis": "no_supervisado", "resultado_titulo": "Perfil de consumo"}
    if not validas:
        return {**base, "filas": [], "columnas": [], "resumen": None, "graficos": []}, problemas
    V = pd.DataFrame([v for _, v in validas])
    cols = nosup.MODELO["columnas"]
    grupos, reasignados = nosup.asignar_grupos(V[cols].to_numpy(dtype=int))
    n = len(V)

    et = _etiquetas("no_supervisado")
    titulo_de = lambda g: nosup.PERFILES[nosup.MODELO["nombres"][int(g)]]["titulo"]
    columnas = [("alcohol", "Alcohol (12 meses)"), ("excesos", "5 o más tragos"), ("tabaco", "Tabaco (12 meses)"),
                ("frec_tabaco", "Frecuencia de tabaco"), ("tranq", "Tranquilizantes (12 meses)"),
                ("r_cig", "Riesgo: cigarrillo"), ("r_alc", "Riesgo: alcohol"), ("r_tr", "Riesgo: tranquilizantes")]
    filas = []
    for i, (numero, v) in enumerate(validas):
        filas.append({"fila": numero, "resultado": titulo_de(grupos[i]), "ajustado": bool(reasignados[i]),
                      "datos": {"alcohol": "Sí" if v["AL_07"] >= 0 else "No",
                                "excesos": et["AL_07"][v["AL_07"]] if v["AL_07"] >= 0 else "—",
                                "tabaco": "Sí" if v["TA_06"] >= 1 else "No",
                                "frec_tabaco": et["TA_06"][v["TA_06"]] if v["TA_06"] >= 1 else "—",
                                "tranq": "Sí" if v["P1A_TR"] == 1 else "No",
                                "r_cig": et["PR_06_1"][v["PR_06_1"]], "r_alc": et["PR_06_2"][v["PR_06_2"]],
                                "r_tr": et["PR_06_3B"][v["PR_06_3B"]]}})

    # --- gráficos descriptivos
    alc, tab, tr = V["AL_07"] >= 0, V["TA_06"] >= 1, V["P1A_TR"] == 1
    consumos = [int(alc.sum()), int(tab.sum()), int(tr.sum())]
    nombres = ["Alcohol", "Tabaco", "Tranquilizantes"]
    top = int(np.argmax(consumos))
    g1 = _grafico("consumo", "Consumo en los últimos 12 meses",
                  [_panel("Personas que consumieron (porcentaje sobre el total)", (None, n), nombres, consumos)],
                  f"{nombres[top]} es la sustancia más frecuente: la consumió el {_n(_pct(consumos[top], n))} % de las personas.")

    et_al = {k: v for k, v in et["AL_07"].items() if k >= 0}
    et_ta = {k: v for k, v in et["TA_06"].items() if k >= 1}
    c_al, v_al = _conteo_valores(V.loc[alc, "AL_07"], et_al)
    c_ta, v_ta = _conteo_valores(V.loc[tab, "TA_06"], et_ta)
    partes = []
    if alc.sum():
        partes.append(f"entre quienes tomaron alcohol, el {_n(_pct((V.loc[alc, 'AL_07'] >= 1).sum(), alc.sum()))} % "
                      "tuvo episodios de 5 o más tragos")
    if tab.sum():
        partes.append(f"entre quienes fumaron, el {_n(_pct((V.loc[tab, 'TA_06'] == 5).sum(), tab.sum()))} % fuma a diario")
    g2 = _grafico("frecuencia", "Con qué frecuencia consumen",
                  [_panel("Episodios de 5 o más tragos", (f"Solo quienes tomaron alcohol ({int(alc.sum())} personas)", int(alc.sum())), c_al, v_al),
                   _panel("Frecuencia de consumo de tabaco", (f"Solo quienes fumaron ({int(tab.sum())} personas)", int(tab.sum())), c_ta, v_ta)],
                  ("; ".join(partes).capitalize() + ".") if partes else "Nadie declaró consumo de alcohol ni de tabaco.")

    paneles, graves = [], []
    for var, nom in (("PR_06_1", "cigarrillo"), ("PR_06_2", "alcohol"), ("PR_06_3B", "tranquilizantes")):
        c, v = _conteo_valores(V[var], et[var])
        paneles.append(_panel(f"Riesgo percibido: {nom}", None, c, v))
        graves.append(f"{nom} {_n(_pct((V[var] == 4).sum(), n))} %")
    g3 = _grafico("riesgo", "Cuánto riesgo perciben", paneles, "Perciben gran riesgo: " + ", ".join(graves) + ".")

    perfiles = [{"titulo": titulo_de(g), "cantidad": int((grupos == g).sum()), "porcentaje": _pct((grupos == g).sum(), n)}
                for g in sorted(nosup.MODELO["nombres"])]
    perfiles.sort(key=lambda x: -x["cantidad"])
    resumen = {"perfiles": perfiles, "reasignadas": int(reasignados.sum())}
    return {**base, "filas": filas, "columnas": [{"clave": k, "titulo": t} for k, t in columnas],
            "resumen": resumen, "graficos": [g1, g2, g3]}, problemas


# ---------------------------------------------------------------- endpoint
@router.post("/{analisis}")
async def analizar(analisis: str, archivo: UploadFile = File(...)):
    if analisis not in CUESTIONARIOS:
        raise HTTPException(404, "Análisis inexistente")
    contenido = await archivo.read(MAX_BYTES + 1)
    if len(contenido) > MAX_BYTES:
        raise HTTPException(413, "El archivo es demasiado grande (máximo 2 MB).")
    df = _leer(contenido, CUESTIONARIOS[analisis]["preguntas"])
    if len(df) == 0:
        raise HTTPException(422, "El archivo no tiene filas con datos.")
    if len(df) > MAX_FILAS:
        raise HTTPException(413, f"El archivo tiene {len(df):,} filas y el máximo es {MAX_FILAS:,}. Dividilo en partes.".replace(",", "."))
    resultado, problemas = (_supervisado if analisis == "supervisado" else _no_supervisado)(df)
    return {**resultado, "total_filas": len(df), "analizadas": len(resultado["filas"]),
            "descartadas": len(problemas), "problemas": problemas[:MAX_PROBLEMAS]}
