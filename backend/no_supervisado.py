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


@router.post("/asignar")
def asignar(entrada: Entrada):
    try:
        variables = construir_variables("no_supervisado", entrada.respuestas)
    except RespuestasInvalidas as e:
        raise HTTPException(422, detail={"mensaje": "Respuestas inválidas", "errores": e.errores})

    columnas = MODELO["columnas"]
    # K-Modes no avisa si recibe una categoría que no vio al entrenar: se valida acá
    no_vistas = [f"{c}={variables[c]}" for c in columnas if variables[c] not in MODELO["categorias"][c]]
    if no_vistas:
        raise HTTPException(422, detail={"mensaje": "Categorías no vistas en el entrenamiento", "errores": no_vistas})

    fila = np.array([[variables[c] for c in columnas]], dtype=int)
    grupo = int(MODELO["modelo"].predict(fila)[0])
    nombre = MODELO["nombres"][grupo]
    perfil = PERFILES.get(nombre, {"titulo": nombre, "descripcion": "", "consejos": []})
    return {
        "grupo": grupo,
        "nombre": nombre,
        "titulo": perfil["titulo"],
        "descripcion": perfil["descripcion"],
        "consejos": perfil["consejos"],
        "grupos": [{"grupo": g, "nombre": n, "titulo": PERFILES.get(n, {}).get("titulo", n)}
                   for g, n in sorted(MODELO["nombres"].items())],
        "aviso": ("Los perfiles describen patrones de consumo y de percepción de riesgo observados en una encuesta "
                  "nacional: no son un diagnóstico, no predicen conductas individuales y no reemplazan la consulta "
                  "con un profesional de la salud. Tus respuestas no se guardan."),
        "variables": variables,         # la web no lo muestra; sirve para verificar contra el notebook
    }
