from pydantic import PostgresDsn
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Comes from the environment or from .env. A missing variable stops the app with its name."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: PostgresDsn
    development: bool = False


settings = Settings()  # type: ignore[call-arg]  # the values come from the environment
