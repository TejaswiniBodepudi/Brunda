import hashlib
import logging

from django.conf import settings
from django.db import IntegrityError

from apps.accounts.models import User
from .models import Notification, NotificationDeliveryLog
from .providers import (
    WHATSAPP_TEMPLATES,
    is_email_configured,
    is_sms_configured,
    is_whatsapp_configured,
    mask_email,
    mask_phone,
)
from .tasks import dispatch_delivery_log_task, execute_delivery_log

logger = logging.getLogger(__name__)


def _build_idempotency_key(
    recipient_id: str,
    event_type: str,
    channel: str,
    dedupe_key: str | None = None,
    title_en: str = "",
    metadata: dict | None = None,
) -> str:
    if dedupe_key:
        raw = f"{dedupe_key}:{recipient_id}:{event_type}:{channel}"
    else:
        meta_ref = ""
        if metadata:
            meta_ref = str(metadata.get("order_id") or metadata.get("delivery_id") or metadata.get("refund_id") or "")
        raw = f"{recipient_id}:{event_type}:{channel}:{meta_ref}:{title_en}"
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()[:64]


def _enqueue_or_execute_delivery(delivery_log: NotificationDeliveryLog) -> None:
    if getattr(settings, "CELERY_TASK_ALWAYS_EAGER", True):
        execute_delivery_log(delivery_log)
    else:
        try:
            dispatch_delivery_log_task.delay(str(delivery_log.id))
        except Exception as exc:  # pragma: no cover - broker unavailable fallback
            logger.warning("Celery enqueue failed; falling back to inline dispatch: %s", exc)
            execute_delivery_log(delivery_log)


def dispatch_external_channels(
    notification: Notification,
    recipient: User,
    event_type: str,
    title_en: str,
    body_en: str,
    title_te: str = "",
    body_te: str = "",
    metadata: dict | None = None,
    dedupe_key: str | None = None,
) -> list[NotificationDeliveryLog]:
    """Create consent-checked, idempotent external delivery logs for WhatsApp, Email, and SMS."""
    logs: list[NotificationDeliveryLog] = []
    channels = [
        (
            Notification.Channel.WHATSAPP,
            recipient.whatsapp_opt_in,
            is_whatsapp_configured(),
            mask_phone(recipient.phone),
            "meta_whatsapp_cloud",
            WHATSAPP_TEMPLATES.get(event_type, {}).get("name", "tejstitch_order_update"),
        ),
        (
            Notification.Channel.EMAIL,
            bool(recipient.email and recipient.email_opt_in),
            is_email_configured(),
            mask_email(recipient.email),
            "django_smtp",
            f"email_{event_type}",
        ),
        (
            Notification.Channel.SMS,
            recipient.sms_opt_in,
            is_sms_configured(),
            mask_phone(recipient.phone),
            getattr(settings, "SMS_PROVIDER", "") or "unconfigured",
            f"sms_{event_type}",
        ),
    ]

    summary = {
        "title_en": title_en[:160],
        "title_te": (title_te or title_en)[:160],
        "body_en": body_en[:400],
        "body_te": (body_te or body_en)[:400],
    }

    for channel, has_consent, configured, masked_addr, provider_name, template_name in channels:
        idem_key = _build_idempotency_key(
            recipient_id=str(recipient.id),
            event_type=event_type,
            channel=channel,
            dedupe_key=dedupe_key,
            title_en=title_en,
            metadata=metadata,
        )
        if NotificationDeliveryLog.objects.filter(idempotency_key=idem_key).exists():
            continue

        if not has_consent:
            initial_status = NotificationDeliveryLog.DeliveryStatus.SKIPPED_NO_CONSENT
        elif not configured:
            initial_status = NotificationDeliveryLog.DeliveryStatus.SKIPPED_UNCONFIGURED
        else:
            initial_status = NotificationDeliveryLog.DeliveryStatus.QUEUED

        try:
            log_row = NotificationDeliveryLog.objects.create(
                notification=notification,
                recipient=recipient,
                channel=channel,
                provider=provider_name if configured else "unconfigured",
                event_type=event_type,
                template_name=template_name,
                idempotency_key=idem_key,
                recipient_masked=masked_addr,
                status=initial_status,
                payload_summary=summary,
            )
        except IntegrityError:
            continue

        if initial_status == NotificationDeliveryLog.DeliveryStatus.QUEUED:
            _enqueue_or_execute_delivery(log_row)
            log_row.refresh_from_db()
        logs.append(log_row)

    return logs


def notify_user(
    recipient: User | None,
    event_type: str,
    title_en: str,
    body_en: str,
    title_te: str = "",
    body_te: str = "",
    metadata: dict | None = None,
    dedupe_key: str | None = None,
) -> Notification | None:
    """Create an authoritative in-app notification and trigger consent-guarded external channels."""
    if not recipient:
        return None
    notification = Notification.objects.create(
        recipient=recipient,
        event_type=event_type,
        channel=Notification.Channel.IN_APP,
        title_en=title_en,
        title_te=title_te or title_en,
        body_en=body_en,
        body_te=body_te or body_en,
        delivery_status="delivered_in_app",
        metadata=metadata or {},
    )
    dispatch_external_channels(
        notification=notification,
        recipient=recipient,
        event_type=event_type,
        title_en=title_en,
        body_en=body_en,
        title_te=title_te,
        body_te=body_te,
        metadata=metadata,
        dedupe_key=dedupe_key,
    )
    return notification
