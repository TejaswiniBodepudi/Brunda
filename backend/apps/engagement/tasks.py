from celery import shared_task
from django.utils import timezone

from .models import Notification, NotificationDeliveryLog
from .providers import (
    WHATSAPP_TEMPLATES,
    send_email_notification,
    send_sms_notification,
    send_whatsapp_template,
)


def execute_delivery_log(delivery_log: NotificationDeliveryLog) -> NotificationDeliveryLog:
    """Execute one attempt for a NotificationDeliveryLog without bypassing consent checks."""
    recipient = delivery_log.recipient
    if not recipient:
        delivery_log.status = NotificationDeliveryLog.DeliveryStatus.FAILED
        delivery_log.error_message = "Recipient record no longer exists."
        delivery_log.save(update_fields=["status", "error_message", "updated_at"])
        return delivery_log

    # Re-verify user opt-in consent before any external attempt
    if delivery_log.channel == Notification.Channel.WHATSAPP and not recipient.whatsapp_opt_in:
        delivery_log.status = NotificationDeliveryLog.DeliveryStatus.SKIPPED_NO_CONSENT
        delivery_log.save(update_fields=["status", "updated_at"])
        return delivery_log
    if delivery_log.channel == Notification.Channel.EMAIL and not recipient.email_opt_in:
        delivery_log.status = NotificationDeliveryLog.DeliveryStatus.SKIPPED_NO_CONSENT
        delivery_log.save(update_fields=["status", "updated_at"])
        return delivery_log
    if delivery_log.channel == Notification.Channel.SMS and not recipient.sms_opt_in:
        delivery_log.status = NotificationDeliveryLog.DeliveryStatus.SKIPPED_NO_CONSENT
        delivery_log.save(update_fields=["status", "updated_at"])
        return delivery_log

    summary = delivery_log.payload_summary or {}
    lang = recipient.preferred_language or "te"
    title = summary.get("title_te") if lang == "te" and summary.get("title_te") else summary.get("title_en", "")
    body = summary.get("body_te") if lang == "te" and summary.get("body_te") else summary.get("body_en", "")

    delivery_log.attempt_count += 1
    delivery_log.last_attempt_at = timezone.now()

    if delivery_log.channel == Notification.Channel.WHATSAPP:
        result = send_whatsapp_template(
            phone=recipient.phone,
            event_type=delivery_log.event_type,
            title=title,
            body=body,
            language=lang,
        )
        delivery_log.template_name = WHATSAPP_TEMPLATES.get(delivery_log.event_type, {}).get("name", "")
    elif delivery_log.channel == Notification.Channel.EMAIL:
        result = send_email_notification(email=recipient.email, subject=title, body=body)
    elif delivery_log.channel == Notification.Channel.SMS:
        result = send_sms_notification(phone=recipient.phone, message=f"{title}: {body}")
    else:
        return delivery_log

    delivery_log.provider = result.provider
    delivery_log.status = result.status
    delivery_log.provider_message_id = result.provider_message_id or delivery_log.provider_message_id
    delivery_log.error_message = result.error_message
    delivery_log.save()
    return delivery_log


@shared_task(bind=True, max_retries=3, default_retry_delay=30)
def dispatch_delivery_log_task(self, delivery_log_id: str) -> str:
    """Celery task to dispatch external notification with exponential retry on transient failures."""
    delivery_log = NotificationDeliveryLog.objects.select_related("recipient").filter(id=delivery_log_id).first()
    if not delivery_log:
        return "not_found"
    if delivery_log.status in {
        NotificationDeliveryLog.DeliveryStatus.SENT,
        NotificationDeliveryLog.DeliveryStatus.DELIVERED,
        NotificationDeliveryLog.DeliveryStatus.READ,
    }:
        return "already_dispatched"

    updated = execute_delivery_log(delivery_log)
    if (
        updated.status == NotificationDeliveryLog.DeliveryStatus.FAILED
        and self.request.retries < self.max_retries
        and "network" in (updated.error_message or "").lower()
    ):
        countdown = 30 * (2**self.request.retries)
        raise self.retry(countdown=countdown, exc=RuntimeError(updated.error_message))
    return updated.status
