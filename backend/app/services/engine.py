"""One place that builds forecast -> optimisation -> recommendations for a user (with a short cache)."""
import time

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models.user import User
from app.services import forecast_service as fs
from app.services.data import coords_for, get_settings, load_series, now_ist
from app.services.optimizer import optimize
from app.services.recommend import build
from app.services.weather import get_weather

_cache: dict = {}
TTL = 10 * 60


def context(db: Session, user: User, need_data: bool = True):
    df = load_series(db, user.id)
    settings = get_settings(db, user.id)
    if need_data and len(df) < 24:
        raise HTTPException(400, "Not enough meter data yet. Upload at least 24 hours on the Data Ingestion page.")
    weather = get_weather(*coords_for(settings))
    return df, settings, weather


def day_ahead(db: Session, user: User) -> dict:
    df, settings, weather = context(db, user)
    key = (user.id, len(df), str(df["ds"].iloc[-1]), str(sorted(settings.items())), now_ist().strftime("%Y%m%d%H"))
    hit = _cache.get(user.id)
    if hit and hit[0] == key and time.time() - hit[1] < TTL:
        return hit[2]
    start = now_ist()
    fc = fs.forecast_hours(df, start, 24, weather)
    opt = optimize(fc, settings)
    recs = build(opt, getattr(user.role, "value", str(user.role)), settings)
    models = fs.get_models(df)
    result = {"forecast": fc, "optimization": opt, "recommendations": recs, "model": models, "settings": settings}
    _cache[user.id] = (key, time.time(), result)
    return result


def warm_up(user_id: int) -> None:
    """Train the forecast and build the plan in the background (after an upload or at startup),
    so the pages open instantly instead of each one waiting for training."""
    from app.core.database import SessionLocal
    db = SessionLocal()
    try:
        user = db.get(User, user_id)
        if user is not None and len(load_series(db, user_id)) >= 24:
            day_ahead(db, user)
    except Exception:  # warm-up is best effort; the next request trains normally
        pass
    finally:
        db.close()
