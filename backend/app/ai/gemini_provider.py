"""Google Gemini API provider using official google-genai SDK with structured outputs."""

from __future__ import annotations

import asyncio
import logging

from google import genai
from google.genai import types
from pydantic import BaseModel, Field, ValidationError

from app.ai.base import AIProvider, AIProviderError
from app.ai.prompt_builder import (
    SYSTEM_INSTRUCTION,
    build_chat_prompt,
    build_impact_explanation_prompt,
)
from app.core.config import Settings
from app.schemas.ai import (
    AssistantStructuredOutput,
    ChatHistoryTurn,
    ExplainImpactResponse,
)
from app.schemas.air_quality import AirQualitySnapshot
from app.schemas.profile import HouseholdProfile
from app.schemas.sustainability import SustainabilityMetrics

logger = logging.getLogger(__name__)


class _GeminiImpactPayload(BaseModel):
    explanation: str = Field(..., min_length=20)
    key_highlights: list[str] = Field(default_factory=list, max_length=5)
    limitations_note: str = Field(..., min_length=10)


class GeminiProvider(AIProvider):
    """Server-side Google Gemini integration with schema validation and timeouts."""

    def __init__(self, settings: Settings) -> None:
        if not settings.gemini_configured or settings.gemini_api_key is None:
            raise AIProviderError("GEMINI_API_KEY is not configured.")
        self._settings = settings
        self._client = genai.Client(api_key=settings.gemini_api_key.get_secret_value())

    @property
    def provider_id(self) -> str:
        return "gemini"

    @property
    def model_name(self) -> str:
        return self._settings.gemini_model

    async def _generate_json(self, prompt: str, schema_cls: type[BaseModel]) -> str:
        def _sync_call() -> str:
            response = self._client.models.generate_content(
                model=self._settings.gemini_model,
                contents=prompt,
                config=types.GenerateContentConfig(
                    system_instruction=SYSTEM_INSTRUCTION,
                    temperature=0.25,
                    response_mime_type="application/json",
                    response_schema=schema_cls,
                ),
            )
            return response.text or ""

        try:
            return await asyncio.wait_for(
                asyncio.to_thread(_sync_call),
                timeout=self._settings.ai_request_timeout_seconds,
            )
        except asyncio.TimeoutError as exc:
            logger.warning("Gemini request timed out after %.1fs", self._settings.ai_request_timeout_seconds)
            raise AIProviderError("Gemini API request timed out.") from exc
        except Exception as exc:  # noqa: BLE001 - wrap SDK/network errors safely
            logger.warning("Gemini API invocation failed: %s", type(exc).__name__)
            raise AIProviderError(f"Gemini API error: {type(exc).__name__}") from exc

    async def generate_chat_response(
        self,
        *,
        sanitized_question: str,
        snapshot: AirQualitySnapshot,
        profile: HouseholdProfile,
        history: list[ChatHistoryTurn],
        sustainability_metrics: SustainabilityMetrics | None,
    ) -> AssistantStructuredOutput:
        prompt = build_chat_prompt(
            sanitized_question=sanitized_question,
            snapshot=snapshot,
            profile=profile,
            history=history,
            sustainability_metrics=sustainability_metrics,
        )
        raw_text = await self._generate_json(prompt, AssistantStructuredOutput)
        try:
            return AssistantStructuredOutput.model_validate_json(raw_text)
        except ValidationError as exc:
            logger.warning("Gemini structured output validation failed: %s", exc)
            raise AIProviderError("Gemini returned output failing schema validation.") from exc

    async def explain_sustainability_impact(
        self,
        *,
        city: str,
        profile: HouseholdProfile,
        metrics: SustainabilityMetrics,
    ) -> ExplainImpactResponse:
        prompt = build_impact_explanation_prompt(city=city, profile=profile, metrics=metrics)
        raw_text = await self._generate_json(prompt, _GeminiImpactPayload)
        try:
            parsed = _GeminiImpactPayload.model_validate_json(raw_text)
        except ValidationError as exc:
            logger.warning("Gemini impact explanation validation failed: %s", exc)
            raise AIProviderError("Gemini impact explanation failed schema validation.") from exc

        return ExplainImpactResponse(
            provider_used="gemini",
            model_name=self.model_name,
            explanation=parsed.explanation,
            key_highlights=parsed.key_highlights,
            limitations_note=parsed.limitations_note,
        )
