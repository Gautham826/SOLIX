# ☀️ SOLIX — AI Energy Intelligence for Rooftop Solar

**SOLIX turns rooftop solar into smart revenue.** It forecasts tomorrow's solar generation and
your consumption, plans when to use, store and sell energy, and shows how much you save, for
households, MSMEs and factories in Tamil Nadu.

Built by **Team NexaGrid**.

---

## 🌐 Live demo

| | Link |
|---|---|
| Website | https://solix-black.vercel.app |
| API (docs) | https://solix-backend-madg.onrender.com/docs |

### 🔑 Demo login

| Email | Password |
|---|---|
| `demo@solix.in` | `Solix@2026` |

The demo account starts **empty**. Open **Data Ingestion**, click **Download sample CSV** (90 days of
hourly data for a 5 kW home, also in `backend/sample_meter_data_90days.csv`) and upload it. SOLIX stores it,
trains the forecast and calculates your surplus; every page then fills with results, and you can download a
**30-day forecast CSV**. **Clear my data** empties your account so you can upload again. You can also
**register your own account**.

> The backend runs on Render's free plan. It sleeps after 15 minutes without visits, so the
> **first** request can take about a minute. After that it is fast.

---

## ✨ What it does

| Page | What you get |
|---|---|
| Dashboard | Animated rooftop energy flow (solar → home / battery / grid), today's savings and earnings, the next-24-hour plan and the top actions |
| Forecast | 24 h / 7 d / 30 d solar and load forecast with measured accuracy and live weather |
| Energy Plan | Hour-by-hour plan from the optimiser (use, store, sell, buy) and the recommended actions for your role |
| Sell & Earn | Surplus analysis, net metering vs IEX, and IEX Day-Ahead / Real-Time price curves |
| Insights | 90-day analytics, CO₂ and trees equivalent, and weekly / monthly reports (CSV, print to PDF) |
| Data Ingestion | Upload hourly meter CSVs (sample file included); shows storage, forecast training and surplus results with charts |
| Settings | Location, tariff, battery and profile |

## 🧠 How the AI works

1. **Forecast:** a Prophet model is trained on each user's own meter data (daily and weekly
   seasonality). Accuracy is measured on a 48-hour holdout (100 − WAPE), about **90%** on the
   sample data.
2. **Weather:** a live cloud-cover forecast (Open-Meteo, with MET Norway as backup) adjusts the solar forecast for your city.
3. **Optimise:** Google OR-Tools (GLOP linear programming) plans the next 24 hours for the
   lowest cost: battery charging, peak-hour (ToD) avoidance and the best time to sell.
4. **Recommend:** the plan is turned into plain actions with the rupee saving for each.

IEX prices are a fixed reference curve shaped like typical IEX Day-Ahead prices (weekends 5% lower), clearly labelled in the app. A live IEX feed needs a
member or aggregator API.

## 🛠 Tech stack

- **Frontend:** Next.js 15, React 19, TypeScript, Tailwind CSS v4, Recharts. Hosted on Vercel.
- **Backend:** FastAPI, SQLAlchemy, JWT authentication, Prophet, OR-Tools, pandas. Hosted on Render.
- **Database:** PostgreSQL on Neon (SQLite when run locally).

```
Browser ──► Next.js (Vercel) ──► FastAPI (Render) ──► PostgreSQL (Neon)
                                    │
                                    ├─ Prophet forecast (per user)
                                    ├─ Open-Meteo weather
                                    └─ OR-Tools optimiser
```

---

## 💻 Run it locally (Windows PowerShell)

**Backend**
```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload --port 8000
```

**Frontend** (in a second terminal)
```powershell
cd frontend
copy .env.local.example .env.local
npm install
npm run dev
```

Open http://localhost:3000 and log in with the demo account above. It is created automatically
the first time the backend starts.

### Meter CSV format

```
timestamp,consumption_kwh,solar_generation_kwh
2026-09-09 00:00:00,0.51,0.00
```

Hourly rows. At least 24 hours of data is needed to run; 60–90 days gives the best forecasts.

---

## 🚀 Deployment

| Service | Settings |
|---|---|
| **Neon** (database) | Create a project and copy its connection string |
| **Render** (backend) | Root directory `backend`. Build `pip install -r requirements.txt`. Start `uvicorn app.main:app --host 0.0.0.0 --port $PORT`. Env vars: `DATABASE_URL` (Neon string), `SECRET_KEY` (long random text), `FRONTEND_ORIGINS` (the Vercel URL), `PYTHON_VERSION=3.11.9` |
| **Vercel** (frontend) | Root directory `frontend`. Env var `NEXT_PUBLIC_API_URL` = the Render URL |

Optional backend env vars: `DEMO_EMAIL`, `DEMO_PASSWORD`, `SEED_DEMO=false` to turn the demo account off.
Secrets live only in the Render and Vercel dashboards, never in the code.

---

## 🔭 Future scope

- LSTM model alongside Prophet (ensemble)
- Docker setup
- Live IEX price API
- Peer-to-peer energy trading between neighbours
- Mobile alerts for sell and peak windows

## 👥 Team NexaGrid

| Name | Role |
|---|---|
| Dharini G | UI/UX Designer |
| Gautham S | Full Stack Developer |
| Vishwa R K | Backend Developer |
| Yashawini M | ML Engineer |
