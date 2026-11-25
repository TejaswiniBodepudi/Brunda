import uuid
from decimal import Decimal
from django.db import transaction
from rest_framework import serializers
from apps.accounts.models import AuditLog, UserRole
from .models import (
    Commission,
    Order,
    OrderItem,
    OrderStatus,
    OrderStatusHistory,
    Payment,
)


class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = [
            "id",
            "tailor_service",
            "product",
            "variant",
            "item_title",
            "quantity",
            "unit_price_inr",
            "line_total_inr",
            "customization_spec",
        ]
        read_only_fields = ["id", "line_total_inr"]


class OrderStatusHistorySerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderStatusHistory
        fields = ["id", "from_status", "to_status", "note", "created_at"]


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True)
    status_history = OrderStatusHistorySerializer(many=True, read_only=True)
    customer_name = serializers.CharField(source="customer.full_name", read_only=True)

    class Meta:
        model = Order
        fields = [
            "id",
            "order_number",
            "customer",
            "customer_name",
            "tailor",
            "boutique",
            "measurement_profile",
            "pickup_address",
            "delivery_address",
            "order_type",
            "status",
            "city",
            "subtotal_inr",
            "delivery_fee_inr",
            "discount_inr",
            "tax_inr",
            "total_inr",
            "is_draft",
            "scheduled_pickup_slot",
            "estimated_due_date",
            "customer_instructions",
            "reference_image_urls",
            "items",
            "status_history",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "order_number",
            "customer",
            "status",
            "subtotal_inr",
            "total_inr",
            "created_at",
            "updated_at",
        ]

    @transaction.atomic
    def create(self, validated_data: dict) -> Order:
        items_data = validated_data.pop("items", [])
        if not items_data:
            raise serializers.ValidationError({"items": "At least one order item is required."})

        customer = self.context["request"].user
        if customer.role != UserRole.CUSTOMER:
            raise serializers.ValidationError("Only customer accounts can place new orders.")

        order_number = f"TS-{uuid.uuid4().hex[:8].upper()}"
        subtotal = Decimal("0.00")
        order = Order.objects.create(
            order_number=order_number,
            customer=customer,
            status=OrderStatus.PLACED,
            **validated_data,
        )

        for item in items_data:
            qty = int(item.get("quantity", 1))
            unit_price = Decimal(item["unit_price_inr"])
            line_total = unit_price * qty
            subtotal += line_total
            OrderItem.objects.create(order=order, line_total_inr=line_total, **item)

        order.subtotal_inr = subtotal
        order.total_inr = subtotal + order.delivery_fee_inr + order.tax_inr - order.discount_inr
        order.save(update_fields=["subtotal_inr", "total_inr"])

        platform_fee = (order.subtotal_inr * Decimal("0.10")).quantize(Decimal("0.01"))
        Commission.objects.create(
            order=order,
            gross_amount_inr=order.subtotal_inr,
            platform_rate_percent=Decimal("10.00"),
            platform_fee_inr=platform_fee,
            partner_net_inr=order.subtotal_inr - platform_fee,
        )

        OrderStatusHistory.objects.create(
            order=order,
            from_status="",
            to_status=OrderStatus.PLACED,
            changed_by=customer,
            note="Order created",
        )
        AuditLog.objects.create(
            actor=customer,
            action="order_created",
            resource_type="order",
            resource_id=str(order.id),
            metadata={"order_number": order.order_number, "total_inr": str(order.total_inr)},
        )
        return order


class PaymentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Payment
        fields = [
            "id",
            "order",
            "provider",
            "provider_order_id",
            "amount_inr",
            "currency",
            "status",
            "verified_at",
            "created_at",
        ]
        read_only_fields = fields
