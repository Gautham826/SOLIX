from fastapi import APIRouter, Depends
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.contact import ContactMessage

router = APIRouter(prefix="/contact", tags=["Contact"])


class ContactIn(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    email: EmailStr
    message: str = Field(min_length=1, max_length=4000)


@router.post("/")
def contact(body: ContactIn, db: Session = Depends(get_db)):
    """Landing-page contact form. Messages are stored for Team NexaGrid to read."""
    db.add(ContactMessage(name=body.name.strip(), email=body.email, message=body.message.strip()))
    db.commit()
    return {"ok": True, "message": "Thanks! Team NexaGrid will get back to you."}
