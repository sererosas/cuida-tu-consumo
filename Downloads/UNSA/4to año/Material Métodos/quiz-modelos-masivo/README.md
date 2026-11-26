# Cuidá tu consumo

Herramienta de orientación y prevención de consumos problemáticos. Dos evaluaciones anónimas (no se guardan respuestas) sobre la ENCoPraC 2022 (INDEC y SEDRONAR).

## Funciones
- Dos evaluaciones individuales (señales de atención y perfil de consumo).
- Análisis de un archivo CSV (hasta 1.000 filas): resultado por persona, resumen y 3 gráficos descriptivos.
- Dónde pedir ayuda (Línea 141 y otros recursos).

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
Alternativa: Railway (`railway.json`, `Procfile`, `.python-version`). Ver pasos en la documentación del proyecto.
