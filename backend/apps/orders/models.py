from django.db import models
from apps.accounts.models import (
    Address,
    BoutiqueProfile,
    DeliveryAgentProfile,
    TailorProfile,
    User,
)
from apps.catalog.models import Coupon, Product, ProductVariant, TailorService
from apps.core.models import UUIDTimeStampedModel
from apps.measurements.models import MeasurementProfile


class OrderStatus(models.TextChoices):
    PLACED = "placed", "Order Placed"
    PENDING_PAYMENT = "pending_payment", "Pending Payment"
    PAYMENT_FAILED = "payment_failed", "Payment Failed"
    PAYMENT_CONFIRMED = "payment_confirmed", "Payment Confirmed"
    ORDER_CONFIRMED = "order_confirmed", "Order Confirmed"
    PROCESSING = "processing", "Processing"
    REQUESTED = "requested", "Stitching Requested"
    QUOTATION_SENT = "quotation_sent", "Quotation Sent"
    CUSTOMER_APPROVED = "customer_approved", "Customer Approved"
    ACCEPTED = "accepted", "Tailor Accepted"
    MATERIAL_PENDING = "material_pending", "Material Pending"
    STITCHING_IN_PROGRESS = "stitching_in_progress", "Stitching In Progress"
    QUALITY_CHECK = "quality_check", "Quality Check"
    READY_FOR_PICKUP = "ready_for_pickup", "Ready for Pickup"
    PICKED_UP = "picked_up", "Picked Up"
    PAYMENT_VERIFIED = "payment_verified", "Payment Verified"
    TAILOR_ASSIGNED = "tailor_assigned", "Tailor Assigned"
    TAILOR_ACCEPTED = "tailor_accepted", "Tailor Accepted"
    MEASUREMENT_CONFIRMED = "measurement_confirmed", "Measurement Confirmed"
    STITCHING_STARTED = "stitching_started", "Stitching Started"
    STITCHING_COMPLETED = "stitching_completed", "Stitching Completed"
    QUALITY_INSPECTION = "quality_inspection", "Quality Inspection"
    PICKUP_SCHEDULED = "pickup_scheduled", "Pickup Scheduled"
    OUT_FOR_DELIVERY = "out_for_delivery", "Out for Delivery"
    DELIVERED = "delivered", "Delivered"
    COMPLETED = "completed", "Order Completed"
    REJECTED = "rejected", "Rejected"
    CANCELLED = "cancelled", "Cancelled"
    REFUND_INITIATED = "refund_initiated", "Refund Initiated"
    REFUNDED = "refunded", "Refunded"
    ALTERATION_REQUESTED = "alteration_requested", "Alteration Requested"
    FAILED_DELIVERY = "failed_delivery", "Failed Delivery"
    DISPUTED = "disputed", "Disputed"


ALLOWED_STATUS_TRANSITIONS: dict[str, set[str]] = {
    OrderStatus.PLACED: {
        OrderStatus.PENDING_PAYMENT,
        OrderStatus.PAYMENT_CONFIRMED,
        OrderStatus.PAYMENT_VERIFIED,
        OrderStatus.TAILOR_ASSIGNED,
        OrderStatus.ACCEPTED,
        OrderStatus.ORDER_CONFIRMED,
        OrderStatus.QUOTATION_SENT,
        OrderStatus.READY_FOR_PICKUP,
        OrderStatus.CANCELLED,
    },
    OrderStatus.PENDING_PAYMENT: {
        OrderStatus.PAYMENT_CONFIRMED,
        OrderStatus.PAYMENT_FAILED,
        OrderStatus.CANCELLED,
    },
    OrderStatus.PAYMENT_FAILED: {
        OrderStatus.PENDING_PAYMENT,
        OrderStatus.PAYMENT_CONFIRMED,
        OrderStatus.CANCELLED,
    },
    OrderStatus.PAYMENT_CONFIRMED: {
        OrderStatus.ORDER_CONFIRMED,
        OrderStatus.PROCESSING,
        OrderStatus.READY_FOR_PICKUP,
        OrderStatus.CANCELLED,
        OrderStatus.REFUND_INITIATED,
    },
    OrderStatus.ORDER_CONFIRMED: {
        OrderStatus.PROCESSING,
        OrderStatus.READY_FOR_PICKUP,
        OrderStatus.CANCELLED,
        OrderStatus.REFUND_INITIATED,
    },
    OrderStatus.PROCESSING: {
        OrderStatus.READY_FOR_PICKUP,
        OrderStatus.CANCELLED,
        OrderStatus.REFUND_INITIATED,
    },
    OrderStatus.REQUESTED: {
        OrderStatus.QUOTATION_SENT,
        OrderStatus.ACCEPTED,
        OrderStatus.REJECTED,
        OrderStatus.CANCELLED,
    },
    OrderStatus.QUOTATION_SENT: {
        OrderStatus.CUSTOMER_APPROVED,
        OrderStatus.REJECTED,
        OrderStatus.CANCELLED,
    },
    OrderStatus.CUSTOMER_APPROVED: {
        OrderStatus.ACCEPTED,
        OrderStatus.MATERIAL_PENDING,
        OrderStatus.STITCHING_IN_PROGRESS,
        OrderStatus.CANCELLED,
    },
    OrderStatus.ACCEPTED: {
        OrderStatus.MATERIAL_PENDING,
        OrderStatus.STITCHING_IN_PROGRESS,
        OrderStatus.MEASUREMENT_CONFIRMED,
        OrderStatus.PROCESSING,
        OrderStatus.READY_FOR_PICKUP,
        OrderStatus.CANCELLED,
    },
    OrderStatus.MATERIAL_PENDING: {
        OrderStatus.STITCHING_IN_PROGRESS,
        OrderStatus.CANCELLED,
    },
    OrderStatus.STITCHING_IN_PROGRESS: {
        OrderStatus.QUALITY_CHECK,
        OrderStatus.READY_FOR_PICKUP,
        OrderStatus.DISPUTED,
    },
    OrderStatus.QUALITY_CHECK: {
        OrderStatus.READY_FOR_PICKUP,
        OrderStatus.STITCHING_IN_PROGRESS,
    },
    OrderStatus.READY_FOR_PICKUP: {
        OrderStatus.PICKUP_SCHEDULED,
        OrderStatus.PICKED_UP,
        OrderStatus.OUT_FOR_DELIVERY,
        OrderStatus.REFUND_INITIATED,
    },
    OrderStatus.PICKED_UP: {
        OrderStatus.OUT_FOR_DELIVERY,
        OrderStatus.DELIVERED,
    },
    OrderStatus.PAYMENT_VERIFIED: {OrderStatus.TAILOR_ASSIGNED, OrderStatus.ACCEPTED, OrderStatus.ORDER_CONFIRMED, OrderStatus.CANCELLED},
    OrderStatus.TAILOR_ASSIGNED: {OrderStatus.TAILOR_ACCEPTED, OrderStatus.ACCEPTED, OrderStatus.REJECTED, OrderStatus.CANCELLED},
    OrderStatus.TAILOR_ACCEPTED: {
        OrderStatus.MEASUREMENT_CONFIRMED,
        OrderStatus.STITCHING_STARTED,
        OrderStatus.STITCHING_IN_PROGRESS,
        OrderStatus.CANCELLED,
    },
    OrderStatus.MEASUREMENT_CONFIRMED: {OrderStatus.STITCHING_STARTED, OrderStatus.STITCHING_IN_PROGRESS, OrderStatus.CANCELLED},
    OrderStatus.STITCHING_STARTED: {OrderStatus.STITCHING_COMPLETED, OrderStatus.QUALITY_CHECK, OrderStatus.DISPUTED},
    OrderStatus.STITCHING_COMPLETED: {OrderStatus.QUALITY_INSPECTION, OrderStatus.QUALITY_CHECK, OrderStatus.READY_FOR_PICKUP, OrderStatus.PICKUP_SCHEDULED},
    OrderStatus.QUALITY_INSPECTION: {OrderStatus.PICKUP_SCHEDULED, OrderStatus.READY_FOR_PICKUP, OrderStatus.STITCHING_STARTED},
    OrderStatus.PICKUP_SCHEDULED: {OrderStatus.PICKED_UP, OrderStatus.OUT_FOR_DELIVERY},
    OrderStatus.OUT_FOR_DELIVERY: {OrderStatus.DELIVERED, OrderStatus.FAILED_DELIVERY},
    OrderStatus.FAILED_DELIVERY: {OrderStatus.PICKUP_SCHEDULED, OrderStatus.OUT_FOR_DELIVERY, OrderStatus.DISPUTED, OrderStatus.REFUND_INITIATED},
    OrderStatus.DELIVERED: {OrderStatus.COMPLETED, OrderStatus.ALTERATION_REQUESTED, OrderStatus.REFUND_INITIATED, OrderStatus.DISPUTED},
    OrderStatus.ALTERATION_REQUESTED: {OrderStatus.STITCHING_STARTED, OrderStatus.STITCHING_IN_PROGRESS, OrderStatus.DISPUTED},
    OrderStatus.REJECTED: {OrderStatus.TAILOR_ASSIGNED, OrderStatus.CANCELLED, OrderStatus.REFUND_INITIATED},
    OrderStatus.COMPLETED: {OrderStatus.REFUND_INITIATED},
    OrderStatus.CANCELLED: {OrderStatus.REFUND_INITIATED},
    OrderStatus.REFUND_INITIATED: {OrderStatus.REFUNDED, OrderStatus.CANCELLED},
    OrderStatus.REFUNDED: set(),
    OrderStatus.DISPUTED: {OrderStatus.COMPLETED, OrderStatus.CANCELLED, OrderStatus.REFUND_INITIATED},
}


class Order(UUIDTimeStampedModel):
    class OrderType(models.TextChoices):
        CUSTOM_STITCHING = "custom_stitching", "Custom Stitching"
        BOUTIQUE = "boutique", "Boutique Purchase"
        MIXED = "mixed", "Custom + Boutique"

    order_number = models.CharField(max_length=32, unique=True, db_index=True)
    customer = models.ForeignKey(User, on_delete=models.PROTECT, related_name="orders")
    tailor = models.ForeignKey(
        TailorProfile, on_delete=models.SET_NULL, null=True, blank=True, related_name="orders"
    )
    boutique = models.ForeignKey(
        BoutiqueProfile, on_delete=models.SET_NULL, null=True, blank=True, related_name="orders"
    )
    measurement_profile = models.ForeignKey(
        MeasurementProfile, on_delete=models.SET_NULL, null=True, blank=True, related_name="orders"
    )
    pickup_address = models.ForeignKey(
        Address, on_delete=models.SET_NULL, null=True, blank=True, related_name="pickup_orders"
    )
    delivery_address = models.ForeignKey(
        Address, on_delete=models.PROTECT, null=True, blank=True, related_name="delivery_orders"
    )
    coupon = models.ForeignKey(Coupon, on_delete=models.SET_NULL, null=True, blank=True)

    order_type = models.CharField(max_length=24, choices=OrderType.choices, default=OrderType.CUSTOM_STITCHING)
    status = models.CharField(max_length=32, choices=OrderStatus.choices, default=OrderStatus.PLACED, db_index=True)
    city = models.CharField(max_length=80, default="Guntur", db_index=True)

    subtotal_inr = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    delivery_fee_inr = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    discount_inr = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    tax_inr = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    total_inr = models.DecimalField(max_digits=10, decimal_places=2, default=0)

    is_draft = models.BooleanField(default=False, db_index=True)
    idempotency_key = models.CharField(max_length=120, null=True, blank=True, unique=True, db_index=True)
    inventory_deducted = models.BooleanField(default=False)
    delivery_address_snapshot = models.JSONField(default=dict, blank=True)
    garment_type = models.CharField(max_length=100, blank=True)
    quoted_amount_inr = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    quotation_notes = models.TextField(blank=True)
    quotation_sent_at = models.DateTimeField(null=True, blank=True)
    quotation_approved_at = models.DateTimeField(null=True, blank=True)
    scheduled_pickup_slot = models.CharField(max_length=120, blank=True)
    estimated_due_date = models.DateField(null=True, blank=True)
    customer_instructions = models.TextField(blank=True)
    reference_image_urls = models.JSONField(default=list, blank=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["customer", "status"]),
            models.Index(fields=["tailor", "status"]),
            models.Index(fields=["city", "status"]),
        ]

    def can_transition_to(self, next_status: str) -> bool:
        return next_status in ALLOWED_STATUS_TRANSITIONS.get(self.status, set())

    def __str__(self) -> str:
        return f"{self.order_number} ({self.status})"


class OrderItem(UUIDTimeStampedModel):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    boutique = models.ForeignKey(BoutiqueProfile, on_delete=models.SET_NULL, null=True, blank=True, related_name="order_items")
    tailor_service = models.ForeignKey(TailorService, on_delete=models.SET_NULL, null=True, blank=True)
    product = models.ForeignKey(Product, on_delete=models.SET_NULL, null=True, blank=True)
    variant = models.ForeignKey(ProductVariant, on_delete=models.SET_NULL, null=True, blank=True)
    item_title = models.CharField(max_length=180)
    product_name_snapshot = models.CharField(max_length=180, blank=True)
    variant_snapshot = models.JSONField(default=dict, blank=True)
    quantity = models.PositiveIntegerField(default=1)
    unit_price_inr = models.DecimalField(max_digits=10, decimal_places=2)
    line_total_inr = models.DecimalField(max_digits=10, decimal_places=2)
    customization_spec = models.JSONField(default=dict, blank=True)

    def __str__(self) -> str:
        return f"{self.item_title} x{self.quantity}"


class OrderStatusHistory(UUIDTimeStampedModel):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="status_history")
    from_status = models.CharField(max_length=32, blank=True)
    to_status = models.CharField(max_length=32, choices=OrderStatus.choices)
    changed_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    note = models.TextField(blank=True)

    class Meta:
        ordering = ["created_at"]


class OrderAssignment(UUIDTimeStampedModel):
    class AssignmentStatus(models.TextChoices):
        PENDING = "pending", "Pending Response"
        ACCEPTED = "accepted", "Accepted"
        REJECTED = "rejected", "Rejected"
        REASSIGNED = "reassigned", "Reassigned"

    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="assignments")
    tailor = models.ForeignKey(TailorProfile, on_delete=models.CASCADE, related_name="assignments")
    assigned_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    status = models.CharField(max_length=20, choices=AssignmentStatus.choices, default=AssignmentStatus.PENDING)
    rejection_reason = models.TextField(blank=True)
    responded_at = models.DateTimeField(null=True, blank=True)


class Payment(UUIDTimeStampedModel):
    class PaymentStatus(models.TextChoices):
        INITIATED = "initiated", "Initiated"
        PENDING = "pending", "Pending Verification"
        PAID = "paid", "Paid & Verified"
        FAILED = "failed", "Failed"
        REFUNDED = "refunded", "Refunded"

    class PaymentProvider(models.TextChoices):
        RAZORPAY = "razorpay", "Razorpay"
        DEV_PLACEHOLDER = "dev_placeholder", "Development Test Placeholder"

    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="payments")
    customer = models.ForeignKey(User, on_delete=models.PROTECT, related_name="payments")
    provider = models.CharField(max_length=30, choices=PaymentProvider.choices, default=PaymentProvider.RAZORPAY)
    provider_order_id = models.CharField(max_length=120, blank=True, db_index=True)
    provider_payment_id = models.CharField(max_length=120, blank=True, db_index=True)
    provider_signature = models.CharField(max_length=255, blank=True)
    amount_inr = models.DecimalField(max_digits=10, decimal_places=2)
    currency = models.CharField(max_length=8, default="INR")
    status = models.CharField(max_length=24, choices=PaymentStatus.choices, default=PaymentStatus.INITIATED)
    verified_at = models.DateTimeField(null=True, blank=True)
    raw_metadata = models.JSONField(default=dict, blank=True)

    class Meta:
        indexes = [models.Index(fields=["order", "status"])]


class Refund(UUIDTimeStampedModel):
    class RefundStatus(models.TextChoices):
        REQUESTED = "requested", "Requested"
        APPROVED = "approved", "Approved"
        PROCESSED = "processed", "Processed"
        REJECTED = "rejected", "Rejected"

    payment = models.ForeignKey(Payment, on_delete=models.CASCADE, related_name="refunds")
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="refunds")
    amount_inr = models.DecimalField(max_digits=10, decimal_places=2)
    reason = models.TextField()
    status = models.CharField(max_length=20, choices=RefundStatus.choices, default=RefundStatus.REQUESTED)
    provider_refund_id = models.CharField(max_length=120, blank=True)
    processed_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    processed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        indexes = [models.Index(fields=["order", "status"])]


class Commission(UUIDTimeStampedModel):
    order = models.OneToOneField(Order, on_delete=models.CASCADE, related_name="commission")
    gross_amount_inr = models.DecimalField(max_digits=10, decimal_places=2)
    platform_rate_percent = models.DecimalField(max_digits=5, decimal_places=2, default=10)
    platform_fee_inr = models.DecimalField(max_digits=10, decimal_places=2)
    partner_net_inr = models.DecimalField(max_digits=10, decimal_places=2)


class Payout(UUIDTimeStampedModel):
    class PayoutStatus(models.TextChoices):
        PENDING = "pending", "Pending"
        PROCESSING = "processing", "Processing"
        PAID = "paid", "Paid"
        FAILED = "failed", "Failed"

    recipient_user = models.ForeignKey(User, on_delete=models.PROTECT, related_name="payouts")
    amount_inr = models.DecimalField(max_digits=10, decimal_places=2)
    status = models.CharField(max_length=20, choices=PayoutStatus.choices, default=PayoutStatus.PENDING)
    reference_number = models.CharField(max_length=120, blank=True)
    period_start = models.DateField(null=True, blank=True)
    period_end = models.DateField(null=True, blank=True)
    paid_at = models.DateTimeField(null=True, blank=True)


class Delivery(UUIDTimeStampedModel):
    class TaskType(models.TextChoices):
        PICKUP_TO_TAILOR = "pickup_to_tailor", "Customer to Tailor"
        DELIVER_TO_CUSTOMER = "deliver_to_customer", "Tailor/Boutique to Customer"
        ALTERATION = "alteration", "Alteration Pickup"

    class DeliveryStatus(models.TextChoices):
        ASSIGNED = "assigned", "Assigned"
        PICKUP_SCHEDULED = "pickup_scheduled", "Pickup Scheduled"
        ARRIVED_PICKUP = "arrived_pickup", "Arrived at Pickup"
        PICKED_UP = "picked_up", "Picked Up (OTP Verified)"
        OUT_FOR_DELIVERY = "out_for_delivery", "Out for Delivery"
        ARRIVED_DESTINATION = "arrived_destination", "Arrived at Destination"
        DELIVERED = "delivered", "Delivered (OTP Verified)"
        FAILED = "failed", "Failed"

    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="deliveries")
    agent = models.ForeignKey(
        DeliveryAgentProfile, on_delete=models.SET_NULL, null=True, blank=True, related_name="deliveries"
    )
    task_type = models.CharField(max_length=30, choices=TaskType.choices, default=TaskType.DELIVER_TO_CUSTOMER)
    status = models.CharField(max_length=30, choices=DeliveryStatus.choices, default=DeliveryStatus.ASSIGNED)
    pickup_address_snapshot = models.TextField(blank=True)
    delivery_address_snapshot = models.TextField(blank=True)
    pickup_otp_hash = models.CharField(max_length=128, blank=True)
    delivery_otp_hash = models.CharField(max_length=128, blank=True)
    proof_image_url = models.URLField(blank=True)
    notes = models.TextField(blank=True)
    scheduled_at = models.DateTimeField(null=True, blank=True)
    picked_up_at = models.DateTimeField(null=True, blank=True)
    delivered_at = models.DateTimeField(null=True, blank=True)
    delivery_fee_inr = models.DecimalField(max_digits=10, decimal_places=2, default=40)

    class Meta:
        indexes = [
            models.Index(fields=["agent", "status"]),
            models.Index(fields=["order", "status"]),
        ]

    ALLOWED_TRANSITIONS: dict[str, set[str]] = {
        DeliveryStatus.ASSIGNED: {DeliveryStatus.PICKUP_SCHEDULED, DeliveryStatus.ARRIVED_PICKUP, DeliveryStatus.PICKED_UP, DeliveryStatus.FAILED},
        DeliveryStatus.PICKUP_SCHEDULED: {DeliveryStatus.ARRIVED_PICKUP, DeliveryStatus.PICKED_UP, DeliveryStatus.FAILED},
        DeliveryStatus.ARRIVED_PICKUP: {DeliveryStatus.PICKED_UP, DeliveryStatus.FAILED},
        DeliveryStatus.PICKED_UP: {DeliveryStatus.OUT_FOR_DELIVERY, DeliveryStatus.ARRIVED_DESTINATION, DeliveryStatus.DELIVERED, DeliveryStatus.FAILED},
        DeliveryStatus.OUT_FOR_DELIVERY: {DeliveryStatus.ARRIVED_DESTINATION, DeliveryStatus.DELIVERED, DeliveryStatus.FAILED},
        DeliveryStatus.ARRIVED_DESTINATION: {DeliveryStatus.DELIVERED, DeliveryStatus.FAILED},
        DeliveryStatus.DELIVERED: set(),
        DeliveryStatus.FAILED: {DeliveryStatus.PICKUP_SCHEDULED, DeliveryStatus.OUT_FOR_DELIVERY},
    }

    def can_transition_to(self, next_status: str) -> bool:
        return next_status in self.ALLOWED_TRANSITIONS.get(self.status, set())


class WebhookEventLog(UUIDTimeStampedModel):
    """Idempotency ledger for payment provider webhooks."""

    provider = models.CharField(max_length=32, default="razorpay")
    event_id = models.CharField(max_length=150, unique=True, db_index=True)
    event_type = models.CharField(max_length=80)
    payload = models.JSONField(default=dict, blank=True)
    processed_at = models.DateTimeField(auto_now_add=True)

    def __str__(self) -> str:
        return f"{self.provider}:{self.event_id} ({self.event_type})"
