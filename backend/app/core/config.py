from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    DATABASE_URL: str
    SECRET_KEY: str
    ALGORITHM: str = "HS256"
    # A day, so people aren't logged out mid-demo. Override with an env var if you want shorter.
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
    # Comma-separated list of frontend URLs allowed to call the API.
    FRONTEND_ORIGINS: str = "http://localhost:3000,http://127.0.0.1:3000,https://solix-black.vercel.app"
    # Public demo account (listed in the README), created on startup with 90 days of sample data.
    SEED_DEMO: bool = True
    DEMO_EMAIL: str = "demo@solix.in"
    DEMO_PASSWORD: str = "Solix@2026"

    class Config:
        env_file = ".env"
        extra = "ignore"


settings = Settings()
