"""Fase 5: pasa filas reales de la encuesta por la API y compara contra el cálculo directo de los modelos.
Uso: python -m backend.validar_dataset ruta/encoprac_2022_filtrado.csv"""
import sys
import numpy as np
import pandas as pd
from fastapi.testclient import TestClient
from backend.main import app
from backend.supervisado import MODELO as SUP
from backend.no_supervisado import MODELO as NOSUP, asignar_grupos

c = TestClient(app)
d = pd.read_csv(sys.argv[1], low_memory=False)
d["tragos"] = pd.to_numeric(d["AL06_TRAGOS_TOTAL"].astype(str).str.replace(",", "."), errors="coerce")
ok = lambda s, v: s.isin(v)

# --- Supervisado: filas expresables en el cuestionario ---
m = (ok(d.PR_05A, [1,2,3,4]) & ok(d.PR_03A, [1,2,3,4]) & ok(d.PR_03B, [1,2,3,4]) & ok(d.PR_06_6B, [1,2,3,4])
     & ok(d.SA_07__3, [0,1]) & d.EDAD_SEL.between(16, 75)
     & ((d.P1A_AL == 0) | (ok(d.AL_07, [0,1,2,3,4]) & d.tragos.between(1, 20)))
     & ((d.P1A_TA == 0) | ok(d.TA_06, [1,2,3,4,5])))
s = d[m].sample(1500, random_state=0)
print(f"Supervisado: {m.sum()} de {len(d)} filas expresables; se prueban {len(s)}")
difs = errs = 0; pred = []
for _, f in s.iterrows():
    fumo = int(pd.notna(f.TA_03)); a12 = int(f.P1A_AL == 1); t12 = int(fumo and f.P1A_TA == 1)
    r = {"edad": int(f.EDAD_SEL), "ofrec_ma": int(f.PR_05A), "facil_ma": int(f.PR_03A), "facil_co": int(f.PR_03B),
         "riesgo_ma": int(f.PR_06_6B), "arte": int(f.SA_07__3), "alcohol_12m": a12, "tabaco_vida": fumo}
    if a12: r.update(al07=int(f.AL_07), tragos=int(round(f.tragos)))
    if fumo: r["tabaco_12m"] = t12
    if t12: r["ta06"] = int(f.TA_06)
    resp = c.post("/api/supervisado/predecir", json={"respuestas": r})
    if resp.status_code != 200: errs += 1; continue
    j = resp.json(); v = j["variables"]
    esp = {"PR_05A": f.PR_05A, "PR_03A": f.PR_03A, "EDAD_SEL": f.EDAD_SEL, "PR_06_6B": f.PR_06_6B,
           "AL_07": f.AL_07 if a12 else -2, "TA_06": f.TA_06 if t12 else -2,
           "AL06_TRAGOS_TOTAL": min(round(f.tragos), 20) if a12 else 0, "TA_03_no_aplica": 1 - fumo,
           "PR_03B": f.PR_03B, "SA_07__3": f.SA_07__3}
    if any(abs(float(v[k]) - float(x)) > 1e-9 for k, x in esp.items()): difs += 1
    pred.append((f.P1A_MA_UNT, j["clasificacion"] == "alto"))
y, p = np.array(pred).T.astype(int)
print(f"  errores HTTP: {errs} | filas con variables distintas a las esperadas: {difs}")
print(f"  aciertos sobre consumo real de marihuana: sensibilidad {((p==1)&(y==1)).sum()/(y==1).sum():.2f}, especificidad {((p==0)&(y==0)).sum()/(y==0).sum():.2f}, % marcado 'alto' {p.mean():.2f}")

# --- No supervisado ---
m2 = (ok(d.PR_06_1, [1,2,3,4]) & ok(d.PR_06_2, [1,2,3,4]) & ok(d.PR_06_3B, [1,2,3,4]) & ok(d.P1A_TR, [0,1])
      & ((d.P1A_AL == 0) | ok(d.AL_07, [0,1,2,3,4])) & ((d.P1A_TA == 0) | ok(d.TA_06, [1,2,3,4,5])))
s2 = d[m2].sample(1500, random_state=0); print(f"No supervisado: {m2.sum()} filas expresables; se prueban {len(s2)}")
cols = NOSUP["columnas"]; dist = {}; difs = errs = 0
for _, f in s2.iterrows():
    a12 = int(f.P1A_AL == 1); t12 = int(f.P1A_TA == 1)
    r = {"alcohol_12m": a12, "tabaco_12m": t12, "tranq": int(f.P1A_TR), "riesgo_cig": int(f.PR_06_1),
         "riesgo_alc": int(f.PR_06_2), "riesgo_tr": int(f.PR_06_3B)}
    if a12: r["al07"] = int(f.AL_07)
    if t12: r["ta06"] = int(f.TA_06)
    resp = c.post("/api/no-supervisado/asignar", json={"respuestas": r})
    if resp.status_code != 200: errs += 1; continue
    j = resp.json(); dist[j["titulo"]] = dist.get(j["titulo"], 0) + 1
    fila = pd.DataFrame([j["variables"]])[cols].astype(int)
    if int(asignar_grupos(fila.to_numpy())[0][0]) != j["grupo"]: difs += 1
print(f"  errores HTTP: {errs} | asignaciones distintas al cálculo directo: {difs}")
for k, n in sorted(dist.items(), key=lambda x: -x[1]): print(f"  {n/sum(dist.values()):.0%}  {k}")
