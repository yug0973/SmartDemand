from fastapi import FastAPI, HTTPException, UploadFile, File
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware
import traceback
import uvicorn
import os
import importlib.util
import pandas as pd

# -----------------------------------------------------------
# Load demand_predictor module
# -----------------------------------------------------------
try:
    from . import demand_predictor as dp  # when running as package
except Exception:
    spec = importlib.util.spec_from_file_location(
        "demand_predictor",
        os.path.join(os.path.dirname(__file__), "demand_predictor.py")
    )
    dp = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(dp)

# -----------------------------------------------------------
# FastAPI App
# -----------------------------------------------------------
app = FastAPI(title="Demand Predictor API")

# Allow CORS for frontend
origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000"
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins + ["*"],  # allow all during dev
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# -----------------------------------------------------------
# Request Models
# -----------------------------------------------------------
class PredictRequest(BaseModel):
    regions: list
    products: list
    historicalSales: list


class PredictResponse(BaseModel):
    success: bool
    result: dict = {}
    error: str | None = None


# -----------------------------------------------------------
# /predict → legacy JSON based prediction (keeps compatibility)
# -----------------------------------------------------------
@app.post("/predict", response_model=PredictResponse)
def predict(payload: PredictRequest):

    try:
        if not hasattr(dp, "predict_demand"):
            raise Exception("predict_demand() not found in demand_predictor.py")

        result = dp.predict_demand(
            payload.regions,
            payload.products,
            payload.historicalSales
        )
        print("BACKEND OUTPUT:", result)

        return {"success": True, "result": result, "error": None}

    except Exception as e:
        traceback.print_exc()
        return {"success": False, "result": {}, "error": str(e)}


# -----------------------------------------------------------
# /upload/predict → CSV upload prediction endpoint (hybrid model)
# -----------------------------------------------------------
@app.post("/upload/predict")
async def upload_predict(file: UploadFile = File(...)):
    """
    Accept CSV file and return ML/hybrid predictions.
    """
    try:
        # read csv into pandas
        df = pd.read_csv(file.file)

        # call predictor wrapper if available
        if hasattr(dp, "predict_from_csv"):
            result = dp.predict_from_csv(df)

            # 🔥 PRINT BACKEND OUTPUT HERE
            print("\n===== BACKEND OUTPUT START =====")
            try:
                import json
                print(json.dumps(result, indent=2))
            except:
                print(result)
            print("===== BACKEND OUTPUT END =====\n")

            return {"success": True, "result": result, "error": None}

        else:
            # fallback: return basic preview
            preview = {
                "rows": len(df),
                "columns": list(df.columns),
                "sample": df.head().to_dict()
            }

            # print fallback too
            print("\n===== BACKEND OUTPUT START (PREVIEW) =====")
            print(preview)
            print("===== BACKEND OUTPUT END =====\n")

            return {"success": True, "result": preview, "error": None}

    except Exception as e:
        traceback.print_exc()
        return {"success": False, "result": {}, "error": str(e)}


# -----------------------------------------------------------
# Health Check
# -----------------------------------------------------------
@app.get("/health")
def health():
    return {"status": "ok"}



# -----------------------------------------------------------
# Run server (development)
# -----------------------------------------------------------
if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
