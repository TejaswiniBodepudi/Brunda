from decimal import Decimal, InvalidOperation
from django.conf import settings
from django.db import transaction
from django.utils import timezone
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import AuditLog, UserRole
from apps.engagement.models import Notification
from apps.engagement.services import notify_user
from .models import (
    Commission,
    Delivery,
    Order,
    OrderStatus,
    OrderStatusHistory,
    Payment,
)
from .serializers import DeliveryAssignmentSerializer, OrderSerializer, PaymentSerializer


ROLE_ALLOWED_ORDER_TARGETS: dict[str, set[str]] = {
    UserRole.CUSTOMER: {
        OrderStatus.CANCELLED,
        OrderStatus.COMPLETED,
        OrderStatus.ALTERATION_REQUESTED,
        OrderStatus.CUSTOMER_APPROVED,
        OrderStatus.DELIVERED,
    },
    UserRole.TAILOR: {
        OrderStatus.ACCEPTED,
        OrderStatus.TAILOR_ACCEPTED,
        OrderStatus.MATERIAL_PENDING,
        OrderStatus.MEASUREMENT_CONFIRMED,
        OrderStatus.STITCHING_IN_PROGRESS,
        OrderStatus.STITCHING_STARTED,
        OrderStatus.STITCHING_COMPLETED,
        OrderStatus.QUALITY_CHECK,
        OrderStatus.QUALITY_INSPECTION,
        OrderStatus.READY_FOR_PICKUP,
        OrderStatus.REJECTED,
    },
    UserRole.BOUTIQUE: {
        OrderStatus.ACCEPTED,
        OrderStatus.READY_FOR_PICKUP,
        OrderStatus.PICKUP_SCHEDULED,
        OrderStatus.REJECTED,
    },
    UserRole.DELIVERY_AGENT: {
        OrderStatus.PICKED_UP,
        OrderStatus.OUT_FOR_DELIVERY,
        OrderStatus.DELIVERED,
        OrderStatus.FAILED_DELIVERY,
    },
}


class OrderViewSet(viewsets.ModelViewSet):
    """Role-scoped order management with validated state machine transitions."""

    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        base = (
            Order.objects.prefetch_related("items", "status_history", "measurement_profile__values")
            .select_related(
                "customer",
                "tailor",
                "tailor__user",
                "boutique",
                "boutique__user",
                "measurement_profile",
                "pickup_address",
                "delivery_address",
                "commission",
            )
            .order_by("-created_at")
        )
        if user.role == UserRole.ADMIN:
            return base
        if user.role == UserRole.TAILOR and hasattr(user, "tailor_profile"):
            return base.filter(tailor=user.tailor_profile)
        if user.role == UserRole.BOUTIQUE and hasattr(user, "boutique_profile"):
            return base.filter(boutique=user.boutique_profile)
        return base.filter(customer=user)

    @action(detail=True, methods=["post"], url_path="quote")
    @transaction.atomic
    def send_quotation(self, request, pk=None):
        """Tailor sends a formal quotation for an assigned custom stitching request."""
        if request.user.role not in {UserRole.TAILOR, UserRole.ADMIN}:
            return Response({"detail": "Only tailors can submit quotations."}, status=status.HTTP_403_FORBIDDEN)

        order = self.get_object()
        if not order.can_transition_to(OrderStatus.QUOTATION_SENT):
            return Response(
                {"detail": f"Cannot send quotation while order is '{order.status}'."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        raw_amount = request.data.get("quoted_amount_inr")
        try:
            quoted_amount = Decimal(str(raw_amount))
        except (InvalidOperation, TypeError):
            return Response({"detail": "Valid positive quoted_amount_inr is required."}, status=status.HTTP_400_BAD_REQUEST)
        if quoted_amount <= 0:
            return Response({"detail": "Quoted amount must be greater than zero."}, status=status.HTTP_400_BAD_REQUEST)

        estimated_due_date = request.data.get("estimated_due_date") or order.estimated_due_date
        quotation_notes = request.data.get("quotation_notes", "")

        previous = order.status
        order.quoted_amount_inr = quoted_amount
        order.quotation_notes = quotation_notes
        order.quotation_sent_at = timezone.now()
        if estimated_due_date:
            order.estimated_due_date = estimated_due_date
        order.status = OrderStatus.QUOTATION_SENT
        order.save()

        OrderStatusHistory.objects.create(
            order=order,
            from_status=previous,
            to_status=OrderStatus.QUOTATION_SENT,
            changed_by=request.user,
            note=f"Quotation sent: ₹{quoted_amount}",
        )
        notify_user(
            recipient=order.customer,
            event_type=Notification.EventType.NEW_ORDER,
            title_en=f"Quotation received for {order.order_number}",
            title_te=f"{order.order_number} కోసం ధర అంచనా వచ్చింది",
            body_en=f"Tailor quoted ₹{quoted_amount}. Review and approve in your dashboard.",
            body_te=f"టైలర్ ₹{quoted_amount} కోట్ పంపారు. మీ డ్యాష్‌బోర్డ్‌లో ఆమోదించండి.",
            metadata={"order_id": str(order.id)},
        )
        return Response(OrderSerializer(order, context={"request": request}).data, status=status.HTTP_200_OK)

    @action(detail=True, methods=["post"], url_path="respond-quotation")
    @transaction.atomic
    def respond_quotation(self, request, pk=None):
        """Customer approves or rejects a tailor's quotation."""
        order = self.get_object()
        if order.customer != request.user and request.user.role != UserRole.ADMIN:
            return Response({"detail": "Only the order customer can respond to this quotation."}, status=status.HTTP_403_FORBIDDEN)
        if order.status != OrderStatus.QUOTATION_SENT:
            return Response({"detail": "Order is not awaiting quotation approval."}, status=status.HTTP_400_BAD_REQUEST)

        decision = request.data.get("decision")
        if decision not in {"approve", "reject"}:
            return Response({"detail": "decision must be 'approve' or 'reject'."}, status=status.HTTP_400_BAD_REQUEST)

        previous = order.status
        if decision == "approve":
            amount = order.quoted_amount_inr or order.subtotal_inr
            order.subtotal_inr = amount
            order.total_inr = amount + order.delivery_fee_inr + order.tax_inr - order.discount_inr
            order.quotation_approved_at = timezone.now()
            order.status = OrderStatus.CUSTOMER_APPROVED
            order.save()

            platform_fee = (order.subtotal_inr * Decimal("0.10")).quantize(Decimal("0.01"))
            Commission.objects.update_or_create(
                order=order,
                defaults={
                    "gross_amount_inr": order.subtotal_inr,
                    "platform_rate_percent": Decimal("10.00"),
                    "platform_fee_inr": platform_fee,
                    "partner_net_inr": order.subtotal_inr - platform_fee,
                },
            )
            order.refresh_from_db()
            note = f"Customer approved quotation of ₹{amount}"
        else:
            order.status = OrderStatus.CANCELLED
            order.save(update_fields=["status", "updated_at"])
            note = "Customer declined quotation"

        OrderStatusHistory.objects.create(
            order=order,
            from_status=previous,
            to_status=order.status,
            changed_by=request.user,
            note=note,
        )
        if order.tailor:
            notify_user(
                recipient=order.tailor.user,
                event_type=Notification.EventType.ORDER_ACCEPTED if decision == "approve" else Notification.EventType.ORDER_REJECTED,
                title_en=f"Quotation {decision}d: {order.order_number}",
                title_te=f"కొటేషన్ {'ఆమోదించబడింది' if decision == 'approve' else 'తిరస్కరించబడింది'}: {order.order_number}",
                body_en=note,
                body_te=note,
                metadata={"order_id": str(order.id)},
            )
        return Response(OrderSerializer(order, context={"request": request}).data, status=status.HTTP_200_OK)

    @action(detail=True, methods=["post"], url_path="add-reference")
    def add_reference(self, request, pk=None):
        order = self.get_object()
        if order.customer != request.user:
            return Response({"detail": "Only the owning customer can attach reference images."}, status=status.HTTP_403_FORBIDDEN)
        image_url = (request.data.get("image_url") or "").strip()
        if not image_url:
            return Response({"detail": "image_url is required."}, status=status.HTTP_400_BAD_REQUEST)
        refs = list(order.reference_image_urls or [])
        refs.append(image_url)
        order.reference_image_urls = refs[:10]
        order.save(update_fields=["reference_image_urls", "updated_at"])
        return Response(OrderSerializer(order, context={"request": request}).data, status=status.HTTP_200_OK)

    @action(detail=True, methods=["post"], url_path="transition")
    @transaction.atomic
    def transition(self, request, pk=None):
        order = self.get_object()
        next_status = request.data.get("to_status", "")
        note = request.data.get("note", "")

        if next_status not in OrderStatus.values:
            return Response({"detail": "Invalid order status."}, status=status.HTTP_400_BAD_REQUEST)
        if not order.can_transition_to(next_status):
            return Response(
                {"detail": f"Transition from '{order.status}' to '{next_status}' is not allowed."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = request.user
        if user.role != UserRole.ADMIN:
            allowed_for_role = ROLE_ALLOWED_ORDER_TARGETS.get(user.role, set())
            if next_status not in allowed_for_role:
                return Response(
                    {"detail": f"Role '{user.role}' cannot transition order to '{next_status}'."},
                    status=status.HTTP_403_FORBIDDEN,
                )

        previous = order.status
        order.status = next_status
        order.save(update_fields=["status", "updated_at"])
        OrderStatusHistory.objects.create(
            order=order, from_status=previous, to_status=next_status, changed_by=user, note=note
        )
        AuditLog.objects.create(
            actor=user,
            action="order_status_changed",
            resource_type="order",
            resource_id=str(order.id),
            metadata={"from": previous, "to": next_status},
        )

        if next_status in {OrderStatus.DELIVERED, OrderStatus.COMPLETED} and order.tailor and previous not in {
            OrderStatus.DELIVERED,
            OrderStatus.COMPLETED,
        }:
            order.tailor.completed_orders_count += 1
            order.tailor.save(update_fields=["completed_orders_count", "updated_at"])

        if user != order.customer:
            notify_user(
                recipient=order.customer,
                event_type=Notification.EventType.STITCHING_STARTED,
                title_en=f"Order {order.order_number} updated: {next_status.replace('_', ' ').title()}",
                title_te=f"ఆర్డర్ {order.order_number} స్థితి మారింది",
                body_en=note or f"Status moved from {previous} to {next_status}.",
                body_te=note or f"కొత్త స్థితి: {next_status}.",
                metadata={"order_id": str(order.id)},
            )
        return Response(OrderSerializer(order, context={"request": request}).data, status=status.HTTP_200_OK)


class DeliveryAssignmentViewSet(viewsets.ReadOnlyModelViewSet):
    """Strictly delivery-agent scoped view of assigned pickups & deliveries."""

    serializer_class = DeliveryAssignmentSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        base = Delivery.objects.select_related("order", "agent").order_by("-created_at")
        if user.role == UserRole.ADMIN:
            return base
        if user.role == UserRole.DELIVERY_AGENT and hasattr(user, "delivery_profile"):
            return base.filter(agent=user.delivery_profile)
        return Delivery.objects.none()

    @action(detail=True, methods=["post"], url_path="transition")
    @transaction.atomic
    def transition(self, request, pk=None):
        user = request.user
        if user.role not in {UserRole.DELIVERY_AGENT, UserRole.ADMIN}:
            return Response({"detail": "Only assigned delivery partners can update delivery status."}, status=status.HTTP_403_FORBIDDEN)

        delivery = self.get_object()
        next_status = request.data.get("to_status", "")
        proof_image_url = (request.data.get("proof_image_url") or "").strip()
        notes = (request.data.get("notes") or "").strip()

        if next_status not in Delivery.DeliveryStatus.values:
            return Response({"detail": "Invalid delivery status."}, status=status.HTTP_400_BAD_REQUEST)
        if not delivery.can_transition_to(next_status):
            return Response(
                {"detail": f"Cannot transition delivery from '{delivery.status}' to '{next_status}'."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        previous = delivery.status
        delivery.status = next_status
        if proof_image_url:
            delivery.proof_image_url = proof_image_url
        if notes:
            delivery.notes = notes
        if next_status == Delivery.DeliveryStatus.PICKED_UP:
            delivery.picked_up_at = timezone.now()
        elif next_status == Delivery.DeliveryStatus.DELIVERED:
            delivery.delivered_at = timezone.now()
            if delivery.agent:
                delivery.agent.total_deliveries += 1
                delivery.agent.save(update_fields=["total_deliveries", "updated_at"])
        delivery.save()

        # Sync parent Order status safely when valid
        order = delivery.order
        order_sync_map = {
            Delivery.DeliveryStatus.PICKED_UP: OrderStatus.PICKED_UP,
            Delivery.DeliveryStatus.OUT_FOR_DELIVERY: OrderStatus.OUT_FOR_DELIVERY,
            Delivery.DeliveryStatus.DELIVERED: OrderStatus.DELIVERED,
            Delivery.DeliveryStatus.FAILED: OrderStatus.FAILED_DELIVERY,
        }
        target_order_status = order_sync_map.get(next_status)
        if target_order_status and order.can_transition_to(target_order_status):
            prev_ord_status = order.status
            order.status = target_order_status
            order.save(update_fields=["status", "updated_at"])
            OrderStatusHistory.objects.create(
                order=order,
                from_status=prev_ord_status,
                to_status=target_order_status,
                changed_by=user,
                note=f"Delivery update: {next_status}",
            )

        notify_user(
            recipient=order.customer,
            event_type=Notification.EventType.DELIVERED if next_status == Delivery.DeliveryStatus.DELIVERED else Notification.EventType.OUT_FOR_DELIVERY,
            title_en=f"Delivery update for {order.order_number}: {next_status.replace('_', ' ').title()}",
            title_te=f"డెలివరీ అప్‌డేట్ ({order.order_number})",
            body_en=notes or f"Delivery status updated from {previous} to {next_status}.",
            body_te=notes or f"డెలివరీ స్థితి: {next_status}",
            metadata={"order_id": str(order.id), "delivery_id": str(delivery.id)},
        )
        return Response(DeliveryAssignmentSerializer(delivery).data, status=status.HTTP_200_OK)


class InitiatePaymentPlaceholderView(APIView):
    """Creates a server-side payment record; clearly marks test/placeholder mode when Razorpay keys are unset."""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        order_id = request.data.get("order_id")
        order = Order.objects.filter(id=order_id, customer=request.user).first()
        if not order:
            return Response({"detail": "Order not found."}, status=status.HTTP_404_NOT_FOUND)

        razorpay_ready = bool(
            settings.RAZORPAY_KEY_ID
            and settings.RAZORPAY_KEY_SECRET
            and not settings.RAZORPAY_KEY_ID.endswith("placeholder")
        )
        provider = Payment.PaymentProvider.RAZORPAY if razorpay_ready else Payment.PaymentProvider.DEV_PLACEHOLDER
        payment = Payment.objects.create(
            order=order,
            customer=request.user,
            provider=provider,
            provider_order_id=f"dev_order_{order.order_number}" if not razorpay_ready else "",
            amount_inr=order.total_inr,
            status=Payment.PaymentStatus.INITIATED,
            raw_metadata={"mode": "live_test" if razorpay_ready else "placeholder_until_razorpay_keys_configured"},
        )
        return Response(
            {
                "payment": PaymentSerializer(payment).data,
                "integration_mode": "razorpay" if razorpay_ready else "placeholder",
                "note": "Configure RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to enable Razorpay checkout.",
            },
            status=status.HTTP_201_CREATED,
        )
