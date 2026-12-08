import csv
import io
from datetime import datetime

from fastapi import APIRouter, BackgroundTasks, Depends, File, UploadFile
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.meter import MeterData
from app.models.user import User
from app.services.data import NET_METERING_BANKING_LOSS, daily_totals, get_settings, load_series
from app.services.engine import warm_up
from app.services.market import export_price

router = APIRouter(prefix="/meter", tags=["Meter Data"])


@router.delete("/data")
def clear_data(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """Delete all of this user's meter readings (only their own), so they can start fresh."""
    n = db.query(MeterData).filter(MeterData.user_id == user.id).delete(synchronize_session=False)
    db.commit()
    return {"message": f"{n} records deleted", "deleted": n}


@router.post("/upload-csv")
async def upload_csv(background: BackgroundTasks, file: UploadFile = File(...), db: Session = Depends(get_db),
                     user: User = Depends(get_current_user)):
    content = await file.read()
    try:
        reader = csv.DictReader(io.StringIO(content.decode("utf-8-sig")))
    except UnicodeDecodeError:
        return {"message": "Error: the file is not a UTF-8 CSV", "inserted": 0, "skipped": 0}
    existing = {r[0].replace(tzinfo=None) for r in db.query(MeterData.timestamp).filter(MeterData.user_id == user.id).all()}
    rows, skipped, duplicates = [], 0, 0
    for row in reader:
        try:
            ts = datetime.fromisoformat(row["timestamp"].strip())
            if ts in existing:
                duplicates += 1
                continue
            rows.append({
                "user_id": user.id, "timestamp": ts,
                "consumption_kwh": float(row["consumption_kwh"].strip()),
                "solar_generation_kwh": float((row.get("solar_generation_kwh") or "0").strip() or 0),
            })
            existing.add(ts)
        except Exception:
            skipped += 1
    if rows:
        db.bulk_insert_mappings(MeterData, rows)  # one batch instead of one object per row
    db.commit()
    inserted = len(rows)
    if inserted:
        background.add_task(warm_up, user.id)  # start training now, in the background
    msg = f"{inserted} records uploaded successfully"
    if duplicates:
        msg += f", {duplicates} already stored"
    if skipped:
        msg += f", {skipped} invalid rows skipped"
    return {"message": msg, "inserted": inserted, "skipped": skipped, "duplicates": duplicates}


@router.get("/data")
def get_meter_data(limit: int = 100, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    rows = (db.query(MeterData).filter(MeterData.user_id == user.id)
            .order_by(MeterData.timestamp.desc()).limit(min(limit, 5000)).all())
    return [{"id": r.id, "timestamp": r.timestamp.replace(tzinfo=None).isoformat(),
             "consumption_kwh": r.consumption_kwh, "solar_generation_kwh": r.solar_generation_kwh} for r in rows]


@router.get("/summary")
def summary(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """Records stored, date range - for the Data Ingestion page."""
    df = load_series(db, user.id)
    if df.empty:
        return {"records": 0, "from": None, "to": None, "days": 0}
    return {"records": len(df), "from": df["ds"].min().isoformat(), "to": df["ds"].max().isoformat(),
            "days": int(df["ds"].dt.date.nunique())}


@router.get("/surplus")
def get_surplus(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """Latest day of meter data: generated, consumed, self-use, export, and net-metering vs IEX value."""
    df = load_series(db, user.id)
    s = get_settings(db, user.id)
    if df.empty:
        return {"date": None, "solar_generated": 0, "consumed": 0, "surplus": 0, "self_consumption": 0,
                "exported": 0, "grid_import": 0, "export_revenue_estimate": 0, "savings": 0,
                "net_metering_value": 0, "iex_value": 0, "banking_loss_kwh": 0}
    day = df["ds"].dt.date.max()
    d = df[df["ds"].dt.date == day]
    solar, load = float(d["solar"].sum()), float(d["load"].sum())
    self_use = float(d[["solar", "load"]].min(axis=1).sum())
    exported = float((d["solar"] - d["load"]).clip(lower=0).sum())
    grid = float((d["load"] - d["solar"]).clip(lower=0).sum())
    nm_value = exported * s["export_rate"] * (1 - NET_METERING_BANKING_LOSS)
    iex_value = sum(max(0, r.solar - r.load) * export_price(day, r.ds.hour) for r in d.itertuples())
    return {
        "date": day.isoformat(),
        "solar_generated": round(solar, 2), "consumed": round(load, 2),
        "surplus": round(max(0, solar - load), 2),
        "self_consumption": round(self_use, 2), "exported": round(exported, 2), "grid_import": round(grid, 2),
        "savings": round(self_use * s["import_rate"], 2),
        "export_revenue_estimate": round(max(nm_value, iex_value), 2),
        "net_metering_value": round(nm_value, 2), "iex_value": round(iex_value, 2),
        "banking_loss_kwh": round(exported * NET_METERING_BANKING_LOSS, 2),
        "import_rate": s["import_rate"], "export_rate": s["export_rate"],
    }


@router.get("/daily")
def daily(days: int = 30, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    s = get_settings(db, user.id)
    d = daily_totals(load_series(db, user.id)).tail(days)
    out = []
    for r in d.to_dict("records"):
        out.append({"date": r["date"].isoformat(), "solar": r["solar"], "load": r["load"], "self_use": r["self_use"],
                    "import": r["import"], "export": r["export"],
                    "surplus": round(max(0, r["solar"] - r["load"]), 2),
                    "savings": round(r["self_use"] * s["import_rate"], 2),
                    "revenue": round(r["export"] * s["export_rate"] * (1 - NET_METERING_BANKING_LOSS), 2)})
    return out
