from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    database_url: str = "sqlite:///./data/kids_tv.db"
    admin_pin: str = "1234"
    curator_cron_hours: int = 12
    stream_cache_ttl_seconds: int = 3600
    cookies_from_browser: str = ""
    cors_origins: str = "*"
    curation_policy_path: str = ""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()
