import pandas as pd
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.services.data import CO2_KG_PER_KWH, NET_METERING_BANKING_LOSS, daily_totals, get_settings, load_series

router = APIRouter(prefix="/analytics", tags=["Analytics"])


@router.get("/")
def analytics(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    s = get_settings(db, user.id)
    df = load_series(db, user.id)
    d = daily_totals(df)
    if d.empty:
        return {"days": 0}
    d["co2_kg"] = (d["solar"] * CO2_KG_PER_KWH).round(2)
    d["renewable_share"] = (100 * d["self_use"] / d["load"].where(d["load"] > 0)).fillna(0).round(1)
    d["value"] = (d["self_use"] * s["import_rate"] + d["export"] * s["export_rate"] * (1 - NET_METERING_BANKING_LOSS)).round(2)
    d["week"] = pd.to_datetime(d["date"]).dt.to_period("W").astype(str)
    weekly = d.groupby("week", as_index=False)[["solar", "load", "export", "co2_kg", "value"]].sum().round(2)
    hourly = df.groupby(df["ds"].dt.hour)[["solar", "load"]].mean().round(2)
    best = d.loc[d["solar"].idxmax()]
    totals = {
        "solar_kwh": round(float(d["solar"].sum()), 1), "load_kwh": round(float(d["load"].sum()), 1),
        "exported_kwh": round(float(d["export"].sum()), 1), "co2_kg": round(float(d["co2_kg"].sum()), 1),
        "trees_equivalent": round(float(d["co2_kg"].sum()) / 21, 1),  # ~21 kg CO2 absorbed per tree per year
        "renewable_share": round(float(100 * d["self_use"].sum() / max(d["load"].sum(), 1e-9)), 1),
        "value_inr": round(float(d["value"].sum()), 0),
    }
    return {
        "days": len(d), "totals": totals,
        "best_day": {"date": best["date"].isoformat(), "solar": float(best["solar"])},
        "daily": [{**{k: (v.isoformat() if k == "date" else v) for k, v in r.items() if k != "week"}} for r in d.to_dict("records")],
        "weekly": weekly.to_dict("records"),
        "hourly_profile": [{"hour": f"{h:02d}:00", "solar": float(r.solar), "load": float(r.load)} for h, r in hourly.iterrows()],
    }
