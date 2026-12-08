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

The demo account already holds **90 days of hourly meter data** (a 5 kW home system), so every
page shows real results straight away. You can also **register your own account** and upload
`backend/sample_meter_data_90days.csv` on the **Data Ingestion** page.

> The backend runs on Render's free plan. It sleeps after 15 minutes without visits, so the
> **first** request can take about a minute. After that it is fast.

---

## ✨ What it does

| Page | What you get |
|---|---|
| Dashboard | Today's solar, consumption, surplus and savings, the 24-hour forecast, the AI plan and smart actions |
| Forecast | 24 h / 7 d / 30 d solar and load forecast with measured model accuracy and weather inputs |
| Optimization | Hour-by-hour plan: use, store in battery, sell, or buy from the grid (linear programming) |
| Market | Indicative IEX Day-Ahead / Real-Time price curves and the planned sales |
| Analytics | 90-day trends: generation, self-use, exports, savings and CO₂ avoided |
| Surplus Analysis | Net metering vs IEX selling, with banking loss and gain |
| Recommendations | Actions written for your role (household, MSME, factory) with the saving for each |
| Reports | Weekly / monthly summary, CSV download, print to PDF |
| Data Ingestion | Upload hourly meter CSV files; duplicates are skipped |
| Settings | Location, tariff, battery and profile, saved per user |

## 🧠 How the AI works

1. **Forecast:** a Prophet model is trained on each user's own meter data (daily and weekly
   seasonality). Accuracy is measured on a 48-hour holdout (100 − WAPE), about **90%** on the
   sample data.
2. **Weather:** a live cloud-cover forecast from Open-Meteo adjusts the solar forecast for your city.
3. **Optimise:** Google OR-Tools (GLOP linear programming) plans the next 24 hours for the
   lowest cost: battery charging, peak-hour (ToD) avoidance and the best time to sell.
4. **Recommend:** the plan is turned into plain actions with the rupee saving for each.

IEX prices are an indicative sample curve, clearly labelled in the app. A live IEX feed needs a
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
