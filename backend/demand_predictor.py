# backend/demand_predictor.py
"""
Modular hybrid demand predictor.

Functions:
- load_data()                : load optional production metadata (facilities, regions, products)
- _map_columns(df)           : map CSV columns to expected names
- preprocess_df(df)          : fill defaults, cast types
- predict_row(row)           : row-level hybrid prediction (multipliers)
- aggregate_predictions(preds): aggregate to region -> product structure
- build_production_plan(...) : simple allocation across facilities
- predict_from_df(df)        : main entrypoint for a DataFrame
- predict_from_csv(path_or_df): wrapper accepting path or DataFrame
"""

import os
import json
from datetime import datetime
from typing import Dict, List, Any, Union, Tuple
import pandas as pd
import numpy as np
from collections import defaultdict

# -----------------------
# Configuration / Maps
# -----------------------
SEASONAL_MAP = {
    1: 0.9, 2: 0.85, 3: 1.1, 4: 1.2, 5: 1.0, 6: 1.15,
    7: 1.25, 8: 1.2, 9: 1.1, 10: 0.95, 11: 1.3, 12: 1.4
}

REGION_FACTOR = {
    "urban": 1.1,
    "semi-urban": 1.05,
    "semi urban": 1.05,
    "rural": 0.95,
    "suburban": 1.0
}

FESTIVAL_FACTOR = {
    "christmas": 1.25,
    "eid": 1.2,
    "diwali": 1.3,
    "navratri": 1.15,
    "none": 1.0,
}

# -----------------------
# Utilities
# -----------------------
def _safe_float(x) -> float:
    try:
        return float(x)
    except Exception:
        return 0.0

def _norm_str(x) -> str:
    if pd.isna(x):
        return ""
    return str(x).strip().lower()

# -----------------------
# Data loader (optional)
# -----------------------
def load_data() -> Dict[str, Any]:
    """
    Try to load data/production-data.json relative to the repository.
    If not found, return a small fallback dataset.
    """
    candidates = [
        os.path.join(os.path.dirname(__file__), "..", "data", "production-data.json"),
        os.path.join(os.path.dirname(__file__), "..", "..", "data", "production-data.json"),
        os.path.join(os.getcwd(), "data", "production-data.json"),
    ]
    for p in candidates:
        if os.path.exists(p):
            try:
                with open(p, "r", encoding="utf-8") as f:
                    return json.load(f)
            except Exception:
                pass

    # fallback minimal dataset
    return {
        "regions": [
            {"id": "west", "name": "West", "population": 5000000, "climate": "mild", "historicalTrend": 0.02},
            {"id": "south", "name": "South", "population": 8000000, "climate": "humid", "historicalTrend": 0.03},
            {"id": "northeast", "name": "Northeast", "population": 3000000, "climate": "dry", "historicalTrend": -0.01},
        ],
        "products": [{"id": "A", "name": "A"}, {"id": "B", "name": "B"}, {"id": "C", "name": "C"}],
        "facilities": [
            {"id": "f1", "name": "Plant 1", "capacity": 20000, "products": ["A", "B"]},
            {"id": "f2", "name": "Plant 2", "capacity": 15000, "products": ["B", "C"]},
        ],
    }

# -----------------------
# Column mapping & preprocess
# -----------------------
def _map_columns(df: pd.DataFrame) -> Tuple[str, str, str, str, str]:
    """
    Return tuple of column names:
    (population_col, month_col, region_col, past_sales_col, festival_col, product_col)
    If a required column (product, past_sales) not found, return None where missing.
    """
    cols = {c.lower(): c for c in df.columns}
    pop_col = cols.get("population") or cols.get("pop") or None
    month_col = cols.get("month_number") or cols.get("month") or None
    region_col = cols.get("region_type") or cols.get("region") or None
    past_col = cols.get("past_sales") or cols.get("sales") or cols.get("quantity") or None
    festival_col = cols.get("festival") or cols.get("event") or None
    product_col = cols.get("product") or cols.get("product_name") or cols.get("item") or None

    return pop_col, month_col, region_col, past_col, festival_col, product_col

def preprocess_df(df: pd.DataFrame) -> Tuple[pd.DataFrame, Dict[str,str]]:
    """
    Normalize and fill defaults for missing columns.
    Returns processed df and mapping of effective column names.
    """
    df = df.copy()
    pop_col, month_col, region_col, past_col, festival_col, product_col = _map_columns(df)

    # validate required
    if not product_col or not past_col:
        raise ValueError("CSV must contain at least a product column and a numeric past_sales/sales/quantity column.")

    # ensure columns exist, create defaults where necessary
    if not month_col:
        df["month_number"] = 1
        month_col = "month_number"
    if not region_col:
        df["region_type"] = "Urban"
        region_col = "region_type"
    if not pop_col:
        df["population"] = 500000
        pop_col = "population"
    if not festival_col:
        df["festival"] = "None" 
        festival_col = "festival"

    # cast numeric columns
    df[past_col] = pd.to_numeric(df[past_col], errors="coerce").fillna(0)
    df[pop_col] = pd.to_numeric(df[pop_col], errors="coerce").fillna(0)
    # ensure month integer
    try:
        df[month_col] = pd.to_numeric(df[month_col], errors="coerce").fillna(1).astype(int)
    except Exception:
        df[month_col] = df[month_col].apply(lambda x: int(_safe_float(x) or 1))

    # normalize strings for region and festival and product
    df[region_col] = df[region_col].fillna("Urban").astype(str)
    df[festival_col] = df[festival_col].fillna("None").astype(str)
    df[product_col] = df[product_col].astype(str)

    mapping = {
        "population": pop_col,
        "month_number": month_col,
        "region_type": region_col,
        "past_sales": past_col,
        "festival": festival_col,
        "product": product_col,
    }
    return df, mapping

# -----------------------
# Row-level hybrid rule predictor
# -----------------------
def _row_predict(row: pd.Series, mapping: Dict[str,str]) -> Dict[str,Any]:
    pop = _safe_float(row[mapping["population"]])
    month = int(row[mapping["month_number"]]) if mapping["month_number"] in row else 1
    region = str(row[mapping["region_type"]]) if mapping["region_type"] in row else "Urban"
    past = _safe_float(row[mapping["past_sales"]])
    festival = str(row[mapping["festival"]]) if mapping["festival"] in row else "None"
    product = str(row[mapping["product"]]) if mapping["product"] in row else "UNKNOWN"

    sf = SEASONAL_MAP.get(int(month), 1.0)
    rf = REGION_FACTOR.get(region.strip().lower(), 1.0)
    ff = FESTIVAL_FACTOR.get(festival.strip().lower(), 1.0)

    # population influence — tuned small effect
    pop_infl = 1.0 + (pop / 50000000.0)  # adjust scale if needed

    # predicted = past_sales * seasonal * region * festival * pop_infl
    predicted = past * sf * rf * ff * pop_infl

    # demand level relative to past
    if past <= 0:
        level = "unknown"
    elif predicted > past * 1.25:
        level = "high"
    elif predicted > past * 0.9:
        level = "medium"
    else:
        level = "low"

    return {
        "region": region,
        "product": product,
        "predicted": int(round(predicted)),
        "past": int(round(past)),
        "factors": {
            "seasonal": round(sf,2),
            "region_factor": round(rf,2),
            "festival_factor": round(ff,2),
            "population_infl": round(pop_infl,4)
        },
        "demand_level": level
    }

# -----------------------
# Aggregation & confidence
# -----------------------
def _aggregate(preds: List[Dict[str,Any]]) -> Tuple[Dict[str, Dict[str, Any]], Dict[str,int]]:
    """
    Aggregate list of row-level predictions into region -> product -> aggregated info.
    Also return a product totals dict.
    """
    agg = defaultdict(lambda: defaultdict(list))
    for p in preds:
        r = p["region"]
        pid = p["product"]
        agg[r][pid].append(p)

    aggregated = {}
    product_totals = {}
    for region, prods in agg.items():
        aggregated.setdefault(region, {})
        for pid, entries in prods.items():
            qtys = [e["predicted"] for e in entries]
            pasts = [e["past"] for e in entries]
            avg_pred = int(round(float(np.mean(qtys)))) if qtys else 0
            avg_past = int(round(float(np.mean(pasts)))) if pasts else 0
            # coefficient of variation as a heuristic for confidence
            vals = np.array(qtys, dtype=float)
            if vals.size == 0 or vals.mean() == 0:
                cv = 0.0
            else:
                cv = float(vals.std() / (vals.mean() + 1e-9))
            confidence = int(max(50, min(95, 90 - cv * 100)))

            # rep factors from first entry (could be improved)
            factors = entries[0].get("factors", {})

            # demand level by aggregated rule
            if avg_past <= 0:
                dlevel = "unknown"
            elif avg_pred > avg_past * 1.25:
                dlevel = "high"
            elif avg_pred > avg_past * 0.9:
                dlevel = "medium"
            else:
                dlevel = "low"

            aggregated[region][pid] = {
                "quantity": int(avg_pred),
                "demand_level": dlevel,
                "confidence": confidence,
                "factors": factors
            }
            product_totals.setdefault(pid, 0)
            product_totals[pid] += int(avg_pred)
    return aggregated, product_totals

# -----------------------
# Production plan (simple)
# -----------------------
def build_production_plan(product_totals: Dict[str,int], facilities: List[Dict[str,Any]]) -> Dict[str,Any]:
    """
    Distribute product totals to facilities that can make them.
    Strategy:
     - For each product, find supporting facilities (by product id in f['products'])
     - Split equally among supporting facilities
     - Compute utilization = allocated / capacity
    """
    plan = {}
    if not facilities:
        return plan

    # init plan shapes
    for f in facilities:
        plan[f["id"]] = {"name": f.get("name", f["id"]), "allocations": {}, "total_allocated": 0, "utilization": 0}

    for pid, qty in product_totals.items():
        supporting = [f for f in facilities if pid in f.get("products", [])]
        if not supporting:
            supporting = facilities
        per_fac = int(qty / len(supporting)) if len(supporting) > 0 else 0
        for f in supporting:
            plan[f["id"]]["allocations"].setdefault(pid, 0)
            plan[f["id"]]["allocations"][pid] += per_fac
            plan[f["id"]]["total_allocated"] += per_fac

    # compute utilization
    for f in facilities:
        cap = f.get("capacity", 1)
        allocated = plan[f["id"]]["total_allocated"]
        util = int(min(100, round((allocated / cap) * 100))) if cap else 0
        plan[f["id"]]["utilization"] = util

    return plan

# -----------------------
# Scenarios helper
# -----------------------
def _scale_aggregated(aggregated: Dict[str, Dict[str,Any]], multiplier: float) -> Dict[str, Dict[str,Any]]:
    scaled = {}
    for region, prods in aggregated.items():
        scaled.setdefault(region, {})
        for pid, info in prods.items():
            scaled[region][pid] = {
                **info,
                "quantity": int(round(info["quantity"] * multiplier)),
                "confidence": info.get("confidence", 0),
                "demand_level": info.get("demand_level", "unknown"),
                "factors": info.get("factors", {})
            }
    return scaled

# -----------------------
# Main predict_from_df
# -----------------------
def predict_from_df(df: pd.DataFrame) -> Dict[str, Any]:
    """
    Main hybrid predictor pipeline accepting a pandas DataFrame.
    Returns a dictionary with:
      - totalDemand
      - regionalDemand (region -> product -> info)
      - productDemand (list)
      - productionPlan
      - scenarios (baseline, increase_20, decrease_15, increase_50)
    """
    # preprocess
    df_proc, mapping = preprocess_df(df)

    # row-level predictions
    preds = []
    for _, row in df_proc.iterrows():
        preds.append(_row_predict(row, mapping))

    # aggregate
    aggregated, product_totals = _aggregate(preds)

    # product demand list
    product_demand_list = [{"name": k, "demand": v} for k,v in product_totals.items()]

    total_demand = int(sum(product_totals.values()))

    # production plan using data/production-data.json if exists
    data_meta = load_data()
    facilities = data_meta.get("facilities", [])

    prod_plan = build_production_plan(product_totals, facilities)

    result = {
        "totalDemand": total_demand,
        "regionalDemand": aggregated,
        "productDemand": product_demand_list,
        "productionPlan": prod_plan,
        "timestamp": datetime.utcnow().isoformat() + "Z",
        "parameters": {
            "model": "hybrid-rule-based-v1",
            "notes": "Hybrid rule-based model combining seasonal, region, festival multipliers with past-sales baseline"
        }
    }

    # add scenarios
    result["scenarios"] = {
        "baseline": aggregated,
        "increase_20": _scale_aggregated(aggregated, 1.2),
        "decrease_15": _scale_aggregated(aggregated, 0.85),
        "increase_50": _scale_aggregated(aggregated, 1.5)
    }

    return result

# -----------------------
# wrapper: accept path or df
# -----------------------
def predict_from_csv(path_or_df: Union[str, pd.DataFrame]) -> Dict[str, Any]:
    if isinstance(path_or_df, str):
        df = pd.read_csv(path_or_df)
    else:
        df = path_or_df.copy()
    return predict_from_df(df)

# -----------------------
# optional: quick CLI for dev
# -----------------------
if __name__ == "__main__":
    # if run directly, try to find data file under repo/data or ask user
    sample_paths = [
        os.path.join(os.getcwd(), "data", "production-data.csv"),
        os.path.join(os.getcwd(), "data", "sample.csv"),
    ]
    # no CLI parsing — just notify
    print("demand_predictor module (hybrid). Use predict_from_csv(path) from your app.")
