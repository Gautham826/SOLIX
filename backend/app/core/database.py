from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from app.core.config import settings

# SQLite (local file database) needs this flag to work with FastAPI.
_url = settings.DATABASE_URL
# Neon/Render hand out "postgres://" or "postgresql://" URLs. Pin the psycopg2 driver
# (in requirements.txt): newer SQLAlchemy would otherwise look for psycopg 3.
for _prefix in ("postgres://", "postgresql://"):
    if _url.startswith(_prefix):
        _url = "postgresql+psycopg2://" + _url[len(_prefix):]
        break
_connect_args = {"check_same_thread": False} if _url.startswith("sqlite") else {}
# pool_pre_ping: Neon closes idle connections, so check each one before use.
engine = create_engine(_url, connect_args=_connect_args, pool_pre_ping=True, pool_recycle=300)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()