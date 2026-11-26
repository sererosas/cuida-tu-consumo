import io

import pandas as pd
from fastapi.testclient import TestClient

from backend.main import app
from backend.test_api import CON_CONSUMO, SIN_CONSUMO

c = TestClient(app)
COLS_SUP = ["edad", "ofrec_ma", "facil_ma", "facil_co", "riesgo_ma", "arte", "alcohol_12m", "al07", "tragos",
            "tabaco_vida", "tabaco_12m", "ta06"]
COLS_NOSUP = ["alcohol_12m", "al07", "tabaco_12m", "ta06", "tranq", "riesgo_cig", "riesgo_alc", "riesgo_tr"]

NS_SIN = dict(alcohol_12m=0, tabaco_12m=0, tranq=0, riesgo_cig=4, riesgo_alc=4, riesgo_tr=4)
NS_ALC = dict(alcohol_12m=1, al07=1, tabaco_12m=0, tranq=0, riesgo_cig=4, riesgo_alc=4, riesgo_tr=4)
NS_FUMA_DIARIO = dict(alcohol_12m=0, tabaco_12m=1, ta06=5, tranq=0, riesgo_cig=4, riesgo_alc=4, riesgo_tr=4)
NS_FUMA_AL_ANIO = dict(alcohol_12m=0, tabaco_12m=1, ta06=2, tranq=0, riesgo_cig=4, riesgo_alc=4, riesgo_tr=4)
NS_FUMA_POCO = dict(alcohol_12m=0, tabaco_12m=1, ta06=3, tranq=0, riesgo_cig=4, riesgo_alc=4, riesgo_tr=4)

def csv_de(filas, columnas, sep=";", codificacion="utf-8"):
    df = pd.DataFrame(filas, columns=columnas)
    return df.to_csv(sep=sep, index=False).encode(codificacion)


def subir(analisis, contenido, nombre="datos.csv"):
    return c.post(f"/api/masivo/{analisis}", files={"archivo": (nombre, io.BytesIO(contenido), "text/csv")})


def test_supervisado_coincide_con_el_cuestionario_individual():
    filas = [SIN_CONSUMO, CON_CONSUMO]
    r = subir("supervisado", csv_de(filas, COLS_SUP)).json()
    assert (r["total_filas"], r["analizadas"], r["descartadas"]) == (2, 2, 0)
    for fila, datos in zip(filas, r["filas"]):
        ind = c.post("/api/supervisado/predecir", json={"respuestas": fila}).json()
        assert datos["resultado"] == ("Con señales" if ind["clasificacion"] == "alto" else "Sin señales")
        assert datos["nivel"] == round(100 * ind["puntaje"])
    assert r["resumen"]["con_senales"] == 1 and len(r["graficos"]) == 3
    assert "xgboost" not in str(r).lower()


def test_separadores_codificacion_y_decimales():
    base = subir("supervisado", csv_de([SIN_CONSUMO], COLS_SUP)).json()["filas"][0]["resultado"]
    for sep in (",", ";", "\t"):
        assert subir("supervisado", csv_de([SIN_CONSUMO], COLS_SUP, sep)).json()["filas"][0]["resultado"] == base
    latin = csv_de([SIN_CONSUMO], COLS_SUP, codificacion="latin-1")
    assert subir("supervisado", latin).status_code == 200
    decimal_con_coma = csv_de([{**SIN_CONSUMO, "edad": "45,0"}], COLS_SUP)
    assert subir("supervisado", decimal_con_coma).json()["analizadas"] == 1


def test_filas_con_problemas_no_frenan_el_resto():
    filas = [SIN_CONSUMO, {**SIN_CONSUMO, "edad": 12}, {**SIN_CONSUMO, "ofrec_ma": 9},
             {k: v for k, v in SIN_CONSUMO.items() if k != "riesgo_ma"}, {**SIN_CONSUMO, "edad": "abc"}, CON_CONSUMO]
    r = subir("supervisado", csv_de(filas, COLS_SUP)).json()
    assert (r["analizadas"], r["descartadas"]) == (2, 4)
    assert [p["fila"] for p in r["problemas"]] == [3, 4, 5, 6]          # la fila 1 del archivo es el encabezado
    assert "'edad'" in r["problemas"][0]["motivo"] and "'ofrec_ma'" in r["problemas"][1]["motivo"]
    assert "Falta responder" in r["problemas"][2]["motivo"]
    assert [f["fila"] for f in r["filas"]] == [2, 7]


def test_errores_del_archivo():
    assert subir("supervisado", b"").status_code == 422
    assert subir("supervisado", b"PK\x03\x04xx").status_code == 422                        # Excel
    r = subir("supervisado", csv_de([SIN_CONSUMO], [x for x in COLS_SUP if x != "edad"]))
    assert r.status_code == 422 and "edad" in r.json()["detail"]
    assert subir("supervisado", csv_de([], COLS_SUP)).status_code == 422                   # sin filas
    assert subir("otro", csv_de([SIN_CONSUMO], COLS_SUP)).status_code == 404
    mil = csv_de([SIN_CONSUMO] * 1000, COLS_SUP)
    assert subir("supervisado", mil).status_code == 200
    assert subir("supervisado", csv_de([SIN_CONSUMO] * 1001, COLS_SUP)).status_code == 413


def test_regla_de_fumadores_en_masivo_y_en_individual():
    filas = [NS_SIN, NS_ALC, NS_FUMA_DIARIO, NS_FUMA_POCO, NS_FUMA_AL_ANIO]
    r = subir("no_supervisado", csv_de(filas, COLS_NOSUP)).json()
    perfiles = [f["resultado"] for f in r["filas"]]
    assert perfiles[0] == "Sin consumo de alcohol ni tabaco"
    assert perfiles[2] == perfiles[3] == "Consumo frecuente de tabaco"
    assert perfiles[4] == "Sin consumo de alcohol ni tabaco"        # fumó algunas veces al año: no se reasigna
    assert [f["ajustado"] for f in r["filas"]] == [False, False, True, True, False] and r["resumen"]["reasignadas"] == 2
    assert sum(p["cantidad"] for p in r["resumen"]["perfiles"]) == 5
    for fila, perfil in zip(filas, perfiles):                      # mismo resultado que el cuestionario individual
        assert c.post("/api/no-supervisado/asignar", json={"respuestas": fila}).json()["titulo"] == perfil
    ind = c.post("/api/no-supervisado/asignar", json={"respuestas": NS_FUMA_POCO}).json()
    assert ind["nota"] and "frecuencia menor" in ind["nota"]
    assert c.post("/api/no-supervisado/asignar", json={"respuestas": NS_FUMA_DIARIO}).json()["nota"] is None
    ind = c.post("/api/no-supervisado/asignar", json={"respuestas": NS_FUMA_AL_ANIO}).json()
    assert ind["titulo"] == "Sin consumo de alcohol ni tabaco" and "pocas veces" in ind["nota"]

def test_graficos_y_grilla():
    for analisis, filas, cols in (("supervisado", [SIN_CONSUMO, CON_CONSUMO], COLS_SUP), ("no_supervisado", [NS_SIN, NS_ALC], COLS_NOSUP)):
        r = subir(analisis, csv_de(filas, cols)).json()
        assert len(r["graficos"]) == 3
        for g in r["graficos"]:
            assert g["lectura"] and g["paneles"]
            for p in g["paneles"]:
                assert len(p["categorias"]) == len(p["conteos"]) == len(p["porcentajes"])
        claves = [col["clave"] for col in r["columnas"]]
        assert all(set(f["datos"]) == set(claves) for f in r["filas"])
