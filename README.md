# SmartDemand

Demand forecasting and production planning from a sales CSV. You upload past sales per product, and SmartDemand adjusts them for the month, the type of region, festivals and population. It shows the forecast by region and product, splits it across production plants, and compares three what-if scenarios.

The forecast is a rule-based model: fixed multipliers applied to past sales, not a trained machine-learning model.

![The dashboard after uploading sample_sales.csv: total demand 30,128 across 3 regions and 4 products; Urban 18,136, Semi-Urban 8,371 and Rural 3,621; a bar per product with Jackets highest at 13,300; a combined production plan at 88% utilization with 1, 2 and 6 month totals; and three scenarios, +20%, -15% and +50%](docs/dashboard.png)

## What it does

- **CSV upload:** drag and drop a file, or click to browse. Only two columns are required, a product and its past sales, and common alternative names are accepted (see below).
- **Forecast per row:** past sales × a month factor × a region factor × a festival factor × a small population factor. The month factor ranges from 0.85 (February) to 1.4 (December); Urban is 1.1, Semi-Urban 1.05 and Rural 0.95; Diwali is 1.3, Christmas 1.25, Eid 1.2 and Navratri 1.15.
- **Demand level:** each region and product is rated high (over 125% of past sales), medium (over 90%) or low, with a confidence score between 50% and 90% that drops as the rows for it disagree.
- **Regional and product totals:** the dashboard shows total demand, demand per region and a bar for each product.
- **Production plan:** each product's demand is split equally across the plants that make it, and each plant's utilization is its allocation over its capacity. The dashboard combines the plants into one view, with totals for 1, 2 and 6 months.
- **Scenarios:** the forecast scaled by +20%, -15% and +50%, each with its change from the baseline.

### CSV columns

| Meaning | Accepted names | If missing |
|---|---|---|
| Product (required) | `product`, `product_name`, `item` | the upload is refused |
| Past sales (required) | `past_sales`, `sales`, `quantity` | the upload is refused |
| Month, 1 to 12 | `month_number`, `month` | 1 (January) |
| Region type | `region_type`, `region` | Urban |
| Festival | `festival`, `event` | None |
| Population | `population`, `pop` | 500,000 |

Names are matched without regard to case. [`sample_sales.csv`](sample_sales.csv) has ten rows using every column, and gives the dashboard above.

## Tech stack

| Part | Built with |
|---|---|
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS 4, shadcn/ui |
| Backend | Python, FastAPI, Uvicorn, pandas, NumPy |

## Architecture

```mermaid
flowchart LR
  U[Browser] -- CSV, multipart POST --> A["FastAPI: /upload/predict"]
  A --> P[preprocess: map columns, fill defaults, cast numbers]
  P --> R[forecast each row with the multipliers]
  R --> G[aggregate by region and product, score confidence]
  G --> PL[split across plants by product]
  G --> S[scale into scenarios]
  PL --> J[JSON result]
  S --> J
  J --> U
```

- **`backend/main.py`** is the FastAPI app: `POST /upload/predict` takes the CSV, and `GET /health` reports status.
- **`backend/demand_predictor.py`** holds the model: column mapping, the multiplier tables, aggregation, confidence, the production plan and the scenarios.
- **`frontend/app/page.tsx`** renders the dashboard from the JSON result, and **`frontend/components/demand-predictor.tsx`** is the upload box. The API address comes from `NEXT_PUBLIC_API_URL`, defaulting to `http://localhost:8000`.

## Run it locally

You need Python 3.10 or later and Node.js 20. These steps were run on 5 December 2026 with Python 3.13 and Node 20.20.

```bash
git clone https://github.com/yug0973/SmartDemand.git
cd SmartDemand

# 1. The API, on http://localhost:8000
cd backend
python -m venv .venv
.venv\Scripts\activate          # Windows; on macOS or Linux: source .venv/bin/activate
pip install -r requirements.txt
python main.py
```

In a second terminal, from the repository root:

```bash
curl http://localhost:8000/health                                    # {"status":"ok"}
curl -F file=@sample_sales.csv http://localhost:8000/upload/predict  # {"success":true,"result":{"totalDemand":30128,...

# 2. The frontend, on http://localhost:3000
cd frontend
npm install --legacy-peer-deps
npm run dev
```

`--legacy-peer-deps` is needed: without it npm stops, because `vaul` 0.9.9 declares support only up to React 18. Open http://localhost:3000 and upload `sample_sales.csv`.

## A hard problem: taking whatever CSV a business already has

A small manufacturer's sales export won't have columns called `past_sales` and `month_number`. It might have `Item` and `Quantity`, blank cells, and text such as `n/a` among the numbers. Asking people to reformat their data first is where a tool like this loses them, so the predictor accepts what it is given and refuses only when it truly can't forecast.

- **Aliases, matched without case:** each column is looked up under several common names, so `Item,Quantity,Region` works as well as `product,past_sales,region_type`.
- **Required versus optional:** only a product and a sales figure are required. Without them the API returns an error naming the columns it needs. Every other column gets the default in the table above, so the forecast still runs.
- **Coercion, not crashes:** numbers are parsed with pandas and anything unreadable becomes 0, blank regions and festivals get their defaults, and months that don't parse fall back to 1. A sales figure of 0 is rated "unknown" rather than "low".
- **Errors as data:** the endpoint always answers with `success`, `result` and `error`, so the frontend shows the message in the upload box instead of failing silently.

## Known limitations

Found by running and reading the code; not fixed yet.

- **Not machine learning:** the forecast is the fixed multipliers above. `scikit-learn` is in `requirements.txt` but never imported.
- **Example plants:** the plan uses a built-in pair of plants (capacities 20,000 and 15,000, making products "A", "B" and "C") unless `data/production-data.json` exists, and the repository doesn't include one. Real product names never match them, so every product is split equally across both plants.
- **Utilization is capped at 100%:** a plant given more than its capacity still shows 100%. With the sample file, Plant 2 is given 15,063 units against a capacity of 15,000.
- **Fixed projections:** the 2 and 6 month totals are the 1 month total × 1.08 and × 1.25, and the scenarios are fixed scalings.
- **Region names are case-sensitive when grouping:** `rural` and `Rural` become two regions, although both get the same factor.
- **Confidence with one row:** a region and product with a single row always scores 90%.
- **The JSON endpoint is broken:** `POST /predict` calls `predict_demand()`, which `demand_predictor.py` doesn't define, so it always returns an error. The frontend uses `/upload/predict` only.
- **Unused code and loose versions:** the frontend still has components that aren't rendered (`dashboard.tsx`, `production-planner.tsx`, `scenario-simulator.tsx` and others) and a client-side model in `lib/demand-logic.ts` that nothing imports, and the Python requirements have no version pins.
