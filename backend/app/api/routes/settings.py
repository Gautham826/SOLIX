from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User, UserRole
from app.services.data import DEFAULT_SETTINGS, get_settings, save_settings

router = APIRouter(prefix="/settings", tags=["Settings & Profile"])


class ProfileUpdate(BaseModel):
    name: str | None = None
    role: str | None = None


def _profile(user: User):
    return {"id": user.id, "name": user.name, "email": user.email, "role": getattr(user.role, "value", user.role)}


@router.get("/")
def read(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return {"profile": _profile(user), "settings": get_settings(db, user.id)}


@router.put("/")
def update(values: dict, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    clean = {}
    for k, v in values.items():
        if k not in DEFAULT_SETTINGS:
            continue
        default = DEFAULT_SETTINGS[k]
        try:
            clean[k] = bool(v) if isinstance(default, bool) else float(v) if isinstance(default, float) \
                else int(v) if isinstance(default, int) else str(v)
        except (TypeError, ValueError):
            raise HTTPException(400, f"Invalid value for {k}")
    return {"profile": _profile(user), "settings": save_settings(db, user.id, clean)}


@router.put("/profile")
def update_profile(body: ProfileUpdate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if body.name and body.name.strip():
        user.name = body.name.strip()
    if body.role:
        try:
            user.role = UserRole(body.role)
        except ValueError:
            raise HTTPException(400, "Role must be household, msme or factory")
    db.commit()
    db.refresh(user)
    return _profile(user)
