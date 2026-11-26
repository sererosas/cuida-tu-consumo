import numpy as np
import pandas as pd
from fastapi.testclient import TestClient

from backend.main import app
from backend.supervisado import MODELO as SUP
from backend.no_supervisado import MODELO as NOSUP

c = TestClient(app)

# Persona sin consumo (alcohol y tabaco): se espera perfil bajo
SIN_CONSUMO = {"edad": 45, "ofrec_ma": 4, "facil_ma": 2, "facil_co": 3, "riesgo_ma": 4, "arte": 0,
               "alcohol_12m": 0, "tabaco_vida": 0}
# Persona con consumo y mucha exposición: se espera perfil alto
CON_CONSUMO = {"edad": 22, "ofrec_ma": 1, "facil_ma": 1, "facil_co": 1, "riesgo_ma": 2, "arte": 1,
               "alcohol_12m": 1, "al07": 3, "tragos": 8, "tabaco_vida": 1, "tabaco_12m": 1, "ta06": 5}


def test_salud_y_cuestionarios():
    assert c.get("/api/salud").json()["estado"] == "ok"
    assert len(c.get("/api/cuestionarios/supervisado").json()["preguntas"]) == 12
    assert len(c.get("/api/cuestionarios/no_supervisado").json()["preguntas"]) == 8
    assert c.get("/api/cuestionarios/otro").status_code == 404


def test_supervisado_coincide_con_el_modelo():
    for resp, esperado in ((SIN_CONSUMO, "bajo"), (CON_CONSUMO, "alto")):
        r = c.post("/api/supervisado/predecir", json={"respuestas": resp}).json()
        fila = pd.DataFrame([r["variables"]])[SUP["columnas"]]
        directo = float(SUP["modelo"].predict_proba(fila)[0, 1])
        assert r["puntaje"] == round(directo, 3)
        assert r["clasificacion"] == esperado and r["recomendaciones"] and r["aviso"]
        assert "XGBoost" not in str(r)       # la respuesta pública no usa términos técnicos


def test_supervisado_saltos_y_derivadas():
    v = c.post("/api/supervisado/predecir", json={"respuestas": SIN_CONSUMO}).json()["variables"]
    assert (v["AL_07"], v["AL06_TRAGOS_TOTAL"], v["TA_06"], v["TA_03_no_aplica"]) == (-2, 0, -2, 1)
    # fumó alguna vez pero no en los últimos 12 meses: TA_03_no_aplica = 0 y TA_06 = -2
    resp = {**SIN_CONSUMO, "tabaco_vida": 1, "tabaco_12m": 0}
    v = c.post("/api/supervisado/predecir", json={"respuestas": resp}).json()["variables"]
    assert (v["TA_03_no_aplica"], v["TA_06"]) == (0, -2)
    # responder preguntas que se saltean no genera error y se ignora
    resp = {**SIN_CONSUMO, "al07": 3, "tragos": 8}
    v = c.post("/api/supervisado/predecir", json={"respuestas": resp}).json()["variables"]
    assert (v["AL_07"], v["AL06_TRAGOS_TOTAL"]) == (-2, 0)


def test_supervisado_validaciones():
    url = "/api/supervisado/predecir"
    r = c.post(url, json={"respuestas": {k: v for k, v in SIN_CONSUMO.items() if k != "edad"}})
    assert r.status_code == 422 and "Falta responder" in r.json()["detail"]["errores"][0]
    assert c.post(url, json={"respuestas": {**SIN_CONSUMO, "edad": 15}}).status_code == 422      # fuera de rango
    assert c.post(url, json={"respuestas": {**SIN_CONSUMO, "edad": 30.5}}).status_code == 422    # no entero
    assert c.post(url, json={"respuestas": {**SIN_CONSUMO, "ofrec_ma": 9}}).status_code == 422   # opción inválida
    assert c.post(url, json={"respuestas": {**SIN_CONSUMO, "edad": "30"}}).status_code == 422    # texto
    assert c.post(url, json={"respuestas": {**SIN_CONSUMO, "otra": 1}}).status_code == 422       # pregunta desconocida
    assert c.post(url, json={"respuestas": {**SIN_CONSUMO, "riesgo_ma": 5}}).status_code == 422  # opción quitada


def test_no_supervisado():
    url = "/api/no-supervisado/asignar"
    base = {"alcohol_12m": 0, "tabaco_12m": 0, "tranq": 0, "riesgo_cig": 4, "riesgo_alc": 4, "riesgo_tr": 4}
    r = c.post(url, json={"respuestas": base}).json()
    assert r["nombre"] == "Sin consumo de alcohol ni tabaco" and r["descripcion"]
    assert "K-Modes" not in str(r)
    assert len(r["grupos"]) == 5 and r["grupos"][r["grupo"]]["nombre"] == r["nombre"]
    assert r["titulo"] and r["consejos"]
    fuma = {"alcohol_12m": 1, "al07": 3, "tabaco_12m": 1, "ta06": 5, "tranq": 0,
            "riesgo_cig": 2, "riesgo_alc": 2, "riesgo_tr": 3}
    r = c.post(url, json={"respuestas": fuma}).json()
    fila = np.array([[r["variables"][k] for k in NOSUP["columnas"]]], dtype=int)
    assert r["grupo"] == int(NOSUP["modelo"].predict(fila)[0])
    assert c.post(url, json={"respuestas": {**base, "riesgo_cig": 5}}).status_code == 422


def test_modelos_separados():
    assert c.post("/api/supervisado/asignar", json={"respuestas": {}}).status_code in (404, 405)
    assert c.post("/api/no-supervisado/predecir", json={"respuestas": {}}).status_code in (404, 405)
