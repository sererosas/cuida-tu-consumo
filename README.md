# Cuidá tu consumo

Herramienta de orientación y prevención de consumos problemáticos. Dos evaluaciones anónimas (no se guardan respuestas) sobre la ENCoPraC 2022 (INDEC y SEDRONAR).

## Ejecutar en local
```
python -m venv .venv && .venv\Scripts\activate
pip install -r requirements-dev.txt
uvicorn backend.main:app --port 8000        # API + web compilada en http://localhost:8000
cd frontend && npm install && npm run dev   # modo desarrollo en http://localhost:5173
pytest backend
```
Antes de publicar: `cd frontend && npm run build` (el `dist` se versiona).

## Despliegue
Un único servicio en Render (`render.yaml`): FastAPI sirve la API y la web compilada.
