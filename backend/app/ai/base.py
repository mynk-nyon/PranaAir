"""Abstract AIProvider interface for PranaAir GenAI services."""

from abc import ABC, abstractmethod

from app.schemas.ai import (
    AssistantStructuredOutput,
    ChatHistoryTurn,
    ExplainImpactResponse,
)
from app.schemas.air_quality import AirQualitySnapshot
from app.schemas.profile import HouseholdProfile
from app.schemas.sustainability import SustainabilityMetrics


class AIProviderError(Exception):
    """Raised when an external AI provider fails or produces invalid structured output."""


class AIProvider(ABC):
    """Interface implemented by GeminiProvider and DeterministicRecommendationProvider."""

    @property
    @abstractmethod
    def provider_id(self) -> str:
        """Identifier such as 'gemini' or 'deterministic_fallback'."""

    @property
    @abstractmethod
    def model_name(self) -> str:
        """Model or engine label safe for UI attribution."""

    @abstractmethod
    async def generate_chat_response(
        self,
        *,
        sanitized_question: str,
        snapshot: AirQualitySnapshot,
        profile: HouseholdProfile,
        history: list[ChatHistoryTurn],
        sustainability_metrics: SustainabilityMetrics | None,
    ) -> AssistantStructuredOutput:
        """Return a structured, grounded response to the user's environmental question."""

    @abstractmethod
    async def explain_sustainability_impact(
        self,
        *,
        city: str,
        profile: HouseholdProfile,
        metrics: SustainabilityMetrics,
    ) -> ExplainImpactResponse:
        """Explain pre-computed deterministic sustainability metrics without altering numbers."""
