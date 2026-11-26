import uuid
from decimal import Decimal
from urllib.parse import quote_plus
from django.db import transaction
from rest_framework import serializers
from apps.accounts.models import AuditLog, UserRole
from apps.engagement.models import Notification
from apps.engagement.services import notify_user
from .models import (
    Commission,
    Delivery,
    Order,
    OrderItem,
    OrderStatus,
    OrderStatusHistory,
    Payment,
    Refund,
)


class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = [
            "id",
            "boutique",
            "tailor_service",
            "product",
            "variant",
            "item_title",
            "product_name_snapshot",
            "variant_snapshot",
            "quantity",
            "unit_price_inr",
            "line_total_inr",
            "customization_spec",
        ]
        read_only_fields = ["id", "line_total_inr"]


class PaymentSerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(source="order.order_number", read_only=True)

    class Meta:
        model = Payment
        fields = [
            "id",
            "order",
            "order_number",
            "provider",
            "provider_order_id",
            "provider_payment_id",
            "amount_inr",
            "currency",
            "status",
            "verified_at",
            "created_at",
        ]
        read_only_fields = fields


class RefundSerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(source="order.order_number", read_only=True)

    class Meta:
        model = Refund
        fields = [
            "id",
            "payment",
            "order",
            "order_number",
            "amount_inr",
            "reason",
            "status",
            "provider_refund_id",
            "processed_at",
            "created_at",
        ]
        read_only_fields = fields


class OrderStatusHistorySerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderStatusHistory
        fields = ["id", "from_status", "to_status", "note", "created_at"]


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True)
    status_history = OrderStatusHistorySerializer(many=True, read_only=True)
    customer_name = serializers.CharField(source="customer.full_name", read_only=True)
    tailor_name = serializers.CharField(source="tailor.display_name", read_only=True, default=None)
    boutique_name = serializers.CharField(source="boutique.business_name", read_only=True, default=None)
    measurement_profile_summary = serializers.SerializerMethodField()
    commission_detail = serializers.SerializerMethodField()
    pickup_address_text = serializers.SerializerMethodField()
    delivery_address_text = serializers.SerializerMethodField()
    payments = PaymentSerializer(many=True, read_only=True)
    refunds = RefundSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = [
            "id",
            "order_number",
            "customer",
            "customer_name",
            "tailor",
            "tailor_name",
            "boutique",
            "boutique_name",
            "measurement_profile",
            "measurement_profile_summary",
            "pickup_address",
            "pickup_address_text",
            "delivery_address",
            "delivery_address_text",
            "delivery_address_snapshot",
            "order_type",
            "garment_type",
            "status",
            "city",
            "subtotal_inr",
            "delivery_fee_inr",
            "discount_inr",
            "tax_inr",
            "total_inr",
            "quoted_amount_inr",
            "quotation_notes",
            "quotation_sent_at",
            "quotation_approved_at",
            "commission_detail",
            "payments",
            "refunds",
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
            "quoted_amount_inr",
            "quotation_notes",
            "quotation_sent_at",
            "quotation_approved_at",
            "created_at",
            "updated_at",
        ]

    def get_measurement_profile_summary(self, obj: Order):
        mp = obj.measurement_profile
        if not mp:
            return None
        request = self.context.get("request")
        if request and request.user.is_authenticated:
            user = request.user
            allowed = (
                user == obj.customer
                or user.role == UserRole.ADMIN
                or (user.role == UserRole.TAILOR and obj.tailor and obj.tailor.user == user)
            )
            if not allowed:
                return None
        return {
            "id": str(mp.id),
            "profile_name": mp.profile_name,
            "garment_type": mp.garment_type,
            "unit": mp.unit,
            "values": [
                {"metric_key": v.metric_key, "label_en": v.label_en, "label_te": v.label_te, "value": str(v.value)}
                for v in mp.values.all()
            ],
        }

    def get_commission_detail(self, obj: Order):
        comm = getattr(obj, "commission", None)
        if not comm:
            return None
        return {
            "gross_amount_inr": str(comm.gross_amount_inr),
            "platform_rate_percent": str(comm.platform_rate_percent),
            "platform_fee_inr": str(comm.platform_fee_inr),
            "partner_net_inr": str(comm.partner_net_inr),
        }

    def get_pickup_address_text(self, obj: Order) -> str:
        addr = obj.pickup_address
        if not addr:
            return ""
        return f"{addr.line1}, {addr.area or addr.city}, {addr.city} - {addr.pincode}"

    def get_delivery_address_text(self, obj: Order) -> str:
        snap = obj.delivery_address_snapshot
        if snap and isinstance(snap, dict) and snap.get("line1"):
            return f"{snap.get('line1')}, {snap.get('area') or snap.get('city')}, {snap.get('city')} - {snap.get('pincode')}"
        addr = obj.delivery_address
        if not addr:
            return ""
        return f"{addr.line1}, {addr.area or addr.city}, {addr.city} - {addr.pincode}"

    @transaction.atomic
    def create(self, validated_data: dict) -> Order:
        items_data = validated_data.pop("items", [])
        if not items_data:
            raise serializers.ValidationError({"items": "At least one order item is required."})

        customer = self.context["request"].user
        if customer.role != UserRole.CUSTOMER:
            raise serializers.ValidationError("Only customer accounts can place new orders.")

        mp = validated_data.get("measurement_profile")
        if mp and mp.customer != customer:
            raise serializers.ValidationError({"measurement_profile": "You can only attach your own measurement profile."})

        pickup_addr = validated_data.get("pickup_address")
        if pickup_addr and pickup_addr.user != customer:
            raise serializers.ValidationError({"pickup_address": "Invalid pickup address."})

        delivery_addr = validated_data.get("delivery_address")
        if delivery_addr and delivery_addr.user != customer:
            raise serializers.ValidationError({"delivery_address": "Invalid delivery address."})

        initial_status = (
            OrderStatus.REQUESTED
            if validated_data.get("order_type") == Order.OrderType.CUSTOM_STITCHING and validated_data.get("tailor")
            else OrderStatus.PLACED
        )

        order_number = f"TS-{uuid.uuid4().hex[:8].upper()}"
        subtotal = Decimal("0.00")
        order = Order.objects.create(
            order_number=order_number,
            customer=customer,
            status=initial_status,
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
            to_status=initial_status,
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

        if order.tailor:
            notify_user(
                recipient=order.tailor.user,
                event_type=Notification.EventType.NEW_ORDER,
                title_en=f"New stitching request {order.order_number}",
                title_te=f"కొత్త కుట్టు అభ్యర్థన {order.order_number}",
                body_en=f"{customer.full_name} sent a stitching request for {order.garment_type or 'custom outfit'}.",
                body_te=f"{customer.full_name} కొత్త కుట్టు ఆర్డర్ పంపారు.",
                metadata={"order_id": str(order.id)},
            )
        if order.boutique:
            notify_user(
                recipient=order.boutique.user,
                event_type=Notification.EventType.NEW_ORDER,
                title_en=f"New boutique order {order.order_number}",
                title_te=f"కొత్త బొటిక్ ఆర్డర్ {order.order_number}",
                body_en=f"Order {order.order_number} placed for ₹{order.total_inr}.",
                body_te=f"₹{order.total_inr} విలువైన కొత్త బొటిక్ ఆర్డర్ వచ్చింది.",
                metadata={"order_id": str(order.id)},
            )

        return order


class DeliveryAssignmentSerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(source="order.order_number", read_only=True)
    order_status = serializers.CharField(source="order.status", read_only=True)
    city = serializers.CharField(source="order.city", read_only=True)
    customer_name = serializers.CharField(source="order.customer.full_name", read_only=True)
    customer_contact_phone = serializers.SerializerMethodField()
    pickup_map_url = serializers.SerializerMethodField()
    delivery_map_url = serializers.SerializerMethodField()

    class Meta:
        model = Delivery
        fields = [
            "id",
            "order",
            "order_number",
            "order_status",
            "city",
            "customer_name",
            "customer_contact_phone",
            "task_type",
            "status",
            "pickup_address_snapshot",
            "delivery_address_snapshot",
            "pickup_map_url",
            "delivery_map_url",
            "proof_image_url",
            "notes",
            "scheduled_at",
            "picked_up_at",
            "delivered_at",
            "delivery_fee_inr",
            "created_at",
        ]
        read_only_fields = fields

    def get_customer_contact_phone(self, obj: Delivery) -> str:
        # Expose customer contact phone to the assigned delivery partner only while delivery is active
        if obj.status in {Delivery.DeliveryStatus.DELIVERED, Delivery.DeliveryStatus.FAILED}:
            return ""
        if obj.order.delivery_address and obj.order.delivery_address.phone:
            return obj.order.delivery_address.phone
        return obj.order.customer.phone or ""

    def get_pickup_map_url(self, obj: Delivery) -> str:
        if not obj.pickup_address_snapshot:
            return ""
        return f"https://www.google.com/maps/search/?api=1&query={quote_plus(obj.pickup_address_snapshot)}"

    def get_delivery_map_url(self, obj: Delivery) -> str:
        if not obj.delivery_address_snapshot:
            return ""
        return f"https://www.google.com/maps/search/?api=1&query={quote_plus(obj.delivery_address_snapshot)}"
