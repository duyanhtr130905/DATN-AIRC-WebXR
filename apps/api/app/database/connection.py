from sqlalchemy import create_engine, text
from sqlalchemy.exc import SQLAlchemyError

from app.core.config import Settings

PRODUCT_SCHEMA = "0011_visitor_delete_proof"


class Database:
    """Lazy PostgreSQL pool; no DDL, seed or business writes."""

    def __init__(self, settings: Settings):
        self.engine = None
        if settings.database_url is not None:
            self.engine = create_engine(
                settings.database_url.get_secret_value(),
                pool_pre_ping=True,
                pool_size=2,
                max_overflow=0,
                pool_timeout=3,
                connect_args={"connect_timeout": 3, "options": "-c statement_timeout=3000"},
                hide_parameters=True,
            )

    def probe(self) -> str:
        if self.engine is None:
            return "not_configured"
        try:
            with self.engine.connect() as connection:
                return (
                    "ready"
                    if connection.execute(text("SELECT 1")).scalar_one() == 1
                    else "unavailable"
                )
        except SQLAlchemyError:
            # Never return credentials, server addresses or raw driver messages to clients.
            return "unavailable"

    def close(self) -> None:
        if self.engine is not None:
            self.engine.dispose()

    def probe_product_schema(self) -> str:
        try:
            with self.engine.connect() as connection:
                if connection.scalar(text("SELECT to_regclass('public.alembic_version')")) is None:
                    return "migration_mismatch"
                revisions = connection.scalars(
                    text("SELECT version_num FROM public.alembic_version")
                ).all()
                return "ready" if revisions == [PRODUCT_SCHEMA] else "migration_mismatch"
        except SQLAlchemyError:
            return "unavailable"
