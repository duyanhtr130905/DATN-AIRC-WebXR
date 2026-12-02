"""Export metadata and OpenAPI from a migrated, disposable AIRC demo database."""
import argparse
import json
import os
from pathlib import Path
import subprocess

from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url

from app.core.config import Settings
from app.database.visitor_guard import (
    database_identity,
    disposable_visitor_database,
    verified_local_server,
)
from app.main import create_app


def dump(connection, sql):
    return [dict(row) for row in connection.execute(text(sql)).mappings()]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--database", required=True, help="Explicit disposable database name")
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    output = args.output.resolve()
    url = make_url(os.environ["DATABASE_URL"])
    if (
        url.drivername != "postgresql+psycopg"
        or url.host != "127.0.0.1"
        or url.query
        or url.database != args.database
        or not disposable_visitor_database(args.database)
    ):
        parser.error("A confirmed disposable PostgreSQL loopback database is required")
    engine = create_engine(url, hide_parameters=True, connect_args={"connect_timeout": 3})
    try:
        with engine.connect() as connection:
            actual_name, host = database_identity(connection)
            if actual_name != args.database or not verified_local_server(url, actual_name, host):
                raise RuntimeError("Database identity mismatch")
            metadata = {
                "source_commit": subprocess.check_output(["git", "rev-parse", "HEAD"], text=True).strip(),
                "server": connection.scalar(text("show server_version")),
                "session_timezone": connection.scalar(text("show timezone")),
                "revision": connection.scalar(text("select version_num from alembic_version")),
                "columns": dump(connection, """
                    SELECT c.relname AS table_name, a.attname AS column_name,
                        format_type(a.atttypid,a.atttypmod) AS pg_type,
                        NOT a.attnotnull AS nullable, pg_get_expr(d.adbin,d.adrelid) AS default_value,
                        a.attgenerated::text AS generation, a.attidentity::text AS identity
                    FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
                    JOIN pg_attribute a ON a.attrelid=c.oid
                    LEFT JOIN pg_attrdef d ON d.adrelid=c.oid AND d.adnum=a.attnum
                    WHERE n.nspname='public' AND c.relkind='r' AND a.attnum>0 AND NOT a.attisdropped
                    ORDER BY c.relname,a.attnum
                """),
                "constraints": dump(connection, """
                    SELECT c.relname AS table_name, x.conname AS name, x.contype::text AS kind,
                        pg_get_constraintdef(x.oid) AS definition
                    FROM pg_constraint x JOIN pg_class c ON c.oid=x.conrelid
                    JOIN pg_namespace n ON n.oid=c.relnamespace
                    WHERE n.nspname='public' ORDER BY c.relname,x.conname
                """),
                "indexes": dump(connection, """
                    SELECT c.relname AS table_name, pg_get_indexdef(i.indexrelid) AS definition
                    FROM pg_index i JOIN pg_class c ON c.oid=i.indrelid
                    JOIN pg_namespace n ON n.oid=c.relnamespace
                    WHERE n.nspname='public' ORDER BY c.relname,i.indexrelid
                """),
                "triggers": dump(connection, """
                    SELECT c.relname AS table_name, pg_get_triggerdef(t.oid) AS definition
                    FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid
                    JOIN pg_namespace n ON n.oid=c.relnamespace
                    WHERE n.nspname='public' AND NOT t.tgisinternal ORDER BY c.relname,t.tgname
                """),
            }
    finally:
        engine.dispose()
    if not metadata["revision"]:
        raise RuntimeError("Run the guarded Alembic migration before exporting")
    def profile(**overrides):
        flags = {
            "admin_enabled": False,
            "visitor_synthetic_enabled": False,
            "room_packages_local_enabled": False,
            "product_visitor_enabled": False,
            "product_questions_enabled": False,
            "product_feedback_enabled": False,
            "product_reports_enabled": False,
            "product_reports_export_enabled": False,
        }
        return create_app(Settings(
            _env_file=None, admin_origin="http://127.0.0.1:5173",
            realtime_dispatcher_enabled=False, **(flags | overrides),
        ))
    default = profile()
    local = profile(
        admin_enabled=True, visitor_synthetic_enabled=True, room_packages_local_enabled=True,
    )
    product = profile(
        admin_enabled=True, room_packages_local_enabled=True, product_visitor_enabled=True,
        product_questions_enabled=True, product_feedback_enabled=True,
        product_reports_enabled=True, product_reports_export_enabled=True,
    )
    with TestClient(default, base_url="http://127.0.0.1:8000") as client:
        catalog = client.get("/api/v1/rooms")
        assert catalog.status_code == 200
        assert catalog.json() == {"data": [], "meta": {"schema_version": 1, "next_cursor": None}}
        ready = client.get("/api/ready")
        assert ready.status_code == 200
    output.mkdir(parents=True, exist_ok=True)
    files = {
        "postgres-catalog": metadata,
        "openapi": {
            "default": default.openapi(), "local_demo": local.openapi(),
            "local_product_synthetic": product.openapi(),
        },
        "catalog-runtime": {"status": catalog.status_code, "body": catalog.json(), "ready": ready.status_code},
    }
    for name, result in files.items():
        (output / f"{name}.json").write_text(
            json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
        )


if __name__ == "__main__":
    main()
