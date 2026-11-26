"""Modelo no supervisado (K-Modes): asigna a una persona a uno de los 5 grupos. Independiente del supervisado."""
from pathlib import Path

import joblib
import numpy as np
from fastapi import APIRouter, HTTPException

from .cuestionarios import RespuestasInvalidas, construir_variables
from .esquemas import Entrada

MODELO = joblib.load(Path(__file__).resolve().parent / "modelos" / "KModesModel1.pkl")
# MODELO = {"modelo": KModes, "columnas": [...], "categorias": {var: [...]}, "nombres": {grupo: nombre}}

# Textos de cada perfil (sección 4.3.1 del notebook), indexados por el nombre que guarda el modelo.
PERFILES = {
    "Sin consumo de alcohol ni tabaco": {
        "titulo": "Sin consumo de alcohol ni tabaco",
        "descripcion": ("Tus respuestas se parecen a las de personas que no bebieron ni fumaron en el último año. "
                        "Es el perfil más frecuente: reúne a 1 de cada 3 personas encuestadas."),
        "consejos": ["Mantené los hábitos y los espacios donde te sentís cómodo/a sin consumir.",
                     "Si alguien de tu entorno te preocupa, la Línea 141 también atiende a familiares y amigos."]},
    "Alcohol sin consumo excesivo": {
        "titulo": "Alcohol sin episodios de exceso",
        "descripcion": ("Tus respuestas se parecen a las de personas que toman alcohol, pero nunca llegan a 5 o más "
                        "tragos en un mismo día, y que no fuman (32 % de las personas encuestadas)."),
        "consejos": ["Conocer tus propios límites y respetarlos es una buena forma de cuidarte.",
                     "Evitá combinar alcohol con tranquilizantes u otros medicamentos sin consultar a un profesional."]},
    "Alcohol con episodios ocasionales": {
        "titulo": "Alcohol con episodios de exceso ocasionales",
        "descripcion": ("Tus respuestas se parecen a las de personas que alguna vez toman 5 o más tragos en un mismo día, "
                        "con baja frecuencia (menos de una vez al mes), y que no fuman (11 % de las personas encuestadas)."),
        "consejos": ["Los episodios de exceso, aunque sean ocasionales, aumentan los riesgos: pensá de antemano cuánto "
                     "querés tomar y cómo volver a casa.",
                     "Si notás que cuesta frenar o que se vuelven más frecuentes, es un buen momento para hablar con alguien."]},
    "Fumadores diarios de tabaco": {
        "titulo": "Consumo frecuente de tabaco",
        "descripcion": ("Tus respuestas se parecen a las de personas para quienes el tabaco es el hábito que más pesa "
                        "(11 % de las personas encuestadas)."),
        "consejos": ["Dejar de fumar es posible con apoyo: el Ministerio de Salud ofrece una línea gratuita, 0800-999-3040.",
                     "Si el tabaco se combina con otros consumos, la Línea 141 puede orientarte."]},
    "Menor percepción de riesgo": {
        "titulo": "Menor percepción de los riesgos",
        "descripcion": ("Tus respuestas se parecen a las de personas que perciben menos riesgo en consumir cigarrillos, "
                        "alcohol o tranquilizantes sin indicación médica (12 % de las personas encuestadas)."),
        "consejos": ["Que algo parezca poco riesgoso no lo hace más seguro: conviene informarse en fuentes confiables.",
                     "Los tranquilizantes sin indicación médica pueden ser peligrosos, sobre todo combinados con alcohol. "
                     "Ante dudas, consultá a un profesional."]},
}

router = APIRouter(prefix="/api/no-supervisado", tags=["No supervisado (K-Modes)"])

# --- Regla de corrección (el modelo no se modifica) ---------------------------------------------------------
# Quien fumó tabaco en el último año y no toma alcohol queda, por distancia, en el perfil "Sin consumo de alcohol
# ni tabaco" (en la ENCoPraC le ocurre a las 537 personas con ese patrón). Como el perfil dice lo contrario de lo
# que la persona respondió, se la pasa al perfil de tabaco. Para limitarla solo a quienes fuman a diario, cambiar
# FRECUENCIA_MINIMA a 5.
NOMBRE_SIN_CONSUMO = "Sin consumo de alcohol ni tabaco"
NOMBRE_TABACO = "Fumadores diarios de tabaco"
FRECUENCIA_MINIMA = 3
_ID = {nombre: g for g, nombre in MODELO["nombres"].items()}
_PERFILES_ALCOHOL = {"Alcohol sin consumo excesivo", "Alcohol con episodios ocasionales"}   # sus textos dicen "no fuman"


def asignar_grupos(filas: np.ndarray):
    """filas: matriz entera con las columnas del modelo. Devuelve (grupos, reasignados) aplicando la regla."""
    columnas = MODELO["columnas"]
    grupos = MODELO["modelo"].predict(filas).astype(int)
    fuma = filas[:, columnas.index("TA_06")] >= FRECUENCIA_MINIMA
    reasignados = (grupos == _ID[NOMBRE_SIN_CONSUMO]) & fuma
    return np.where(reasignados, _ID[NOMBRE_TABACO], grupos), reasignados


def nota_perfil(nombre: str, ta06: int, reasignado: bool):
    """Aclaración para quien fuma pero cae en un perfil cuyo texto no lo refleja del todo."""
    if reasignado and ta06 < 5:
        return ("Este perfil reúne sobre todo a personas que fuman a diario; vos indicaste una frecuencia menor, "
                "pero el tabaco es lo que más se destaca en tus respuestas.")
    if nombre == NOMBRE_SIN_CONSUMO and ta06 >= 1:
        return ("Aclaración: indicaste que fumaste tabaco pocas veces en el último año. Este perfil reúne sobre todo a "
                "personas que no consumen alcohol ni tabaco.")
    if nombre in _PERFILES_ALCOHOL and ta06 >= 1:
        return ("Aclaración: indicaste que fumaste tabaco en el último año. Este perfil se define sobre todo por tus "
                "hábitos con el alcohol.")
    return None


def categorias_no_vistas(variables: dict):
    # K-Modes no avisa si recibe una categoría que no vio al entrenar: se valida antes de predecir
    return [f"{c}={variables[c]}" for c in MODELO["columnas"] if variables[c] not in MODELO["categorias"][c]]


@router.post("/asignar")
def asignar(entrada: Entrada):
    try:
        variables = construir_variables("no_supervisado", entrada.respuestas)
    except RespuestasInvalidas as e:
        raise HTTPException(422, detail={"mensaje": "Respuestas inválidas", "errores": e.errores})

    no_vistas = categorias_no_vistas(variables)
    if no_vistas:
        raise HTTPException(422, detail={"mensaje": "Categorías no vistas en el entrenamiento", "errores": no_vistas})

    fila = np.array([[variables[c] for c in MODELO["columnas"]]], dtype=int)
    grupos, reasignados = asignar_grupos(fila)
    grupo = int(grupos[0])
    nombre = MODELO["nombres"][grupo]
    perfil = PERFILES.get(nombre, {"titulo": nombre, "descripcion": "", "consejos": []})
    return {
        "grupo": grupo,
        "nombre": nombre,
        "titulo": perfil["titulo"],
        "descripcion": perfil["descripcion"],
        "nota": nota_perfil(nombre, variables["TA_06"], bool(reasignados[0])),
        "consejos": perfil["consejos"],
        "grupos": [{"grupo": g, "nombre": n, "titulo": PERFILES.get(n, {}).get("titulo", n)}
                   for g, n in sorted(MODELO["nombres"].items())],
        "aviso": ("Los perfiles describen patrones de consumo y de percepción de riesgo observados en una encuesta "
                  "nacional: no son un diagnóstico, no predicen conductas individuales y no reemplazan la consulta "
                  "con un profesional de la salud. Tus respuestas no se guardan."),
        "variables": variables,         # la web no lo muestra; sirve para verificar contra el notebook
    }
