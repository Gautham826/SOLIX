"""Helpers for reading a user's meter data and settings."""
import json
from datetime import datetime
from zoneinfo import ZoneInfo

import pandas as pd
from sqlalchemy.orm import Session

from app.models.meter import MeterData
from app.models.settings import UserSettings

IST = ZoneInfo("Asia/Kolkata")
CO2_KG_PER_KWH = 0.82  # CEA grid emission factor for India (approx.)
NET_METERING_BANKING_LOSS = 0.08  # 8% banking loss under TN net metering (from the SOLIX PPT)

# Approximate coordinates for common Tamil Nadu cities (used for weather lookups).
CITY_COORDS = {
    "chennai": (13.08, 80.27), "coimbatore": (11.02, 76.96), "madurai": (9.93, 78.12),
    "tiruchirappalli": (10.79, 78.70), "trichy": (10.79, 78.70), "salem": (11.66, 78.15),
    "tirunelveli": (8.71, 77.76), "vellore": (12.92, 79.13), "erode": (11.34, 77.72),
    "thoothukudi": (8.76, 78.13), "tiruppur": (11.11, 77.34), "thanjavur": (10.79, 79.14),
}

DEFAULT_SETTINGS = {
    "city": "Chennai",
    "state": "Tamil Nadu",
    "pincode": "600001",
    "electricity_board": "TNEB / TANGEDCO",
    "capacity_kw": 5.0,
    "panels": 20,
    "install_date": "2024-01-15",
    "panel_brand": "Waaree 540W Mono PERC",
    "import_rate": 6.5,      # ₹/kWh bought from grid
    "export_rate": 4.5,      # ₹/kWh net-metering credit
    "peak_multiplier": 1.2,  # ToD surcharge in peak hours
    "battery_kwh": 10.0,     # 0 = no battery
    "battery_kw": 3.0,
    "self_consumption": True,
    "grid_feedback": True,
    "auto_tune": True,
    "public_api": False,
}


def now_ist() -> datetime:
    """Current time in India, as a naive datetime (meter data is stored as naive local time)."""
    return datetime.now(IST).replace(tzinfo=None)


def get_settings(db: Session, user_id: int) -> dict:
    row = db.get(UserSettings, user_id)
    data = dict(DEFAULT_SETTINGS)
    if row and row.data:
        try:
            data.update(json.loads(row.data))
        except ValueError:
            pass
    return data


def save_settings(db: Session, user_id: int, values: dict) -> dict:
    merged = get_settings(db, user_id)
    for k, v in values.items():
        if k in DEFAULT_SETTINGS:
            merged[k] = v
    row = db.get(UserSettings, user_id)
    if not row:
        row = UserSettings(user_id=user_id, data="{}")
        db.add(row)
    row.data = json.dumps(merged)
    db.commit()
    return merged


def coords_for(settings: dict) -> tuple[float, float]:
    return CITY_COORDS.get(str(settings.get("city", "")).strip().lower(), CITY_COORDS["chennai"])


def load_series(db: Session, user_id: int) -> pd.DataFrame:
    """Hourly series for a user: columns ds (naive local datetime), solar, load. Sorted, de-duplicated."""
    rows = (
        db.query(MeterData.timestamp, MeterData.solar_generation_kwh, MeterData.consumption_kwh)
        .filter(MeterData.user_id == user_id)
        .all()
    )
    if not rows:
        return pd.DataFrame(columns=["ds", "solar", "load"])
    df = pd.DataFrame(rows, columns=["ds", "solar", "load"])
    df["ds"] = pd.to_datetime(df["ds"]).dt.tz_localize(None).dt.floor("h")
    df = df.groupby("ds", as_index=False).mean().sort_values("ds")
    df["solar"] = df["solar"].fillna(0).clip(lower=0)
    df["load"] = df["load"].fillna(0).clip(lower=0)
    return df.reset_index(drop=True)


def daily_totals(df: pd.DataFrame) -> pd.DataFrame:
    if df.empty:
        return pd.DataFrame(columns=["date", "solar", "load", "self_use", "import", "export"])
    d = df.copy()
    d["self_use"] = d[["solar", "load"]].min(axis=1)
    d["import"] = (d["load"] - d["solar"]).clip(lower=0)
    d["export"] = (d["solar"] - d["load"]).clip(lower=0)
    d["date"] = d["ds"].dt.date
    out = d.groupby("date", as_index=False)[["solar", "load", "self_use", "import", "export"]].sum()
    return out.round(2)
