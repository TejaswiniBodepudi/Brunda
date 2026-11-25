from django.db import models
from apps.accounts.models import User
from apps.core.models import UUIDTimeStampedModel
from apps.orders.models import Order


class Notification(UUIDTimeStampedModel):
    class Channel(models.TextChoices):
        IN_APP = "in_app", "In-App"
        EMAIL = "email", "Email"
        WHATSAPP = "whatsapp", "WhatsApp"
        SMS = "sms", "SMS"

    class EventType(models.TextChoices):
        REGISTRATION = "registration", "Registration"
        PARTNER_APPROVAL = "partner_approval", "Partner Approval"
        NEW_ORDER = "new_order", "New Order"
        QUOTATION_SENT = "quotation_sent", "Quotation Sent"
        QUOTATION_APPROVED = "quotation_approved", "Quotation Approved"
        ORDER_ACCEPTED = "order_accepted", "Order Accepted"
        ORDER_REJECTED = "order_rejected", "Order Rejected"
        ORDER_CANCELLED = "order_cancelled", "Order Cancelled"
        STITCHING_STARTED = "stitching_started", "Stitching Started"
        STITCHING_COMPLETED = "stitching_completed", "Stitching Completed"
        PICKUP_SCHEDULED = "pickup_scheduled", "Pickup Scheduled"
        OUT_FOR_DELIVERY = "out_for_delivery", "Out for Delivery"
        DELIVERED = "delivered", "Delivered"
        PAYMENT_SUCCESS = "payment_success", "Payment Success"
        REFUND_UPDATE = "refund_update", "Refund Update"
        PAYOUT_UPDATE = "payout_update", "Payout Update"

    recipient = models.ForeignKey(User, on_delete=models.CASCADE, related_name="notifications")
    event_type = models.CharField(max_length=40, choices=EventType.choices, db_index=True)
    channel = models.CharField(max_length=20, choices=Channel.choices, default=Channel.IN_APP)
    title_en = models.CharField(max_length=180)
    title_te = models.CharField(max_length=180, blank=True)
    body_en = models.TextField()
    body_te = models.TextField(blank=True)
    is_read = models.BooleanField(default=False, db_index=True)
    delivery_status = models.CharField(max_length=24, default="queued")
    metadata = models.JSONField(default=dict, blank=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["recipient", "is_read"])]


class SupportTicket(UUIDTimeStampedModel):
    class TicketStatus(models.TextChoices):
        OPEN = "open", "Open"
        IN_REVIEW = "in_review", "In Review"
        RESOLVED = "resolved", "Resolved"
        CLOSED = "closed", "Closed"

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="support_tickets")
    order = models.ForeignKey(Order, on_delete=models.SET_NULL, null=True, blank=True, related_name="support_tickets")
    subject = models.CharField(max_length=180)
    category = models.CharField(max_length=60, default="general")
    description = models.TextField()
    status = models.CharField(max_length=24, choices=TicketStatus.choices, default=TicketStatus.OPEN, db_index=True)
    assigned_admin = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True, related_name="assigned_tickets"
    )
    resolution_notes = models.TextField(blank=True)

    class Meta:
        ordering = ["-created_at"]


class NotificationDeliveryLog(UUIDTimeStampedModel):
    """Audit and retry log for external notification dispatches (WhatsApp, Email, SMS)."""

    class DeliveryStatus(models.TextChoices):
        QUEUED = "queued", "Queued"
        SENT = "sent", "Sent"
        DELIVERED = "delivered", "Delivered"
        READ = "read", "Read"
        FAILED = "failed", "Failed"
        SKIPPED_UNCONFIGURED = "skipped_unconfigured", "Skipped (Unconfigured)"
        SKIPPED_NO_CONSENT = "skipped_no_consent", "Skipped (No User Consent)"

    notification = models.ForeignKey(
        Notification, on_delete=models.SET_NULL, null=True, blank=True, related_name="delivery_logs"
    )
    recipient = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True, related_name="delivery_logs"
    )
    channel = models.CharField(max_length=20, choices=Notification.Channel.choices, db_index=True)
    provider = models.CharField(max_length=40, default="unconfigured")
    event_type = models.CharField(max_length=40, db_index=True)
    template_name = models.CharField(max_length=120, blank=True)
    idempotency_key = models.CharField(max_length=180, unique=True, db_index=True)
    recipient_masked = models.CharField(max_length=120, blank=True)
    status = models.CharField(
        max_length=30, choices=DeliveryStatus.choices, default=DeliveryStatus.QUEUED, db_index=True
    )
    attempt_count = models.PositiveIntegerField(default=0)
    provider_message_id = models.CharField(max_length=160, blank=True, db_index=True)
    error_message = models.TextField(blank=True)
    last_attempt_at = models.DateTimeField(null=True, blank=True)
    delivered_at = models.DateTimeField(null=True, blank=True)
    payload_summary = models.JSONField(default=dict, blank=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["channel", "status"]),
            models.Index(fields=["provider_message_id"]),
        ]
