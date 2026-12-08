"""Solar generation and load forecasting.

Primary model: Facebook Prophet, trained per user on their own hourly meter data
(daily + weekly seasonality, flat growth so forecasts don't drift).
Weather: the solar forecast is adjusted with Open-Meteo's hourly cloud-cover forecast.
Accuracy: measured, not assumed - the model is re-trained without the last 48 hours
and scored on them (100% minus weighted absolute percentage error).
Fallback: if Prophet isn't installed or there is too little data, a seasonal baseline
(average of the same hour over the last 14 days) is used, and the response says so.
"""
import threading
import logging
from datetime import datetime, timedelta

import numpy as np
import pandas as pd

from app.services.weather import solar_factor

logging.getLogger("cmdstanpy").setLevel(logging.WARNING)
logging.getLogger("prophet").setLevel(logging.WARNING)

try:
    from prophet import Prophet  # noqa: E402
    HAS_PROPHET = True
except Exception:  # pragma: no cover - depends on install
    HAS_PROPHET = False

MIN_HOURS_PROPHET = 72        # 3 days of hourly data
MIN_HOURS_ACCURACY = 24 * 7   # a week before we score a holdout
HOLDOUT_HOURS = 48

_cache: dict = {}
_train_lock = threading.Lock()


class _Baseline:
    """Average of the same hour-of-day over the most recent 14 days."""

    def __init__(self, df: pd.DataFrame, col: str):
        recent = df[df["ds"] >= df["ds"].max() - timedelta(days=14)]
        self.profile = recent.groupby(recent["ds"].dt.hour)[col].mean().reindex(range(24)).fillna(0)

    def predict(self, ds: pd.Series) -> pd.DataFrame:
        y = ds.dt.hour.map(self.profile).values
        return pd.DataFrame({"yhat": y, "yhat_lower": y * 0.85, "yhat_upper": y * 1.15})


class _ProphetModel:
    def __init__(self, df: pd.DataFrame, col: str):
        span_days = (df["ds"].max() - df["ds"].min()).days
        self.m = Prophet(
            growth="flat",
            daily_seasonality=True,
            weekly_seasonality=span_days >= 14,
            yearly_seasonality=span_days >= 365,
            interval_width=0.8,
            uncertainty_samples=200,  # default 1000 makes every prediction slow
            seasonality_mode="additive",
        )
        self.m.fit(df[["ds", col]].rename(columns={col: "y"}))

    def predict(self, ds: pd.Series) -> pd.DataFrame:
        f = self.m.predict(pd.DataFrame({"ds": ds}))
        return f[["yhat", "yhat_lower", "yhat_upper"]].reset_index(drop=True)


def _make(df: pd.DataFrame, col: str):
    if HAS_PROPHET and len(df) >= MIN_HOURS_PROPHET:
        return _ProphetModel(df, col)
    return _Baseline(df, col)


def _night_mask(df: pd.DataFrame) -> pd.Series:
    """Hours of day where this site never really produces solar (so forecasts there are forced to 0)."""
    prof = df.groupby(df["ds"].dt.hour)["solar"].mean().reindex(range(24)).fillna(0)
    peak = prof.max() or 1
    return prof <= 0.02 * peak


def _wape_accuracy(actual: np.ndarray, pred: np.ndarray) -> float | None:
    denom = np.abs(actual).sum()
    if denom <= 0:
        return None
    return float(max(0.0, 100 * (1 - np.abs(actual - pred).sum() / denom)))


def get_models(df: pd.DataFrame) -> dict:
    """Fit (or reuse cached) solar + load models for this exact dataset."""
    key = (len(df), str(df["ds"].iloc[-1]), round(float(df["solar"].sum()), 3), round(float(df["load"].sum()), 3))
    if key in _cache:
        return _cache[key]
    # One training at a time: requests that arrive meanwhile wait and reuse the result
    # instead of all training the same model in parallel on a small server.
    with _train_lock:
        if key in _cache:
            return _cache[key]
        return _train(df, key)


def _train(df: pd.DataFrame, key: tuple) -> dict:

    night = _night_mask(df)
    solar_m, load_m = _make(df, "solar"), _make(df, "load")
    name = "Prophet" if isinstance(solar_m, _ProphetModel) else "Seasonal baseline"

    acc = {"solar": None, "load": None}
    if len(df) >= MIN_HOURS_ACCURACY:
        train, test = df.iloc[:-HOLDOUT_HOURS], df.iloc[-HOLDOUT_HOURS:]
        for col in ("solar", "load"):
            m = _make(train, col)
            p = m.predict(test["ds"].reset_index(drop=True))["yhat"].clip(lower=0).values
            if col == "solar":
                p = np.where(test["ds"].dt.hour.map(night).values, 0, p)
            acc[col] = _wape_accuracy(test[col].values, p)

    scored = [v for v in acc.values() if v is not None]
    result = {
        "solar": solar_m, "load": load_m, "night": night, "model": name,
        "accuracy": round(float(np.mean(scored)), 1) if scored else None,
        "accuracy_solar": None if acc["solar"] is None else round(acc["solar"], 1),
        "accuracy_load": None if acc["load"] is None else round(acc["load"], 1),
        "trained_on_hours": len(df),
        "trained_at": datetime.now().isoformat(timespec="minutes"),
        "data_from": str(df["ds"].min().date()), "data_to": str(df["ds"].max().date()),
    }
    if len(_cache) > 20:
        _cache.clear()
    _cache[key] = result
    return result


def forecast_hours(df: pd.DataFrame, start: datetime, hours: int, weather: dict | None) -> pd.DataFrame:
    """Hourly forecast from `start` for `hours` hours. Columns: ds, solar, load, *_lo, *_hi, cloud."""
    models = get_models(df)
    ds = pd.Series(pd.date_range(start.replace(minute=0, second=0, microsecond=0), periods=hours, freq="h"))
    s = models["solar"].predict(ds).clip(lower=0)
    l = models["load"].predict(ds).clip(lower=0)

    night = ds.dt.hour.map(models["night"]).values
    clouds, factors = [], []
    for t in ds:
        c = weather["hourly"].get(t.strftime("%Y-%m-%dT%H:00")) if weather else None
        clouds.append(c)
        factors.append(solar_factor(c))
    f = np.array(factors)

    out = pd.DataFrame({
        "ds": ds,
        "solar": np.where(night, 0, s["yhat"].values * f),
        "solar_lo": np.where(night, 0, s["yhat_lower"].values * f),
        "solar_hi": np.where(night, 0, s["yhat_upper"].values * f),
        "load": l["yhat"].values,
        "load_lo": l["yhat_lower"].values,
        "load_hi": l["yhat_upper"].values,
        "cloud": clouds,
    })
    for c in ("solar", "solar_lo", "solar_hi", "load", "load_lo", "load_hi"):
        out[c] = out[c].clip(lower=0).round(2)
    return out


def forecast_daily(df: pd.DataFrame, start_day: datetime, days: int, weather: dict | None) -> list[dict]:
    hourly = forecast_hours(df, start_day.replace(hour=0), days * 24, weather)
    hourly["date"] = hourly["ds"].dt.date
    out = []
    for d, g in hourly.groupby("date"):
        solar = g["solar"].sum()
        spread = (g["solar_hi"] - g["solar_lo"]).sum() / 2
        conf = 1 - (spread / solar) if solar > 0 else 0.5
        peak_row = g.loc[g["load"].idxmax()]
        clouds = [c for c in g["cloud"] if c is not None]
        out.append({
            "forecast_date": d.isoformat(),
            "predicted_solar": round(float(solar), 2),
            "predicted_load": round(float(g["load"].sum()), 2),
            "confidence": round(float(min(0.99, max(0.5, conf))), 2),
            "peak_load_hour": peak_row["ds"].strftime("%H:00"),
            "peak_load_kw": round(float(peak_row["load"]), 2),
            "avg_cloud": round(float(np.mean(clouds)), 0) if clouds else None,
        })
    return out
