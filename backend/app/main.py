from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.database import Base, engine
from app.core.seed import seed_demo_user
from app.models import contact as contact_model, forecast, meter, recommendation, settings as settings_model, user  # noqa: F401  (register tables)
from app.api.routes import analytics, auth, contact, forecast as forecast_routes, market, meter as meter_routes
from app.api.routes import optimize, recommendations, reports, settings as settings_routes

Base.metadata.create_all(bind=engine)
seed_demo_user()

app = FastAPI(
    title="SOLIX API",
    description="AI-Powered Energy Intelligence Platform · Team NexaGrid",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.FRONTEND_ORIGINS.split(",") if o.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

for r in (auth, contact, meter_routes, forecast_routes, optimize, recommendations, settings_routes, market, analytics, reports):
    app.include_router(r.router)


@app.get("/")
def root():
    return {"message": "SOLIX API is running", "version": "2.0.0"}


@app.get("/health")
def health():
    return {"status": "healthy"}
