"""Orchestrator connecting live environmental data, GeminiProvider, and deterministic fallback."""

from __future__ import annotations

import logging

from app.ai.base import AIProviderError
from app.ai.deterministic_provider import DeterministicRecommendationProvider
from app.ai.gemini_provider import GeminiProvider
from app.core.config import Settings, get_settings
from app.core.security import sanitize_user_prompt
from app.schemas.ai import (
    AssistantChatRequest,
    AssistantChatResponse,
    ExplainImpactRequest,
    ExplainImpactResponse,
)
from app.schemas.location import LocationInfo
from app.services.air_quality_provider import AirQualityProvider
from app.services.sustainability_service import calculate_sustainability_metrics

logger = logging.getLogger(__name__)


class AssistantService:
    """Routes GenAI requests through Gemini when configured, with automatic validated fallback."""

    def __init__(
        self,
        *,
        air_quality_provider: AirQualityProvider,
        settings: Settings | None = None,
    ) -> None:
        self._aq_provider = air_quality_provider
        self._settings = settings or get_settings()
        self._fallback = DeterministicRecommendationProvider()
        self._gemini: GeminiProvider | None = None
        if self._settings.gemini_configured:
            try:
                self._gemini = GeminiProvider(self._settings)
            except AIProviderError:
                self._gemini = None

    @property
    def active_provider_status(self) -> dict[str, str | bool]:
        """Non-sensitive provider status for diagnostics/UI badge."""
        return {
            "gemini_configured": self._gemini is not None,
            "primary_provider": "gemini" if self._gemini is not None else "deterministic_fallback",
            "model_name": self._gemini.model_name if self._gemini is not None else self._fallback.model_name,
        }

    async def chat(self, request: AssistantChatRequest) -> AssistantChatResponse:
        location = LocationInfo(
            name=request.city,
            city=request.city,
            state=request.state,
            country="India",
            latitude=request.latitude,
            longitude=request.longitude,
            timezone="Asia/Kolkata",
            source="preset",
        )
        # Always ground against live verified environmental readings (never mock)
        snapshot = await self._aq_provider.fetch_air_quality(location)
        sanitized_question = sanitize_user_prompt(request.message)
        metrics = (
            calculate_sustainability_metrics(request.sustainability_input)
            if request.sustainability_input is not None
            else None
        )

        fallback_reason: str | None = None
        if self._gemini is not None:
            try:
                structured = await self._gemini.generate_chat_response(
                    sanitized_question=sanitized_question,
                    snapshot=snapshot,
                    profile=request.profile,
                    history=request.history,
                    sustainability_metrics=metrics,
                )
                return AssistantChatResponse(
                    provider_used="gemini",
                    model_name=self._gemini.model_name,
                    fallback_reason=None,
                    environmental_context_timestamp=snapshot.source.observation_time_local,
                    environmental_source=snapshot.source.provider_name,
                    structured_response=structured,
                )
            except AIProviderError as exc:
                fallback_reason = str(exc)
                logger.info("Falling back to deterministic AI provider: %s", fallback_reason)
        else:
            fallback_reason = "GEMINI_API_KEY is not configured; using deterministic environmental engine."

        structured = await self._fallback.generate_chat_response(
            sanitized_question=sanitized_question,
            snapshot=snapshot,
            profile=request.profile,
            history=request.history,
            sustainability_metrics=metrics,
        )
        return AssistantChatResponse(
            provider_used="deterministic_fallback",
            model_name=self._fallback.model_name,
            fallback_reason=fallback_reason,
            environmental_context_timestamp=snapshot.source.observation_time_local,
            environmental_source=snapshot.source.provider_name,
            structured_response=structured,
        )

    async def explain_impact(self, request: ExplainImpactRequest) -> ExplainImpactResponse:
        if self._gemini is not None:
            try:
                return await self._gemini.explain_sustainability_impact(
                    city=request.city,
                    profile=request.profile,
                    metrics=request.metrics,
                )
            except AIProviderError as exc:
                logger.info("Impact explanation falling back to deterministic provider: %s", exc)

        return await self._fallback.explain_sustainability_impact(
            city=request.city,
            profile=request.profile,
            metrics=request.metrics,
        )
