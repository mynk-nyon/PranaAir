"""Rate-limited GenAI environmental assistant endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Request

from app.ai.assistant_service import AssistantService
from app.api.dependencies import get_ai_rate_limiter, get_assistant_service
from app.core.security import SlidingWindowRateLimiter, extract_client_ip
from app.schemas.ai import (
    AssistantChatRequest,
    AssistantChatResponse,
    ExplainImpactRequest,
    ExplainImpactResponse,
)

router = APIRouter(prefix="/api/ai", tags=["GenAI Assistant"])


async def _enforce_rate_limit(
    request: Request,
    limiter: SlidingWindowRateLimiter = Depends(get_ai_rate_limiter),
) -> None:
    client_ip = extract_client_ip(request)
    allowed, retry_after = await limiter.check(client_ip)
    if not allowed:
        raise HTTPException(
            status_code=429,
            detail=f"AI endpoint rate limit exceeded. Please retry in {retry_after} seconds.",
            headers={"Retry-After": str(retry_after)},
        )


@router.post("/chat", response_model=AssistantChatResponse)
async def chat_with_assistant(
    payload: AssistantChatRequest,
    _: None = Depends(_enforce_rate_limit),
    assistant: AssistantService = Depends(get_assistant_service),
) -> AssistantChatResponse:
    """Conversational environmental assistant grounded in live Open-Meteo readings."""
    return await assistant.chat(payload)


@router.post("/explain-impact", response_model=ExplainImpactResponse)
async def explain_sustainability_impact(
    payload: ExplainImpactRequest,
    _: None = Depends(_enforce_rate_limit),
    assistant: AssistantService = Depends(get_assistant_service),
) -> ExplainImpactResponse:
    """Explain pre-computed deterministic sustainability metrics without changing numbers."""
    return await assistant.explain_impact(payload)
