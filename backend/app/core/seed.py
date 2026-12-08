"""Creates the public demo account on startup. It starts with no meter data: upload a CSV on the
Data Ingestion page (sample: backend/sample_meter_data_90days.csv) to fill every page.

The demo login is meant to be public (it is listed in the README). Change it with the
DEMO_EMAIL / DEMO_PASSWORD env vars, or turn it off with SEED_DEMO=false.
"""
import logging

from app.core.config import settings
from app.core.database import SessionLocal
from app.core.security import hash_password
from app.models.user import User, UserRole

log = logging.getLogger("solix.seed")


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
        # If the demo account already has uploaded data, train it in the background (caches are in memory).
        import threading
        from app.services.engine import warm_up
        threading.Thread(target=warm_up, args=(user.id,), daemon=True).start()
    except Exception:  # never stop the API from starting because of the demo seed
        db.rollback()
        log.exception("Demo seed failed")
    finally:
        db.close()
