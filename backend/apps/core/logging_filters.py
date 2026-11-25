import logging
import re

REDACTED = "[REDACTED]"

_SENSITIVE_KEY_PATTERN = re.compile(
    r"(?i)(password|secret|token|authorization|api_key|apikey|signature|razorpay_key_secret|"
    r"whatsapp_api_token|aws_secret_access_key|chest_in|waist_in|hip_in|blouse_length_in|"
    r"shoulder_in|sleeve_length_in)"
)

_BEARER_PATTERN = re.compile(r"(?i)(Bearer\s+)[A-Za-z0-9\-._~+/=]+")


def redact_sensitive_text(text: str) -> str:
    """Mask bearer tokens or inline key=value secrets in log strings."""
    cleaned = _BEARER_PATTERN.sub(rf"\1{REDACTED}", text)
    cleaned = re.sub(
        r"(?i)(password|secret|token|api_key|signature|razorpay_key_secret)\s*[:=]\s*['\"]?[^'\"\s,;]+['\"]?",
        lambda m: f"{m.group(1)}={REDACTED}",
        cleaned,
    )
    return cleaned


class SensitiveDataFilter(logging.Filter):
    """Logging filter that redacts credentials, auth headers, and sensitive PII from logs."""

    def filter(self, record: logging.LogRecord) -> bool:
        if isinstance(record.msg, str):
            record.msg = redact_sensitive_text(record.msg)
        if record.args and isinstance(record.args, tuple):
            record.args = tuple(
                redact_sensitive_text(arg) if isinstance(arg, str) else arg for arg in record.args
            )
        elif record.args and isinstance(record.args, dict):
            record.args = {
                k: REDACTED if _SENSITIVE_KEY_PATTERN.search(str(k)) else v
                for k, v in record.args.items()
            }
        return True
