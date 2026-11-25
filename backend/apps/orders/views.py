from django.conf import settings
from django.db import transaction
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import AuditLog, UserRole
from .models import Order, OrderStatus, OrderStatusHistory, Payment
from .serializers import OrderSerializer, PaymentSerializer


class OrderViewSet(viewsets.ModelViewSet):
    """Role-scoped order management with validated state machine transitions."""

    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        base = Order.objects.prefetch_related("items", "status_history").select_related(
            "customer", "tailor", "boutique"
        )
        if user.role == UserRole.ADMIN:
            return base
        if user.role == UserRole.TAILOR and hasattr(user, "tailor_profile"):
            return base.filter(tailor=user.tailor_profile)
        if user.role == UserRole.BOUTIQUE and hasattr(user, "boutique_profile"):
            return base.filter(boutique=user.boutique_profile)
        return base.filter(customer=user)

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
        if user.role == UserRole.CUSTOMER and next_status not in {
            OrderStatus.CANCELLED,
            OrderStatus.COMPLETED,
            OrderStatus.ALTERATION_REQUESTED,
        }:
            return Response(
                {"detail": "Customers cannot perform this status transition."}, status=status.HTTP_403_FORBIDDEN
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
        return Response(OrderSerializer(order).data, status=status.HTTP_200_OK)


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
