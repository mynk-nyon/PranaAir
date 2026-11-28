"""Deterministic sustainability and carbon impact calculation endpoint."""

from fastapi import APIRouter

from app.schemas.sustainability import SustainabilityInput, SustainabilityMetrics
from app.services.sustainability_service import calculate_sustainability_metrics

router = APIRouter(prefix="/api/sustainability", tags=["Sustainability"])


@router.post("/calculate", response_model=SustainabilityMetrics)
async def calculate_impact(payload: SustainabilityInput) -> SustainabilityMetrics:
    """Calculate deterministic CO2, fuel, and trip savings with transparent assumptions."""
    return calculate_sustainability_metrics(payload)
