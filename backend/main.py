from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from . import masivo, no_supervisado, supervisado
from .cuestionarios import CUESTIONARIOS

app = FastAPI(title="Quiz de modelos - MCTD 2026")

# Solo para desarrollo (el front corre en otro puerto). En producción front y back comparten dominio.
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:5173"], allow_methods=["*"], allow_headers=["*"])

app.include_router(supervisado.router)
app.include_router(no_supervisado.router)
app.include_router(masivo.router)


@app.get("/api/salud")
def salud():
    return {"estado": "ok", "modelos": ["supervisado", "no_supervisado"]}


@app.get("/api/cuestionarios/{quiz_id}")
def cuestionario(quiz_id: str):
    if quiz_id not in CUESTIONARIOS:
        raise HTTPException(404, "Cuestionario inexistente")
    return CUESTIONARIOS[quiz_id]


# Producción: el mismo servicio entrega la web compilada (frontend/dist). Va al final para no tapar /api.
DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"
if DIST.is_dir():
    app.mount("/", StaticFiles(directory=DIST, html=True), name="web")
