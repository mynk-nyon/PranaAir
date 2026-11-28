"""Schemas for GenAI Environmental Assistant requests and structured responses."""

from typing import Literal

from pydantic import BaseModel, Field

from app.schemas.profile import HouseholdProfile
from app.schemas.sustainability import SustainabilityInput, SustainabilityMetrics


class ChatHistoryTurn(BaseModel):
    """Single previous conversation turn."""

    role: Literal["user", "assistant"]
    content: str = Field(..., min_length=1, max_length=2000)


class AssistantChatRequest(BaseModel):
    """Request to the grounded GenAI Environmental Assistant."""

    message: str = Field(..., min_length=1, max_length=1200)
    latitude: float = Field(..., ge=-90.0, le=90.0)
    longitude: float = Field(..., ge=-180.0, le=180.0)
    city: str = Field(..., min_length=1, max_length=100)
    state: str = Field(default="", max_length=100)
    profile: HouseholdProfile
    history: list[ChatHistoryTurn] = Field(default_factory=list, max_length=8)
    sustainability_input: SustainabilityInput | None = None


class AssistantActionCard(BaseModel):
    """Structured actionable takeaway returned alongside conversational answer."""

    pillar: str
    action: str
    rationale: str
    caveat: str


class AssistantStructuredOutput(BaseModel):
    """Validated structured JSON response enforced on both Gemini and fallback."""

    answer: str = Field(..., min_length=10)
    key_takeaways: list[str] = Field(default_factory=list, max_length=5)
    recommended_actions: list[AssistantActionCard] = Field(default_factory=list, max_length=4)
    cited_data_points: list[str] = Field(default_factory=list, max_length=6)
    uncertainty_note: str


class AssistantChatResponse(BaseModel):
    """Full API response including provider metadata and verified environmental summary."""

    provider_used: Literal["gemini", "deterministic_fallback"]
    model_name: str
    fallback_reason: str | None = None
    environmental_context_timestamp: str
    environmental_source: str
    structured_response: AssistantStructuredOutput


class ExplainImpactRequest(BaseModel):
    """Request for Gemini/fallback narrative explanation of deterministic sustainability metrics."""

    city: str = Field(..., min_length=1, max_length=100)
    profile: HouseholdProfile
    metrics: SustainabilityMetrics


class ExplainImpactResponse(BaseModel):
    """Narrative explanation preserving exact deterministic numbers."""

    provider_used: Literal["gemini", "deterministic_fallback"]
    model_name: str
    explanation: str
    key_highlights: list[str]
    limitations_note: str
