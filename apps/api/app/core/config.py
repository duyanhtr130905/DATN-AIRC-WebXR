from urllib.parse import urlsplit

from pydantic import Field, SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy.engine import make_url


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore", hide_input_in_errors=True)

    agents_enabled: bool = False
    agent_semantic_enabled: bool = False
    agent_local_model: str | None = Field(default=None, min_length=1, max_length=128)
    agent_local_port: int | None = Field(default=None, ge=1024, le=65535)
    visitor_synthetic_enabled: bool = False
    room_packages_local_enabled: bool = False
    product_visitor_enabled: bool = False
    product_visitor_intents_per_window: int = Field(default=120, ge=1, le=1000)
    product_questions_enabled: bool = False
    product_feedback_enabled: bool = False
    product_reports_enabled: bool = False
    product_reports_export_enabled: bool = False
    product_session_retention_days: int = Field(default=30, ge=1, le=365)
    product_submission_retention_days: int = Field(default=90, ge=1, le=365)
    admin_enabled: bool = False
    admin_origin: str = "http://127.0.0.1:5173"

    @field_validator("admin_origin")
    @classmethod
    def validate_admin_origin(cls, value: str) -> str:
        parsed = urlsplit(value)
        if (
            parsed.scheme not in {"http", "https"}
            or parsed.hostname not in {"localhost", "127.0.0.1", "::1"}
            or parsed.path
            or parsed.query
            or parsed.fragment
            or parsed.username
            or parsed.password
        ):
            raise ValueError("Admin origin must be an explicit loopback HTTP or HTTPS origin")
        return value

    realtime_dispatcher_enabled: bool = True
    database_url: SecretStr | None = None
    cors_origins: str = "http://127.0.0.1:5173,http://localhost:5173"

    @field_validator("database_url")
    @classmethod
    def validate_database(cls, value: SecretStr | None) -> SecretStr | None:
        if value is not None:
            try:
                url = make_url(value.get_secret_value())
                valid = url.drivername == "postgresql+psycopg" and bool(url.host and url.database)
            except Exception:
                valid = False
            if not valid:
                raise ValueError("DATABASE_URL must use postgresql+psycopg with host and database")
        return value

    @field_validator("cors_origins")
    @classmethod
    def validate_origins(cls, value: str) -> str:
        for origin in value.split(","):
            parsed = urlsplit(origin.strip())
            if (
                parsed.scheme not in {"http", "https"}
                or not parsed.hostname
                or parsed.username
                or parsed.password
                or parsed.path
                or parsed.query
                or parsed.fragment
                or "*" in origin
            ):
                raise ValueError("CORS_ORIGINS requires explicit http(s) origins without paths")
        return value

    @property
    def origins(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",")]
