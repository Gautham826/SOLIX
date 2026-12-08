import csv
import io
from datetime import timedelta

from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.services.data import CO2_KG_PER_KWH, NET_METERING_BANKING_LOSS, daily_totals, get_settings, load_series

router = APIRouter(prefix="/reports", tags=["Reports"])


def _report(db, user, period: str):
    s = get_settings(db, user.id)
    d = daily_totals(load_series(db, user.id))
    if d.empty:
        return s, d, None
    end = d["date"].max()
    days = {"daily": 1, "weekly": 7, "monthly": 30}.get(period, 7)
    d = d[d["date"] > end - timedelta(days=days)].copy()
    d["savings_inr"] = (d["self_use"] * s["import_rate"]).round(2)
    d["export_value_inr"] = (d["export"] * s["export_rate"] * (1 - NET_METERING_BANKING_LOSS)).round(2)
    d["co2_kg"] = (d["solar"] * CO2_KG_PER_KWH).round(2)
    return s, d, {"from": d["date"].min().isoformat(), "to": end.isoformat()}


@router.get("/summary")
def summary(period: str = "weekly", db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    s, d, rng = _report(db, user, period)
    if rng is None:
        return {"period": period, "rows": [], "totals": None}
    tot = d[["solar", "load", "self_use", "import", "export", "savings_inr", "export_value_inr", "co2_kg"]].sum().round(2).to_dict()
    return {
        "period": period, **rng,
        "user": {"name": user.name, "email": user.email, "city": s["city"], "capacity_kw": s["capacity_kw"],
                 "board": s["electricity_board"]},
        "totals": tot,
        "rows": [{**r, "date": r["date"].isoformat()} for r in d.to_dict("records")],
    }


@router.get("/csv")
def report_csv(period: str = "weekly", db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    _, d, rng = _report(db, user, period)
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(["date", "solar_kwh", "consumption_kwh", "self_use_kwh", "grid_import_kwh", "export_kwh",
                "savings_inr", "export_value_inr", "co2_saved_kg"])
    if rng:
        for r in d.to_dict("records"):
            w.writerow([r["date"], r["solar"], r["load"], r["self_use"], r["import"], r["export"],
                        r["savings_inr"], r["export_value_inr"], r["co2_kg"]])
    buf.seek(0)
    name = f"solix-{period}-report.csv"
    return StreamingResponse(iter([buf.getvalue()]), media_type="text/csv",
                             headers={"Content-Disposition": f"attachment; filename={name}"})
