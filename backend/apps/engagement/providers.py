"""External notification provider abstractions for WhatsApp Cloud API, Email (SMTP), and SMS."""
from __future__ import annotations

import hashlib
import hmac
import logging
from dataclasses import dataclass
from typing import Any

import requests
from django.conf import settings
from django.core.mail import send_mail

logger = logging.getLogger(__name__)


def is_value_configured(value: str | None) -> bool:
    cleaned = (value or "").strip()
    if not cleaned:
        return False
    lower = cleaned.lower()
    return not (lower.endswith("placeholder") or lower.startswith("your_") or lower.startswith("change_me"))


def mask_phone(phone: str | None) -> str:
    raw = (phone or "").strip()
    if len(raw) <= 4:
        return "***"
    return f"{raw[:3]}{'*' * max(2, len(raw) - 7)}{raw[-4:]}"


def mask_email(email: str | None) -> str:
    raw = (email or "").strip()
    if "@" not in raw:
        return "***"
    local, domain = raw.split("@", 1)
    prefix = local[:2] if len(local) >= 2 else local[:1]
    return f"{prefix}***@{domain}"


def normalize_e164_india(phone: str | None) -> str:
    digits = "".join(ch for ch in (phone or "") if ch.isdigit())
    if len(digits) == 10:
        return f"91{digits}"
    if len(digits) == 12 and digits.startswith("91"):
        return digits
    return digits


WHATSAPP_TEMPLATES: dict[str, dict[str, Any]] = {
    "new_order": {"name": "tejstitch_new_order", "language": "en_US"},
    "quotation_sent": {"name": "tejstitch_quotation_sent", "language": "en_US"},
    "quotation_approved": {"name": "tejstitch_quotation_approved", "language": "en_US"},
    "order_accepted": {"name": "tejstitch_order_accepted", "language": "en_US"},
    "order_rejected": {"name": "tejstitch_order_rejected", "language": "en_US"},
    "order_cancelled": {"name": "tejstitch_order_cancelled", "language": "en_US"},
    "stitching_started": {"name": "tejstitch_order_progress", "language": "en_US"},
    "stitching_completed": {"name": "tejstitch_order_progress", "language": "en_US"},
    "pickup_scheduled": {"name": "tejstitch_ready_pickup", "language": "en_US"},
    "out_for_delivery": {"name": "tejstitch_delivery_update", "language": "en_US"},
    "delivered": {"name": "tejstitch_delivery_update", "language": "en_US"},
    "payment_success": {"name": "tejstitch_payment_confirmed", "language": "en_US"},
    "refund_update": {"name": "tejstitch_refund_update", "language": "en_US"},
    "partner_approval": {"name": "tejstitch_partner_update", "language": "en_US"},
    "registration": {"name": "tejstitch_welcome", "language": "en_US"},
    "payout_update": {"name": "tejstitch_payout_update", "language": "en_US"},
}


@dataclass
class ProviderDispatchResult:
    ok: bool
    status: str  # sent | failed | skipped_unconfigured
    provider: str
    provider_message_id: str = ""
    error_message: str = ""
    retryable: bool = False


def is_whatsapp_configured() -> bool:
    return is_value_configured(getattr(settings, "WHATSAPP_API_TOKEN", "")) and is_value_configured(
        getattr(settings, "WHATSAPP_PHONE_NUMBER_ID", "")
    )


def is_email_configured() -> bool:
    backend = getattr(settings, "EMAIL_BACKEND", "")
    if "console" in backend.lower() or "dummy" in backend.lower():
        return False
    # Allow explicit Django locmem test backend when EMAIL_HOST is configured or in explicit email tests
    if "locmem" in backend.lower():
        return is_value_configured(getattr(settings, "EMAIL_HOST", "")) or is_value_configured(
            getattr(settings, "EMAIL_HOST_USER", "")
        )
    return is_value_configured(getattr(settings, "EMAIL_HOST", "")) and is_value_configured(
        getattr(settings, "EMAIL_HOST_USER", "")
    )


def is_sms_configured() -> bool:
    provider = (getattr(settings, "SMS_PROVIDER", "") or "").strip().lower()
    if provider == "twilio":
        return (
            is_value_configured(getattr(settings, "SMS_TWILIO_ACCOUNT_SID", ""))
            and is_value_configured(getattr(settings, "SMS_TWILIO_AUTH_TOKEN", ""))
            and is_value_configured(getattr(settings, "SMS_TWILIO_FROM_NUMBER", ""))
        )
    if provider in {"msg91", "generic_http"}:
        return is_value_configured(getattr(settings, "SMS_API_URL", "")) and is_value_configured(
            getattr(settings, "SMS_API_KEY", "")
        )
    return False


def get_providers_status() -> dict[str, Any]:
    return {
        "whatsapp": {
            "configured": is_whatsapp_configured(),
            "webhook_verification_configured": is_value_configured(getattr(settings, "WHATSAPP_APP_SECRET", ""))
            and is_value_configured(getattr(settings, "WHATSAPP_VERIFY_TOKEN", "")),
            "provider": "meta_whatsapp_cloud",
        },
        "email": {
            "configured": is_email_configured(),
            "provider": "django_smtp",
        },
        "sms": {
            "configured": is_sms_configured(),
            "provider": getattr(settings, "SMS_PROVIDER", "") or "unconfigured",
        },
    }


def verify_whatsapp_webhook_signature(raw_body: bytes, signature_header: str | None) -> bool:
    """Verify Meta X-Hub-Signature-256 HMAC-SHA256 webhook signature."""
    secret = getattr(settings, "WHATSAPP_APP_SECRET", "")
    if not is_value_configured(secret) or not signature_header:
        return False
    if not signature_header.startswith("sha256="):
        return False
    expected = "sha256=" + hmac.new(secret.encode("utf-8"), raw_body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, signature_header.strip())


def send_whatsapp_template(
    phone: str,
    event_type: str,
    title: str,
    body: str,
    language: str = "en",
) -> ProviderDispatchResult:
    if not is_whatsapp_configured():
        return ProviderDispatchResult(
            ok=False,
            status="skipped_unconfigured",
            provider="meta_whatsapp_cloud",
            error_message="Meta WhatsApp Cloud API credentials are not configured.",
        )

    to_number = normalize_e164_india(phone)
    if not to_number:
        return ProviderDispatchResult(
            ok=False,
            status="failed",
            provider="meta_whatsapp_cloud",
            error_message="Invalid recipient phone number.",
            retryable=False,
        )

    template_meta = WHATSAPP_TEMPLATES.get(event_type, {"name": "tejstitch_order_update", "language": "en_US"})
    lang_code = "te" if language == "te" and template_meta.get("supports_te") else template_meta["language"]
    version = getattr(settings, "WHATSAPP_API_VERSION", "v21.0")
    phone_id = settings.WHATSAPP_PHONE_NUMBER_ID
    url = f"https://graph.facebook.com/{version}/{phone_id}/messages"
    payload = {
        "messaging_product": "whatsapp",
        "to": to_number,
        "type": "template",
        "template": {
            "name": template_meta["name"],
            "language": {"code": lang_code},
            "components": [
                {
                    "type": "body",
                    "parameters": [
                        {"type": "text", "text": title[:120]},
                        {"type": "text", "text": body[:500]},
                    ],
                }
            ],
        },
    }
    headers = {
        "Authorization": f"Bearer {settings.WHATSAPP_API_TOKEN}",
        "Content-Type": "application/json",
    }
    try:
        response = requests.post(url, json=payload, headers=headers, timeout=10)
        if response.status_code in {200, 201}:
            data = response.json()
            messages = data.get("messages") or []
            msg_id = messages[0].get("id", "") if messages else ""
            return ProviderDispatchResult(
                ok=True,
                status="sent",
                provider="meta_whatsapp_cloud",
                provider_message_id=msg_id,
            )
        retryable = response.status_code == 429 or response.status_code >= 500
        return ProviderDispatchResult(
            ok=False,
            status="failed",
            provider="meta_whatsapp_cloud",
            error_message=f"WhatsApp API error HTTP {response.status_code}",
            retryable=retryable,
        )
    except requests.RequestException as exc:
        logger.warning("WhatsApp dispatch network error for %s: %s", mask_phone(phone), exc)
        return ProviderDispatchResult(
            ok=False,
            status="failed",
            provider="meta_whatsapp_cloud",
            error_message="Network timeout contacting WhatsApp Cloud API.",
            retryable=True,
        )


def send_email_notification(email: str | None, subject: str, body: str) -> ProviderDispatchResult:
    if not is_email_configured():
        return ProviderDispatchResult(
            ok=False,
            status="skipped_unconfigured",
            provider="django_smtp",
            error_message="SMTP email configuration is incomplete.",
        )
    if not email:
        return ProviderDispatchResult(
            ok=False,
            status="failed",
            provider="django_smtp",
            error_message="Recipient email address missing.",
            retryable=False,
        )
    try:
        sent_count = send_mail(
            subject=f"[TEJSTITCH] {subject[:140]}",
            message=body,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[email],
            fail_silently=False,
        )
        if sent_count >= 1:
            return ProviderDispatchResult(ok=True, status="sent", provider="django_smtp")
        return ProviderDispatchResult(
            ok=False,
            status="failed",
            provider="django_smtp",
            error_message="SMTP backend returned 0 sent messages.",
            retryable=True,
        )
    except Exception as exc:
        logger.warning("Email dispatch error for %s: %s", mask_email(email), exc)
        return ProviderDispatchResult(
            ok=False,
            status="failed",
            provider="django_smtp",
            error_message=str(exc)[:240],
            retryable=True,
        )


def send_sms_notification(phone: str, message: str) -> ProviderDispatchResult:
    if not is_sms_configured():
        return ProviderDispatchResult(
            ok=False,
            status="skipped_unconfigured",
            provider=getattr(settings, "SMS_PROVIDER", "") or "unconfigured",
            error_message="SMS provider credentials are not configured.",
        )

    provider = settings.SMS_PROVIDER
    to_number = normalize_e164_india(phone)
    if not to_number:
        return ProviderDispatchResult(
            ok=False,
            status="failed",
            provider=provider,
            error_message="Invalid recipient phone number.",
            retryable=False,
        )

    try:
        if provider == "twilio":
            url = f"https://api.twilio.com/2010-04-01/Accounts/{settings.SMS_TWILIO_ACCOUNT_SID}/Messages.json"
            response = requests.post(
                url,
                data={
                    "From": settings.SMS_TWILIO_FROM_NUMBER,
                    "To": f"+{to_number}",
                    "Body": message[:320],
                },
                auth=(settings.SMS_TWILIO_ACCOUNT_SID, settings.SMS_TWILIO_AUTH_TOKEN),
                timeout=10,
            )
            if response.status_code in {200, 201}:
                sid = (response.json() or {}).get("sid", "")
                return ProviderDispatchResult(ok=True, status="sent", provider="twilio", provider_message_id=sid)
            return ProviderDispatchResult(
                ok=False,
                status="failed",
                provider="twilio",
                error_message=f"Twilio error HTTP {response.status_code}",
                retryable=response.status_code == 429 or response.status_code >= 500,
            )

        # msg91 / generic_http JSON webhook
        response = requests.post(
            settings.SMS_API_URL,
            json={
                "sender": settings.SMS_SENDER_ID,
                "to": f"+{to_number}",
                "message": message[:320],
            },
            headers={"Authorization": f"Bearer {settings.SMS_API_KEY}", "Content-Type": "application/json"},
            timeout=10,
        )
        if response.status_code in {200, 201, 202}:
            data = response.json() if response.content else {}
            msg_id = str(data.get("request_id") or data.get("id") or "")
            return ProviderDispatchResult(ok=True, status="sent", provider=provider, provider_message_id=msg_id)
        return ProviderDispatchResult(
            ok=False,
            status="failed",
            provider=provider,
            error_message=f"SMS provider error HTTP {response.status_code}",
            retryable=response.status_code == 429 or response.status_code >= 500,
        )
    except requests.RequestException as exc:
        logger.warning("SMS dispatch network error for %s: %s", mask_phone(phone), exc)
        return ProviderDispatchResult(
            ok=False,
            status="failed",
            provider=provider,
            error_message="Network error contacting SMS provider.",
            retryable=True,
        )
