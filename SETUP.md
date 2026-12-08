# SOLIX – run it locally

## Backend (FastAPI + Prophet + OR-Tools)
```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt        # includes prophet and ortools (a few minutes the first time)
copy .env.example .env                 # only the first time
uvicorn app.main:app --reload --port 8000
```
API docs: http://localhost:8000/docs

## Frontend (Next.js)
```powershell
cd frontend
copy .env.local.example .env.local     # only the first time
npm install
npm run dev
```
Open http://localhost:3000, register, log in, then upload
`backend/sample_meter_data_90days.csv` on **Data Ingestion**.

## Data the AI needs
| Data | Required? | Notes |
|---|---|---|
| Hourly meter CSV: `timestamp, consumption_kwh, solar_generation_kwh` | Yes | Min 24 h to run, 3 days for Prophet, 7 days for a measured accuracy, 60–90 days recommended |
| Location (Settings → city) | Yes | Used for the live cloud-cover forecast (Open-Meteo, free, no key) |
| Tariff: import ₹/kWh, net-metering ₹/kWh, peak multiplier | Yes (defaults given) | Used for savings, revenue and the optimiser |
| Battery kWh / kW | Optional | Set 0 if there is no battery |
| IEX DAM/RTM prices | Sample curve built in | Live prices need an IEX member / aggregator API |

## What is real vs. sample
- **Real:** Prophet forecasts trained per user, measured accuracy (48-hour holdout), weather
  adjustment, OR-Tools LP schedule, generated recommendations, per-user data, reports, analytics.
- **Sample:** IEX prices (clearly labelled in the app). LSTM is not included yet (Prophet only).

## Deploying
- Render (backend): set `DATABASE_URL`, `SECRET_KEY`, `FRONTEND_ORIGINS` in the dashboard; see `backend/render.yaml`.
  Never put secrets in the code.
- Vercel (frontend): set `NEXT_PUBLIC_API_URL` to the Render URL, then redeploy.
