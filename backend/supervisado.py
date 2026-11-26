"""Modelo supervisado (XGBoost): perfil de riesgo de consumo de marihuana. Independiente del no supervisado."""
from pathlib import Path

import json

import pandas as pd
from fastapi import APIRouter, HTTPException
from xgboost import XGBClassifier

from .cuestionarios import RespuestasInvalidas, construir_variables
from .esquemas import Entrada

# El modelo se guarda en el formato nativo de XGBoost (.ubj), que no depende de pickle, y el umbral y las
# columnas en un JSON aparte.
_CARPETA = Path(__file__).resolve().parent / "modelos"
_modelo = XGBClassifier()
_modelo.load_model(str(_CARPETA / "XGBModel1.ubj"))
with open(_CARPETA / "XGBModel1_meta.json", encoding="utf-8") as f:
    _meta = json.load(f)
MODELO = {"modelo": _modelo, "umbral": _meta["umbral"], "columnas": _meta["columnas"]}

router = APIRouter(prefix="/api/supervisado", tags=["Supervisado (XGBoost)"])

TEXTOS = {
    "alto": {
        "titulo": "Hay señales a las que conviene prestar atención",
        "mensaje": ("Tus respuestas se parecen a las de muchas personas que declararon haber consumido marihuana en el "
                    "último año. No significa que tengas un problema: es una señal para detenerte a pensar y hablar del tema."),
        "recomendaciones": [
            "Hablá del tema con alguien de confianza o con un profesional de la salud.",
            "Pensá de antemano cómo querés responder cuando te ofrezcan sustancias.",
            "Si querés orientación, podés llamar gratis y de forma anónima a la Línea 141, todos los días, las 24 horas.",
        ],
    },
    "bajo": {
        "titulo": "No aparecen señales marcadas en tus respuestas",
        "mensaje": ("Tus respuestas se parecen más a las de personas que no declararon consumo de marihuana en el último "
                    "año. Es una buena noticia, pero el contexto puede cambiar con el tiempo."),
        "recomendaciones": [
            "Seguí atento/a a los cambios en tu entorno, por ejemplo si empiezan a ofrecerte sustancias con más frecuencia.",
            "Si alguien cercano te preocupa, la Línea 141 también atiende a familiares y amigos.",
            "Podés repetir esta evaluación más adelante, si cambian tus hábitos o tu entorno.",
        ],
    },
}


@router.post("/predecir")
def predecir(entrada: Entrada):
    try:
        variables = construir_variables("supervisado", entrada.respuestas)
    except RespuestasInvalidas as e:
        raise HTTPException(422, detail={"mensaje": "Respuestas inválidas", "errores": e.errores})

    fila = pd.DataFrame([variables])[MODELO["columnas"]]            # mismo orden que en el entrenamiento
    puntaje = float(MODELO["modelo"].predict_proba(fila)[0, 1])
    alto = puntaje >= MODELO["umbral"]
    return {
        "clasificacion": "alto" if alto else "bajo",
        "puntaje": round(puntaje, 3),   # solo para posicionar el indicador visual; no se muestra como número
        "umbral": round(MODELO["umbral"], 3),
        "titulo": TEXTOS["alto" if alto else "bajo"]["titulo"],
        "mensaje": TEXTOS["alto" if alto else "bajo"]["mensaje"],
        "recomendaciones": TEXTOS["alto" if alto else "bajo"]["recomendaciones"],
        "considera": ("Se tuvieron en cuenta, entre otras cosas, si te ofrecieron sustancias y qué tan fácil sería "
                      "conseguirlas, tu edad, cuánto riesgo percibís en el consumo y tus hábitos con el alcohol y el tabaco."),
        "contexto": ("En la encuesta nacional, el 7,5 % de las personas declaró haber consumido marihuana con fines "
                     "no terapéuticos en el último año."),
        "aviso": ("Es una herramienta de orientación basada en una encuesta nacional: no es un diagnóstico, no mide "
                  "si tenés o no una adicción y no reemplaza la consulta con un profesional de la salud. Un resultado "
                  "sin señales marcadas tampoco significa que no haya riesgo. Tus respuestas no se guardan."),
        "variables": variables,         # la web no lo muestra; sirve para verificar contra el notebook
    }
