from contextlib import asynccontextmanager
from typing import Callable

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException

from app.core.config import Settings
from app.database.connection import Database
from app.modules.admin_auth import router as admin_auth_router
from app.modules.admin_catalog import router as admin_catalog_router
from app.modules.admin_catalog import stream_router
from app.modules.catalog.router import router as catalog_router
from app.modules.product_reports import router as product_reports_router
from app.modules.product_visitor import router as product_visitor_router
from app.modules.realtime.dispatcher import Broker, Dispatcher
from app.modules.realtime.router import router as realtime_router
from app.modules.room_packages import router as room_packages_router
from app.modules.state.router import router as state_router
from app.modules.status import router
from app.modules.submissions import admin_router as admin_submissions_router
from app.modules.submissions import router as submissions_router
from app.modules.visitor import router as visitor_router
from app.modules.visitor_reports import router as visitor_reports_router


def create_app(
    settings: Settings | None = None,
    database_factory: Callable[[Settings], Database] = Database,
    *,
    expose_docs: bool = True,
) -> FastAPI:
    config = settings if settings is not None else Settings()

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        app.state.database = database_factory(config)
        app.state.admin_config = config
        app.state.origins = config.origins
        app.state.broker = Broker()
        app.state.dispatcher = Dispatcher(app.state.database.engine, app.state.broker)
        if config.realtime_dispatcher_enabled and config.database_url is not None:
            app.state.dispatcher.start()
        try:
            yield
        finally:
            try:
                await app.state.dispatcher.stop()
            finally:
                app.state.database.close()

    application = FastAPI(
        title="DATN AIRC Foundation API", version="0.1.0", lifespan=lifespan,
        openapi_url="/openapi.json" if expose_docs else None,
    )
    application.add_middleware(
        CORSMiddleware,
        allow_origins=config.origins,
        allow_credentials=False,
        allow_methods=["GET"],
        allow_headers=["Accept", "Content-Type"],
    )

    @application.exception_handler(HTTPException)
    async def http_error(request: Request, error: HTTPException):
        return JSONResponse(
            {
                "error": {
                    "code": error.detail
                    if isinstance(error.detail, str)
                    and error.detail
                    in {
                        "CATALOG_NOT_FOUND", "INVALID_CURSOR",
                        "DATABASE_UNAVAILABLE", "ROOM_PACKAGE_UNAVAILABLE",
                    }
                    else "HTTP_ERROR",
                    "message": "Yêu cầu không hợp lệ.",
                }
            },
            status_code=error.status_code,
            headers=error.headers,
        )

    @application.exception_handler(RequestValidationError)
    async def validation_error(request: Request, error: RequestValidationError):
        return JSONResponse(
            {"error": {"code": "VALIDATION_ERROR", "message": "Dữ liệu không hợp lệ."}},
            status_code=422,
        )

    @application.exception_handler(Exception)
    async def internal_error(request: Request, error: Exception):
        return JSONResponse(
            {"error": {"code": "INTERNAL_ERROR", "message": "Lỗi nội bộ."}}, status_code=500
        )

    if config.agents_enabled and config.room_packages_local_enabled and config.admin_enabled:
        from app.modules.agent_tasks import TaskStore
        from app.modules.agents import router as agents_router

        application.state.agent_tasks = TaskStore()
        application.include_router(agents_router)
    if config.room_packages_local_enabled:
        application.include_router(room_packages_router)
    if config.room_packages_local_enabled and config.product_visitor_enabled:
            application.include_router(product_visitor_router)
    if config.room_packages_local_enabled and (
        config.product_questions_enabled or config.product_feedback_enabled
    ):
        application.include_router(submissions_router)
        if config.admin_enabled:
            application.include_router(admin_submissions_router)
    if config.admin_enabled:
        application.include_router(admin_auth_router)
        application.include_router(admin_catalog_router)
        application.include_router(stream_router)
        if config.room_packages_local_enabled and config.product_reports_enabled:
            application.include_router(product_reports_router)
    if config.visitor_synthetic_enabled:
        application.include_router(visitor_router)
        if config.admin_enabled:
            application.include_router(visitor_reports_router)
    application.include_router(router)
    application.include_router(catalog_router)
    application.include_router(realtime_router)
    application.include_router(state_router)
    return application
