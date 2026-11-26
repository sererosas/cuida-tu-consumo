# Cuidá tu consumo 

https://cuida-tu-consumo.onrender.com

Herramienta de orientación y prevención de consumo problemático de sustancias psicoactivas. Permite realizar dos evaluaciones anónimas (no se guardan respuestas) y análisis masivo de datos basado en la ENCoPraC 2022 (INDEC y SEDRONAR).

## Funciones
- Dos evaluaciones individuales (señales de atención de riesgo de consumo de marihuana y perfil de consumo).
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

## Pruebas para el análisis masivo
[casos_perfil_500.csv](https://github.com/user-attachments/files/35476513/casos_perfil_500.csv)
[casos_senales_500.csv](https://github.com/user-attachments/files/35476511/casos_senales_500.csv)
