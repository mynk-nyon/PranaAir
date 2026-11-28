"""Structured logging utilities with secret redaction."""

import logging
import re

_SECRET_PATTERN = re.compile(r"(AIza[0-9A-Za-z\-_]{20,}|Bearer\s+[A-Za-z0-9\-_.]+)")


def redact_secrets(message: str) -> str:
    """Mask potential API tokens or bearer credentials in log text."""
    return _SECRET_PATTERN.sub("[REDACTED]", message)


class SecretRedactingFilter(logging.Filter):
    """Logging filter that prevents credential patterns from reaching logs."""

    def filter(self, record: logging.LogRecord) -> bool:
        if isinstance(record.msg, str):
            record.msg = redact_secrets(record.msg)
        return True


def configure_logging(level: str = "INFO") -> None:
    """Configure root logger for the PranaAir backend."""
    numeric_level = getattr(logging, level.upper(), logging.INFO)
    logging.basicConfig(
        level=numeric_level,
        format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
    )
    root_logger = logging.getLogger()
    redacting_filter = SecretRedactingFilter()
    for handler in root_logger.handlers:
        handler.addFilter(redacting_filter)
