from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.services.engine import day_ahead

router = APIRouter(prefix="/optimize", tags=["Optimisation"])


@router.get("/")
@router.post("/")
def run(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """Optimise the next 24 hours: use / store / sell schedule with costs vs. a no-SOLIX baseline."""
    r = day_ahead(db, user)
    return {**r["optimization"], "model": r["model"]["model"]}
