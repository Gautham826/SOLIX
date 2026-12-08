from datetime import timedelta

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.services.data import NET_METERING_BANKING_LOSS, get_settings, now_ist
from app.services.market import prices_for

router = APIRouter(prefix="/market", tags=["IEX Market"])


@router.get("/")
def market(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    s = get_settings(db, user.id)
    today = now_ist().date()
    blocks = prices_for(today)
    tomorrow = prices_for(today + timedelta(days=1))
    best = max(blocks, key=lambda b: b["dam"])
    low = min(blocks, key=lambda b: b["dam"])
    return {
        "sample_data": True,
        "note": "Fixed reference prices shaped like typical IEX DAM/RTM patterns (weekends 5% lower). Live IEX data needs a member/partner API.",
        "date": today.isoformat(),
        "today": blocks, "tomorrow": tomorrow,
        "avg_dam": round(sum(b["dam"] for b in blocks) / 24, 2),
        "avg_rtm": round(sum(b["rtm"] for b in blocks) / 24, 2),
        "best_hour": best, "lowest_hour": low,
        "net_metering_rate": round(s["export_rate"] * (1 - NET_METERING_BANKING_LOSS), 2),
    }
