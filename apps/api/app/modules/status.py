from datetime import UTC, datetime
from typing import Literal

from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

router = APIRouter(prefix="/api", tags=["status"])


class HealthResponse(BaseModel):
    status: Literal["alive"]
    service: Literal["airc-api"]
    timestamp: datetime


class ReadyResponse(BaseModel):
    status: Literal["ready", "not_ready"]
    database: Literal["ready", "unavailable", "not_configured"]
    timestamp: datetime
    schema_status: Literal["ready", "migration_mismatch", "unavailable"] | None = Field(
        default=None, serialization_alias="schema"
    )


@router.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    return HealthResponse(status="alive", service="airc-api", timestamp=datetime.now(UTC))


@router.get("/ready", response_model=ReadyResponse, responses={503: {"model": ReadyResponse}})
def ready(request: Request) -> JSONResponse:
    service = request.app.state.database
    database = service.probe()
    schema = None
    if database == "ready" and request.app.state.admin_config.room_packages_local_enabled:
        schema = service.probe_product_schema()
    available = database == "ready" and schema in {None, "ready"}
    result = ReadyResponse(
        status="ready" if available else "not_ready",
        database=database,
        timestamp=datetime.now(UTC),
        schema_status=schema,
    )
    return JSONResponse(
        result.model_dump(mode="json", by_alias=True, exclude_none=True),
        status_code=200 if available else 503,
    )
