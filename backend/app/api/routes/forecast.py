import csv
import io

from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.services import forecast_service as fs
from app.services.data import coords_for, get_settings, now_ist
from app.services.engine import context
from app.services.weather import get_weather, solar_factor

router = APIRouter(prefix="/forecast", tags=["Forecasting"])


@router.get("/")
def daily_forecast(days: int = 7, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    df, _, weather = context(db, user)
    return fs.forecast_daily(df, now_ist(), max(1, min(days, 30)), weather)


@router.get("/csv")
def forecast_csv(days: int = 30, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """Day-by-day forecast for the next `days` days (max 30) as a CSV download."""
    df, settings, weather = context(db, user)
    rows = fs.forecast_daily(df, now_ist(), max(1, min(days, 30)), weather)
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(["date", "predicted_solar_kwh", "predicted_consumption_kwh", "surplus_kwh", "deficit_kwh",
                "confidence_pct", "peak_load_hour", "peak_load_kw", "avg_cloud_cover_pct"])
    for r in rows:
        diff = r["predicted_solar"] - r["predicted_load"]
        w.writerow([r["forecast_date"], r["predicted_solar"], r["predicted_load"], round(max(diff, 0), 2), round(max(-diff, 0), 2),
                    round(r["confidence"] * 100), r["peak_load_hour"], r["peak_load_kw"],
                    "" if r["avg_cloud"] is None else r["avg_cloud"]])
    name = f"solix-forecast-{len(rows)}-days.csv"
    return StreamingResponse(iter([buf.getvalue()]), media_type="text/csv",
                             headers={"Content-Disposition": f'attachment; filename="{name}"'})


@router.get("/hourly")
def hourly_forecast(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    df, _, weather = context(db, user)
    fc = fs.forecast_hours(df, now_ist(), 24, weather)
    return [{
        "time": r.ds.strftime("%Y-%m-%d %H:00"), "hour": r.ds.strftime("%H:00"),
        "predicted_solar": r.solar, "predicted_load": r.load,
        "solar_lo": r.solar_lo, "solar_hi": r.solar_hi, "load_lo": r.load_lo, "load_hi": r.load_hi,
        "cloud_cover": r.cloud,
    } for r in fc.itertuples()]


@router.get("/accuracy")
def accuracy(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    df, _, weather = context(db, user)
    m = fs.get_models(df)
    return {
        "accuracy": m["accuracy"], "accuracy_solar": m["accuracy_solar"], "accuracy_load": m["accuracy_load"],
        "model": m["model"], "method": f"Holdout test on your last {fs.HOLDOUT_HOURS} hours (100% − WAPE)",
        "trained_on_hours": m["trained_on_hours"], "data_from": m["data_from"], "data_to": m["data_to"],
        "last_trained": m["trained_at"], "weather_adjusted": weather is not None,
        "prophet_installed": fs.HAS_PROPHET,
    }


@router.get("/weather")
def weather(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    s = get_settings(db, user.id)
    w = get_weather(*coords_for(s))
    if not w:
        return {"available": False, "city": s["city"]}
    now = now_ist().strftime("%Y-%m-%dT%H:00")
    upcoming = [(t, c) for t, c in w["hourly"].items() if t >= now][:24]
    return {
        "available": True, "city": s["city"], **w["current"],
        "solar_factor_now": round(solar_factor(w["current"].get("cloud_cover")), 2),
        "next_24h": [{"time": t, "cloud_cover": c, "temperature": w["temps"].get(t)} for t, c in upcoming],
    }
