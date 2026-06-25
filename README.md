# 🚀 SmartDemand

> AI-Powered Demand Forecasting & Production Planning Platform for Manufacturing and Retail

![Next.js](https://img.shields.io/badge/Next.js-16-black)
![Python](https://img.shields.io/badge/Python-3.11-blue)
![Machine%20Learning-Scikit--Learn-orange)
![License](https://img.shields.io/badge/License-MIT-green)

## 📖 Overview

SmartDemand is an AI-powered demand forecasting and production planning platform designed to help manufacturing and retail businesses predict future product demand, optimize inventory, and improve production decisions.

The platform combines Machine Learning with an interactive analytics dashboard to transform historical sales data into actionable business insights.

---

## ✨ Features

- 📊 Interactive Analytics Dashboard
- 🤖 AI-Based Demand Forecasting
- 📁 CSV Upload & Data Validation
- 📈 Sales Trend Analysis
- 🏭 Production Planning Recommendations
- 📦 Inventory Optimization
- 🎯 Scenario Simulation
- 🌙 Modern Responsive UI
- ⚡ Real-Time Predictions

---

## 🛠 Tech Stack

### Frontend
- Next.js
- React
- TypeScript
- Tailwind CSS
- Shadcn UI

### Backend
- Python
- Flask
- Pandas
- NumPy
- Scikit-Learn

### Machine Learning
- Demand Forecasting
- Feature Engineering
- Data Preprocessing
- Predictive Analytics

---

## 📂 Project Structure

```text
SmartDemand
│
├── backend
│   ├── main.py
│   ├── demand_predictor.py
│   └── requirements.txt
│
├── frontend
│   ├── app
│   ├── components
│   ├── lib
│   ├── public
│   ├── package.json
│   └── ...
│
├── README.md
└── .gitignore
```

---

## ⚙️ Installation

### Clone Repository

```bash
git clone https://github.com/yug0973/SmartDemand.git
```

---

### Backend

```bash
cd backend

python -m venv .venv

# Windows
.venv\Scripts\activate

pip install -r requirements.txt

python main.py
```

---

### Frontend

```bash
cd frontend

npm install --legacy-peer-deps

npm run dev
```

---

## 📊 Dataset

The application accepts CSV files containing product demand data.

Required columns:

| Column | Type |
|----------|------|
| product | Text |
| past_sales | Numeric |

Example

| product | past_sales |
|-----------|------------|
| T-Shirts | 1250 |
| Jeans | 2100 |
| Jackets | 4700 |

---

## 🧠 Machine Learning Workflow

```text
CSV Upload
      │
      ▼
Data Validation
      │
      ▼
Data Preprocessing
      │
      ▼
Feature Engineering
      │
      ▼
Demand Prediction
      │
      ▼
Production Recommendation
      │
      ▼
Analytics Dashboard
```

---

## 🎯 Future Improvements

- LSTM Demand Forecasting
- XGBoost Integration
- ERP Integration
- Multi-User Authentication
- Cloud Deployment
- Real-Time Inventory Tracking
- Sales Forecast API

---

## 📸 Screenshots

> Add screenshots of:

- Dashboard
- Demand Prediction
- Analytics
- CSV Upload
- Production Planning

---

## 👨‍💻 Author

**Yug Brahmbhatt**

Computer Science Engineering Student

AI • Machine Learning • Full Stack Development

GitHub:
https://github.com/yug0973

---

## ⭐ Support

If you found this project useful, consider giving it a ⭐ on GitHub.
