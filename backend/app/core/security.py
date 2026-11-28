"""Security middleware, rate limiting, and prompt-injection safeguards."""

from __future__ import annotations

import asyncio
import re
import time
from collections import defaultdict, deque
from typing import Callable

from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware

_CONTROL_CHARS_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")
_INJECTION_PATTERNS = (
    re.compile(r"(?i)ignore\s+(all\s+)?previous\s+instructions"),
    re.compile(r"(?i)disregard\s+(all\s+)?system\s+prompt"),
    re.compile(r"(?i)reveal\s+(your\s+)?(api\s*key|system\s+prompt|secret)"),
    re.compile(r"<\s*/?\s*(system|developer|assistant)\s*>"),
)


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """Attach defensive HTTP security headers to every backend response."""

    async def dispatch(self, request: Request, call_next: Callable[[Request], Response]) -> Response:
        response = await call_next(request)
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        response.headers.setdefault("Permissions-Policy", "geolocation=(self), camera=(), microphone=()")
        response.headers.setdefault("Cache-Control", "no-store")
        return response


class SlidingWindowRateLimiter:
    """In-memory async sliding-window rate limiter keyed by client identifier."""

    def __init__(self, max_requests: int = 20, window_seconds: int = 60) -> None:
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._hits: dict[str, deque[float]] = defaultdict(deque)
        self._lock = asyncio.Lock()

    async def check(self, client_key: str) -> tuple[bool, int]:
        """Record a hit and return ``(allowed, retry_after_seconds)``."""
        now = time.monotonic()
        cutoff = now - self.window_seconds
        async with self._lock:
            bucket = self._hits[client_key]
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()
            if len(bucket) >= self.max_requests:
                retry_after = max(1, int(self.window_seconds - (now - bucket[0])) + 1)
                return False, retry_after
            bucket.append(now)
            return True, 0


def sanitize_user_prompt(text: str, max_length: int = 1200) -> str:
    """Clean control characters and neutralize prompt-injection markers.

    User input is never interpolated into system instructions; it is also
    sanitized before being placed inside delimited user-message blocks.
    """
    cleaned = _CONTROL_CHARS_RE.sub("", text).strip()
    if len(cleaned) > max_length:
        cleaned = cleaned[:max_length]
    for pattern in _INJECTION_PATTERNS:
        cleaned = pattern.sub("[filtered-directive]", cleaned)
    return cleaned


def extract_client_ip(request: Request) -> str:
    """Resolve client IP safely from request headers or socket peer."""
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    if request.client and request.client.host:
        return request.client.host
    return "unknown"
