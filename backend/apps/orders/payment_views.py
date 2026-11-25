import hashlib
import hmac
import json
from decimal import Decimal
import razorpay
from django.conf import settings
from django.db import transaction
from django.utils import timezone
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import AuditLog, UserRole
from apps.accounts.permissions import IsAdminRole
from apps.engagement.models import Notification
from apps.engagement.services import notify_user
from .models import (
    Commission,
    Order,
    OrderStatus,
    OrderStatusHistory,
    Payment,
    Refund,
    WebhookEventLog,
)
from .serializers import OrderSerializer, PaymentSerializer, RefundSerializer
from .services import restore_order_inventory


def is_razorpay_configured() -> bool:
    return bool(
        settings.RAZORPAY_KEY_ID
        and settings.RAZORPAY_KEY_SECRET
        and not settings.RAZORPAY_KEY_ID.endswith("placeholder")
        and not settings.RAZORPAY_KEY_SECRET.endswith("placeholder")
    )


def get_razorpay_client() -> razorpay.Client:
    return razorpay.Client(auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET))


def _mark_payment_paid(payment: Payment, razorpay_payment_id: str, razorpay_signature: str, actor=None, source="verify"):
    order = payment.order
    payment.provider_payment_id = razorpay_payment_id
    payment.provider_signature = razorpay_signature
    payment.status = Payment.PaymentStatus.PAID
    payment.verified_at = timezone.now()
    payment.save(update_fields=["provider_payment_id", "provider_signature", "status", "verified_at", "updated_at"])

    if order.status in {OrderStatus.PENDING_PAYMENT, OrderStatus.PAYMENT_FAILED, OrderStatus.PLACED}:
        prev = order.status
        order.status = OrderStatus.PAYMENT_CONFIRMED
        order.save(update_fields=["status", "updated_at"])
        OrderStatusHistory.objects.create(
            order=order,
            from_status=prev,
            to_status=OrderStatus.PAYMENT_CONFIRMED,
            changed_by=actor,
            note=f"Payment verified via {source} ({razorpay_payment_id})",
        )

    AuditLog.objects.create(
        actor=actor,
        action="payment_verified",
        resource_type="payment",
        resource_id=str(payment.id),
        metadata={"order_id": str(order.id), "razorpay_payment_id": razorpay_payment_id, "source": source},
    )
    notify_user(
        recipient=order.customer,
        event_type=Notification.EventType.PAYMENT_SUCCESS,
        title_en=f"Payment successful for {order.order_number}",
        title_te=f"{order.order_number} చెల్లింపు విజయవంతమైంది",
        body_en=f"Payment of ₹{payment.amount_inr} verified. Your order is confirmed.",
        body_te=f"₹{payment.amount_inr} చెల్లింపు నిర్ధారించబడింది.",
        metadata={"order_id": str(order.id)},
    )
    if order.boutique:
        notify_user(
            recipient=order.boutique.user,
            event_type=Notification.EventType.NEW_ORDER,
            title_en=f"Paid boutique order {order.order_number}",
            title_te=f"చెల్లింపు పూర్తయిన బొటిక్ ఆర్డర్ {order.order_number}",
            body_en=f"Order {order.order_number} (₹{order.total_inr}) is payment-confirmed and ready to process.",
            body_te=f"ఆర్డర్ {order.order_number} (₹{order.total_inr}) చెల్లింపు పూర్తయింది.",
            metadata={"order_id": str(order.id)},
        )


class InitiateRazorpayPaymentView(APIView):
    """Creates a server-side Razorpay order when configured, or returns honest unconfigured placeholder status."""

    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        order_id = request.data.get("order_id")
        order = Order.objects.select_for_update().filter(id=order_id, customer=request.user).first()
        if not order:
            return Response({"detail": "Order not found."}, status=status.HTTP_404_NOT_FOUND)
        if order.status in {OrderStatus.CANCELLED, OrderStatus.REFUNDED, OrderStatus.REFUND_INITIATED}:
            return Response({"detail": f"Cannot pay for order in '{order.status}' status."}, status=status.HTTP_400_BAD_REQUEST)
        if order.payments.filter(status=Payment.PaymentStatus.PAID).exists():
            return Response({"detail": "This order is already paid."}, status=status.HTTP_400_BAD_REQUEST)

        # Allow safe payment retry if previous attempt failed
        if order.status == OrderStatus.PAYMENT_FAILED:
            order.status = OrderStatus.PENDING_PAYMENT
            order.save(update_fields=["status", "updated_at"])
            OrderStatusHistory.objects.create(
                order=order,
                from_status=OrderStatus.PAYMENT_FAILED,
                to_status=OrderStatus.PENDING_PAYMENT,
                changed_by=request.user,
                note="Customer initiated payment retry",
            )

        configured = is_razorpay_configured()
        if configured:
            client = get_razorpay_client()
            amount_paise = int((order.total_inr * Decimal("100")).quantize(Decimal("1")))
            rzp_order = client.order.create(
                {
                    "amount": amount_paise,
                    "currency": "INR",
                    "receipt": order.order_number,
                    "notes": {"order_id": str(order.id), "order_number": order.order_number},
                }
            )
            payment = Payment.objects.create(
                order=order,
                customer=request.user,
                provider=Payment.PaymentProvider.RAZORPAY,
                provider_order_id=rzp_order["id"],
                amount_inr=order.total_inr,
                status=Payment.PaymentStatus.INITIATED,
                raw_metadata={"razorpay_order_id": rzp_order["id"], "mode": "test_or_configured"},
            )
            return Response(
                {
                    "integration_mode": "razorpay",
                    "payment": PaymentSerializer(payment).data,
                    "checkout": {
                        "key_id": settings.RAZORPAY_KEY_ID,
                        "razorpay_order_id": rzp_order["id"],
                        "amount_paise": amount_paise,
                        "currency": "INR",
                        "order_number": order.order_number,
                        "prefill": {
                            "name": request.user.full_name,
                            "contact": request.user.phone,
                            "email": request.user.email or "",
                        },
                    },
                },
                status=status.HTTP_201_CREATED,
            )

        payment = Payment.objects.create(
            order=order,
            customer=request.user,
            provider=Payment.PaymentProvider.DEV_PLACEHOLDER,
            provider_order_id="",
            amount_inr=order.total_inr,
            status=Payment.PaymentStatus.INITIATED,
            raw_metadata={"mode": "unconfigured_non_payment_mode"},
        )
        return Response(
            {
                "integration_mode": "unconfigured",
                "payment": PaymentSerializer(payment).data,
                "checkout": None,
                "note": "Razorpay test credentials (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET) are not configured on Django. Order remains in pending_payment non-payment mode.",
            },
            status=status.HTTP_201_CREATED,
        )


class VerifyRazorpayPaymentView(APIView):
    """Verifies Razorpay signature strictly on the backend before marking any order as paid."""

    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        if not is_razorpay_configured():
            return Response(
                {"detail": "Razorpay credentials are not configured; payment cannot be verified."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        order_id = request.data.get("order_id")
        rzp_order_id = (request.data.get("razorpay_order_id") or "").strip()
        rzp_payment_id = (request.data.get("razorpay_payment_id") or "").strip()
        rzp_signature = (request.data.get("razorpay_signature") or "").strip()

        if not (order_id and rzp_order_id and rzp_payment_id and rzp_signature):
            return Response({"detail": "Missing Razorpay verification fields."}, status=status.HTTP_400_BAD_REQUEST)

        payment = (
            Payment.objects.select_for_update()
            .select_related("order")
            .filter(order_id=order_id, customer=request.user, provider_order_id=rzp_order_id)
            .first()
        )
        if not payment:
            return Response({"detail": "Matching payment order not found."}, status=status.HTTP_404_NOT_FOUND)
        if payment.status == Payment.PaymentStatus.PAID:
            return Response({"order": OrderSerializer(payment.order, context={"request": request}).data, "payment": PaymentSerializer(payment).data})

        client = get_razorpay_client()
        try:
            client.utility.verify_payment_signature(
                {
                    "razorpay_order_id": rzp_order_id,
                    "razorpay_payment_id": rzp_payment_id,
                    "razorpay_signature": rzp_signature,
                }
            )
        except Exception:
            payment.status = Payment.PaymentStatus.FAILED
            payment.raw_metadata = {**payment.raw_metadata, "verification_error": "invalid_signature"}
            payment.save(update_fields=["status", "raw_metadata", "updated_at"])

            order = payment.order
            if order.can_transition_to(OrderStatus.PAYMENT_FAILED):
                prev = order.status
                order.status = OrderStatus.PAYMENT_FAILED
                order.save(update_fields=["status", "updated_at"])
                OrderStatusHistory.objects.create(
                    order=order, from_status=prev, to_status=OrderStatus.PAYMENT_FAILED, changed_by=request.user, note="Signature verification failed"
                )
            AuditLog.objects.create(
                actor=request.user,
                action="payment_signature_failed",
                resource_type="payment",
                resource_id=str(payment.id),
            )
            notify_user(
                recipient=order.customer,
                event_type=Notification.EventType.PAYMENT_SUCCESS,
                title_en=f"Payment verification failed for {order.order_number}",
                title_te=f"{order.order_number} చెల్లింపు విఫలమైంది",
                body_en="Payment signature could not be verified. You may retry payment safely.",
                body_te="చెల్లింపు ధృవీకరణ విఫలమైంది. దయచేసి మళ్లీ ప్రయత్నించండి.",
                metadata={"order_id": str(order.id)},
            )
            return Response({"detail": "Invalid Razorpay payment signature."}, status=status.HTTP_400_BAD_REQUEST)

        _mark_payment_paid(payment, rzp_payment_id, rzp_signature, actor=request.user, source="checkout_callback")
        return Response(
            {
                "order": OrderSerializer(payment.order, context={"request": request}).data,
                "payment": PaymentSerializer(payment).data,
            },
            status=status.HTTP_200_OK,
        )


class MarkPaymentFailedView(APIView):
    """Records a failed or abandoned checkout attempt safely without altering paid orders."""

    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        order_id = request.data.get("order_id")
        reason = (request.data.get("reason") or "Payment failed or cancelled by user").strip()
        order = Order.objects.select_for_update().filter(id=order_id, customer=request.user).first()
        if not order:
            return Response({"detail": "Order not found."}, status=status.HTTP_404_NOT_FOUND)
        if order.payments.filter(status=Payment.PaymentStatus.PAID).exists():
            return Response({"detail": "Order is already paid."}, status=status.HTTP_400_BAD_REQUEST)

        latest = order.payments.order_by("-created_at").first()
        if latest and latest.status == Payment.PaymentStatus.INITIATED:
            latest.status = Payment.PaymentStatus.FAILED
            latest.raw_metadata = {**latest.raw_metadata, "failure_reason": reason}
            latest.save(update_fields=["status", "raw_metadata", "updated_at"])

        if order.can_transition_to(OrderStatus.PAYMENT_FAILED):
            prev = order.status
            order.status = OrderStatus.PAYMENT_FAILED
            order.save(update_fields=["status", "updated_at"])
            OrderStatusHistory.objects.create(
                order=order, from_status=prev, to_status=OrderStatus.PAYMENT_FAILED, changed_by=request.user, note=reason
            )
        notify_user(
            recipient=order.customer,
            event_type=Notification.EventType.PAYMENT_SUCCESS,
            title_en=f"Payment incomplete for {order.order_number}",
            title_te=f"{order.order_number} చెల్లింపు పూర్తికాలేదు",
            body_en=reason,
            body_te=reason,
            metadata={"order_id": str(order.id)},
        )
        return Response(OrderSerializer(order, context={"request": request}).data)


class RazorpayWebhookView(APIView):
    """Idempotent Razorpay webhook receiver verified via X-Razorpay-Signature."""

    permission_classes = [permissions.AllowAny]

    @transaction.atomic
    def post(self, request):
        webhook_secret = settings.RAZORPAY_WEBHOOK_SECRET
        if not webhook_secret or webhook_secret.endswith("placeholder"):
            return Response({"detail": "Webhook secret not configured."}, status=status.HTTP_503_SERVICE_UNAVAILABLE)

        signature = request.headers.get("X-Razorpay-Signature", "")
        raw_body = request.body
        expected = hmac.new(webhook_secret.encode("utf-8"), raw_body, hashlib.sha256).hexdigest()
        if not signature or not hmac.compare_digest(expected, signature):
            return Response({"detail": "Invalid webhook signature."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            payload = json.loads(raw_body.decode("utf-8"))
        except Exception:
            return Response({"detail": "Invalid JSON payload."}, status=status.HTTP_400_BAD_REQUEST)

        event_type = payload.get("event", "")
        event_id = request.headers.get("X-Razorpay-Event-Id") or f"{event_type}:{hashlib.sha256(raw_body).hexdigest()}"

        _, created = WebhookEventLog.objects.get_or_create(
            event_id=event_id,
            defaults={"provider": "razorpay", "event_type": event_type, "payload": payload},
        )
        if not created:
            return Response({"status": "duplicate_ignored", "event_id": event_id}, status=status.HTTP_200_OK)

        entity = payload.get("payload", {}).get("payment", {}).get("entity", {})
        rzp_order_id = entity.get("order_id", "")
        rzp_payment_id = entity.get("id", "")

        payment = Payment.objects.select_for_update().select_related("order").filter(provider_order_id=rzp_order_id).first()
        if payment:
            if event_type == "payment.captured" and payment.status != Payment.PaymentStatus.PAID:
                _mark_payment_paid(payment, rzp_payment_id, signature, actor=None, source="webhook")
            elif event_type == "payment.failed" and payment.status == Payment.PaymentStatus.INITIATED:
                payment.status = Payment.PaymentStatus.FAILED
                payment.save(update_fields=["status", "updated_at"])
                order = payment.order
                if order.can_transition_to(OrderStatus.PAYMENT_FAILED):
                    prev = order.status
                    order.status = OrderStatus.PAYMENT_FAILED
                    order.save(update_fields=["status", "updated_at"])
                    OrderStatusHistory.objects.create(
                        order=order, from_status=prev, to_status=OrderStatus.PAYMENT_FAILED, note="Webhook: payment.failed"
                    )

        return Response({"status": "processed", "event_id": event_id}, status=status.HTTP_200_OK)


class PaymentHistoryListView(generics.ListAPIView):
    serializer_class = PaymentSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        base = Payment.objects.select_related("order").order_by("-created_at")
        if user.role == UserRole.ADMIN:
            return base
        return base.filter(customer=user)


class AdminRefundProcessView(APIView):
    """Admin-only refund approval/processing with inventory restoration and commission adjustment."""

    permission_classes = [permissions.IsAuthenticated, IsAdminRole]

    @transaction.atomic
    def post(self, request, refund_id):
        refund = Refund.objects.select_for_update().select_related("payment", "order").filter(id=refund_id).first()
        if not refund:
            return Response({"detail": "Refund request not found."}, status=status.HTTP_404_NOT_FOUND)
        if refund.status in {Refund.RefundStatus.PROCESSED, Refund.RefundStatus.REJECTED}:
            return Response({"detail": f"Refund already finalized as '{refund.status}'."}, status=status.HTTP_400_BAD_REQUEST)

        decision = request.data.get("decision")
        if decision not in {"approve", "reject"}:
            return Response({"detail": "decision must be 'approve' or 'reject'."}, status=status.HTTP_400_BAD_REQUEST)

        order = refund.order
        payment = refund.payment

        if decision == "reject":
            refund.status = Refund.RefundStatus.REJECTED
            refund.processed_by = request.user
            refund.processed_at = timezone.now()
            refund.save(update_fields=["status", "processed_by", "processed_at", "updated_at"])
            notify_user(
                recipient=order.customer,
                event_type=Notification.EventType.REFUND_UPDATE,
                title_en=f"Refund update for {order.order_number}",
                title_te=f"{order.order_number} రీఫండ్ అప్‌డేట్",
                body_en="Your refund request was declined after review.",
                body_te="మీ రీఫండ్ అభ్యర్థన సమీక్ష తర్వాత తిరస్కరించబడింది.",
            )
            return Response(RefundSerializer(refund).data)

        # Approve & process
        provider_refund_id = ""
        if payment.provider == Payment.PaymentProvider.RAZORPAY and payment.provider_payment_id and is_razorpay_configured():
            client = get_razorpay_client()
            paise = int((refund.amount_inr * Decimal("100")).quantize(Decimal("1")))
            rzp_ref = client.payment.refund(payment.provider_payment_id, {"amount": paise})
            provider_refund_id = rzp_ref.get("id", "")

        refund.status = Refund.RefundStatus.PROCESSED
        refund.provider_refund_id = provider_refund_id
        refund.processed_by = request.user
        refund.processed_at = timezone.now()
        refund.save()

        payment.status = Payment.PaymentStatus.REFUNDED
        payment.save(update_fields=["status", "updated_at"])

        prev = order.status
        order.status = OrderStatus.REFUNDED
        order.save(update_fields=["status", "updated_at"])
        restore_order_inventory(order)

        Commission.objects.filter(order=order).update(
            gross_amount_inr=Decimal("0.00"),
            platform_fee_inr=Decimal("0.00"),
            partner_net_inr=Decimal("0.00"),
        )

        OrderStatusHistory.objects.create(
            order=order,
            from_status=prev,
            to_status=OrderStatus.REFUNDED,
            changed_by=request.user,
            note=f"Refund processed: ₹{refund.amount_inr}",
        )
        AuditLog.objects.create(
            actor=request.user,
            action="refund_processed",
            resource_type="refund",
            resource_id=str(refund.id),
            metadata={"order_id": str(order.id), "amount_inr": str(refund.amount_inr)},
        )
        notify_user(
            recipient=order.customer,
            event_type=Notification.EventType.REFUND_UPDATE,
            title_en=f"Refund processed for {order.order_number}",
            title_te=f"{order.order_number} రీఫండ్ పూర్తయింది",
            body_en=f"₹{refund.amount_inr} refund has been processed.",
            body_te=f"₹{refund.amount_inr} రీఫండ్ ప్రాసెస్ చేయబడింది.",
        )
        return Response(RefundSerializer(refund).data)
