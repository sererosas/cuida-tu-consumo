from pydantic import BaseModel, StrictFloat, StrictInt


class Entrada(BaseModel):
    """Cuerpo de las peticiones: {"respuestas": {"id_pregunta": valor, ...}}"""
    respuestas: dict[str, StrictInt | StrictFloat]
