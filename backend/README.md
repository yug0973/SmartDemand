# SmartDemand API

The FastAPI backend. Setup, the CSV format and the model are described in the [main README](../README.md).

- `main.py`: the app. `POST /upload/predict` takes a CSV as the multipart field `file`; `GET /health` returns `{"status":"ok"}`.
- `demand_predictor.py`: the rule-based model. `predict_from_csv()` accepts a file path or a pandas DataFrame and returns the forecast, the production plan and the scenarios.

```bash
python main.py                                       # or: uvicorn main:app --reload --port 8000
curl -F file=@../sample_sales.csv http://localhost:8000/upload/predict
```
