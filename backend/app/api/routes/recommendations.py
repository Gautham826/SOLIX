from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.services.engine import day_ahead

router = APIRouter(prefix="/recommendations", tags=["Recommendations"])


@router.get("/")
def get_recommendations(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """Recommendations generated from tomorrow's forecast and the optimised schedule."""
    return day_ahead(db, user)["recommendations"]
