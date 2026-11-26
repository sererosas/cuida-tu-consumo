"""Lee cuestionarios.json y convierte las respuestas del quiz en las variables que espera cada modelo."""
import json
from pathlib import Path

RUTA = Path(__file__).resolve().parent.parent / "cuestionarios.json"
with open(RUTA, encoding="utf-8") as f:
    CUESTIONARIOS = json.load(f)


class RespuestasInvalidas(ValueError):
    def __init__(self, errores):
        super().__init__("; ".join(errores))
        self.errores = errores


def _es_numero(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool)


def construir_variables(quiz_id, respuestas):
    """respuestas: {id_de_pregunta: valor}. Devuelve {variable_del_modelo: valor}.

    Aplica la lógica de saltos del cuestionario (por ejemplo, quien no tomó alcohol
    queda con AL_07 = -2 y 0 tragos) y valida opciones y rangos.
    """
    cuestionario = CUESTIONARIOS[quiz_id]
    errores, variables, omitidas = [], {}, set()

    ids = {p["id"] for p in cuestionario["preguntas"]}
    for desconocida in sorted(set(respuestas) - ids):
        errores.append(f"Pregunta desconocida: '{desconocida}'.")

    for p in cuestionario["preguntas"]:
        if p["id"] in omitidas:
            continue
        valor = respuestas.get(p["id"])
        if valor is None:
            errores.append(f"Falta responder: {p['texto']}")
            continue
        if not _es_numero(valor):
            errores.append(f"Respuesta no numérica en: {p['texto']}")
            continue

        if p["tipo"] == "opciones":
            if valor not in [o["valor"] for o in p["opciones"]]:
                errores.append(f"Opción inválida ({valor}) en: {p['texto']}")
                continue
        else:  # numero
            if not float(valor).is_integer() or not p["min"] <= valor <= p["max"]:
                errores.append(f"El valor debe ser un entero entre {p['min']} y {p['max']} en: {p['texto']}")
                continue
        valor = int(valor)

        if "derivada" in p:                                  # p. ej. TA_03_no_aplica
            variables[p["variable"]] = p["derivada"]["si" if valor == 1 else "no"]
        elif p.get("variable"):
            variables[p["variable"]] = valor

        if valor == 0 and "efecto_si_no" in p:               # respondió "No" a una pregunta filtro
            variables.update(p["efecto_si_no"])
            omitidas.update(p.get("saltar_si_no", []))

    if errores:
        raise RespuestasInvalidas(errores)
    faltan = set(cuestionario["variables_modelo"]) - set(variables)
    if faltan:                                               # error de configuración, no del usuario
        raise RuntimeError(f"El cuestionario no cubre las variables: {sorted(faltan)}")
    return variables
