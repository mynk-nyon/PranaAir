"""Health and non-sensitive system capability endpoints."""

from fastapi import APIRouter, Depends

from app.ai.assistant_service import AssistantService
from app.api.dependencies import get_air_quality_provider, get_assistant_service
from app.core.config import get_settings
from app.services.air_quality_provider import AirQualityProvider

router = APIRouter(tags=["System"])


@router.get("/api/health")
async def health_check() -> dict[str, str]:
    """Liveness probe endpoint."""
    settings = get_settings()
    return {
        "status": "ok",
        "service": settings.app_name,
        "version": settings.app_version,
    }


@router.get("/api/status")
async def system_status(
    aq_provider: AirQualityProvider = Depends(get_air_quality_provider),
    assistant: AssistantService = Depends(get_assistant_service),
) -> dict[str, object]:
    """Report active environmental and GenAI provider capabilities without exposing secrets."""
    return {
        "status": "operational",
        "environmental_provider": aq_provider.provider_name,
        "ai": assistant.active_provider_status,
    }
