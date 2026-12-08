"""Creates the public demo account on startup so judges can log in and see data at once.

The demo login is meant to be public (it is listed in the README). Change it with the
DEMO_EMAIL / DEMO_PASSWORD env vars, or turn it off with SEED_DEMO=false.
"""
import csv
import logging
from datetime import datetime
from pathlib import Path

from app.core.config import settings
from app.core.database import SessionLocal
from app.core.security import hash_password
from app.models.meter import MeterData
from app.models.user import User, UserRole

log = logging.getLogger("solix.seed")
SAMPLE_CSV = Path(__file__).resolve().parents[2] / "sample_meter_data_90days.csv"


def seed_demo_user() -> None:
    if not settings.SEED_DEMO:
        return
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.email == settings.DEMO_EMAIL).first()
        if user is None:
            user = User(name="Demo User", email=settings.DEMO_EMAIL,
                        password=hash_password(settings.DEMO_PASSWORD), role=UserRole.household)
            db.add(user)
            db.commit()
            db.refresh(user)
            log.info("Created demo user %s", settings.DEMO_EMAIL)
        if db.query(MeterData.id).filter(MeterData.user_id == user.id).first() is None and SAMPLE_CSV.exists():
            with SAMPLE_CSV.open(encoding="utf-8-sig") as f:
                rows = [MeterData(user_id=user.id,
                                  timestamp=datetime.fromisoformat(r["timestamp"].strip()),
                                  consumption_kwh=float(r["consumption_kwh"]),
                                  solar_generation_kwh=float(r.get("solar_generation_kwh") or 0))
                        for r in csv.DictReader(f)]
            db.add_all(rows)
            db.commit()
            log.info("Loaded %d sample meter rows for the demo user", len(rows))
        # Train the demo forecast in the background (caches are in memory, so after every restart).
        import threading
        from app.services.engine import warm_up
        threading.Thread(target=warm_up, args=(user.id,), daemon=True).start()
    except Exception:  # never stop the API from starting because of the demo seed
        db.rollback()
        log.exception("Demo seed failed")
    finally:
        db.close()
