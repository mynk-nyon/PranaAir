"""FastAPI application entrypoint for PranaAir backend."""

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api import (
    routes_ai,
    routes_air_quality,
    routes_health,
    routes_planner,
    routes_sustainability,
)
from app.core.config import get_settings
from app.core.logging import configure_logging
from app.core.security import SecurityHeadersMiddleware
from app.services.air_quality_provider import EnvironmentalDataError


def create_app() -> FastAPI:
    """Create and configure the FastAPI application instance."""
    settings = get_settings()
    configure_logging(settings.log_level)

    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        docs_url="/docs" if settings.app_env != "production" else None,
        redoc_url=None,
    )

    app.add_middleware(SecurityHeadersMiddleware)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=False,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type"],
    )

    @app.exception_handler(EnvironmentalDataError)
    async def environmental_error_handler(_: Request, exc: EnvironmentalDataError) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "detail": exc.message,
                "error_code": exc.error_code,
                "retryable": exc.retryable,
            },
        )

    app.include_router(routes_health.router)
    app.include_router(routes_air_quality.router)
    app.include_router(routes_planner.router)
    app.include_router(routes_sustainability.router)
    app.include_router(routes_ai.router)
    return app


app = create_app()
