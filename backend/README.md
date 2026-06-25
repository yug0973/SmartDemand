FastAPI backend for demand prediction.

Files:
- main.py              : FastAPI app exposing /predict and /health
- demand_predictor.py  : Copied from the project's scripts/ directory (original path: /mnt/data/demand_analysis_extracted/scripts/demand_predictor.py)

How to run locally:
1. cd backend
2. python -m venv .venv
3. source .venv/bin/activate   # or .venv\Scripts\activate on Windows
4. pip install -r requirements.txt
5. uvicorn main:app --reload --port 8000

Example request (curl):
curl -X POST "http://localhost:8000/predict" -H "Content-Type: application/json" -d '{"data": {}}'

Notes:
- The FastAPI wrapper tries to call a function named `predict`, `run_prediction`, `forecast`, or `main` inside demand_predictor.py.
- If your script uses heavy models, consider saving the model and loading lazily on first request.