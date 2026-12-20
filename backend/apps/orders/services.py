from decimal import Decimal
import uuid
from django.db import IntegrityError, transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.accounts.models import Address, AuditLog
from apps.catalog.models import Cart, CartItem, Coupon, ProductVariant
from apps.catalog.views import FREE_DELIVERY_THRESHOLD_INR, STANDARD_DELIVERY_FEE_INR
from apps.engagement.models import Notification
from apps.engagement.services import notify_user
from .models import (
    Commission,
    Order,
    OrderItem,
    OrderStatus,
    OrderStatusHistory,
)


def snapshot_address(addr: Address) -> dict:
    return {
        "id": str(addr.id),
        "label": addr.label,
        "recipient_name": addr.recipient_name,
        "phone": addr.phone,
        "line1": addr.line1,
        "line2": addr.line2,
        "landmark": addr.landmark,
        "area": addr.area,
        "city": addr.city,
        "state": addr.state,
        "pincode": addr.pincode,
    }


@transaction.atomic
def restore_order_inventory(order: Order) -> None:
    """Safely restore variant stock when an unpaid/cancelled/refunded order is reversed."""
    locked_order = Order.objects.select_for_update().get(pk=order.pk)
    if not locked_order.inventory_deducted:
        order.inventory_deducted = False
        return
    # Lock variants in deterministic UUID order to prevent PostgreSQL deadlocks on concurrent cancellations
    items = list(locked_order.items.select_related("variant").order_by("variant_id", "id"))
    for item in items:
        if item.variant_id:
            variant = ProductVariant.objects.select_for_update().get(pk=item.variant_id)
            variant.stock_quantity += item.quantity
            variant.save(update_fields=["stock_quantity", "updated_at"])
    locked_order.inventory_deducted = False
    locked_order.save(update_fields=["inventory_deducted", "updated_at"])
    order.inventory_deducted = False


def compute_coupon_discount(coupon: Coupon | None, subtotal: Decimal) -> Decimal:
    if not coupon or not coupon.is_active:
        return Decimal("0.00")
    now = timezone.now()
    if now < coupon.valid_from or now > coupon.valid_until:
        return Decimal("0.00")
    if coupon.usage_limit is not None and coupon.used_count >= coupon.usage_limit:
        return Decimal("0.00")
    if subtotal < coupon.min_order_amount_inr:
        return Decimal("0.00")

    if coupon.discount_type == Coupon.DiscountType.PERCENT:
        disc = (subtotal * coupon.discount_value / Decimal("100")).quantize(Decimal("0.01"))
    else:
        disc = coupon.discount_value
    if coupon.max_discount_inr is not None:
        disc = min(disc, coupon.max_discount_inr)
    return min(disc, subtotal).quantize(Decimal("0.01"))


@transaction.atomic
def create_boutique_checkout_order(
    *,
    customer,
    address: Address,
    coupon_code: str = "",
    idempotency_key: str | None = None,
) -> tuple[Order, bool]:
    """Create a boutique purchase order strictly from DB cart prices & stock inside a transaction."""
    if idempotency_key:
        existing = Order.objects.filter(customer=customer, idempotency_key=idempotency_key).first()
        if existing:
            return existing, False

    cart, _ = Cart.objects.get_or_create(user=customer)
    # Lock customer's Cart row so parallel checkout calls by the same user serialize cleanly on PostgreSQL
    Cart.objects.select_for_update().get(pk=cart.pk)
    cart_items = list(
        CartItem.objects.filter(cart=cart)
        .select_related("product", "product__boutique", "variant")
        .order_by("variant_id", "created_at")
    )
    if not cart_items:
        # Check once more if a concurrent request with the same idempotency_key just committed the checkout
        if idempotency_key:
            existing = Order.objects.filter(customer=customer, idempotency_key=idempotency_key).first()
            if existing:
                return existing, False
        raise ValidationError({"cart": "Your shopping bag is empty."})

    subtotal = Decimal("0.00")
    locked_items: list[tuple[CartItem, ProductVariant | None, Decimal]] = []

    for ci in cart_items:
        product = ci.product
        if not product or not product.is_active:
            raise ValidationError({"cart": f"'{product.name if product else 'Product'}' is no longer available."})
        variant = None
        if ci.variant_id:
            variant = ProductVariant.objects.select_for_update().filter(pk=ci.variant_id, product=product).first()
            if not variant or not variant.is_active:
                raise ValidationError({"cart": f"Selected variant for '{product.name}' is unavailable."})
            if variant.stock_quantity < ci.quantity:
                raise ValidationError(
                    {"cart": f"Only {variant.stock_quantity} left in stock for '{product.name}' ({variant.size})."}
                )
        elif product.variants.filter(is_active=True).exists():
            raise ValidationError({"cart": f"Please choose a size/color variant for '{product.name}'."})

        unit_price = (
            variant.price_override_inr
            if variant and variant.price_override_inr is not None
            else product.price_inr
        )
        subtotal += unit_price * ci.quantity
        locked_items.append((ci, variant, unit_price))

    coupon = None
    discount = Decimal("0.00")
    if coupon_code.strip():
        coupon = Coupon.objects.select_for_update().filter(code__iexact=coupon_code.strip(), is_active=True).first()
        if not coupon:
            raise ValidationError({"coupon_code": "Coupon code is invalid or inactive."})
        discount = compute_coupon_discount(coupon, subtotal)
        if discount <= 0:
            raise ValidationError({"coupon_code": "Coupon is expired, exhausted, or minimum order amount not met."})
        coupon.used_count += 1
        coupon.save(update_fields=["used_count", "updated_at"])

    delivery_fee = Decimal("0.00") if subtotal >= FREE_DELIVERY_THRESHOLD_INR else STANDARD_DELIVERY_FEE_INR
    total = max(Decimal("0.00"), subtotal + delivery_fee - discount)

    primary_boutique = locked_items[0][0].product.boutique
    addr_snapshot = snapshot_address(address)
    order_number = f"TS-{uuid.uuid4().hex[:8].upper()}"

    try:
        with transaction.atomic():
            order = Order.objects.create(
                order_number=order_number,
                customer=customer,
                boutique=primary_boutique,
                delivery_address=address,
                delivery_address_snapshot=addr_snapshot,
                coupon=coupon,
                order_type=Order.OrderType.BOUTIQUE,
                status=OrderStatus.PENDING_PAYMENT,
                city=address.city,
                subtotal_inr=subtotal.quantize(Decimal("0.01")),
                delivery_fee_inr=delivery_fee.quantize(Decimal("0.01")),
                discount_inr=discount.quantize(Decimal("0.01")),
                tax_inr=Decimal("0.00"),
                total_inr=total.quantize(Decimal("0.01")),
                idempotency_key=idempotency_key or None,
                inventory_deducted=True,
            )
    except IntegrityError:
        if idempotency_key:
            existing = Order.objects.filter(customer=customer, idempotency_key=idempotency_key).first()
            if existing:
                return existing, False
        raise

    for ci, variant, unit_price in locked_items:
        line_total = (unit_price * ci.quantity).quantize(Decimal("0.01"))
        variant_snap = (
            {
                "sku": variant.sku,
                "size": variant.size,
                "color_name": variant.color_name,
                "color_hex": variant.color_hex,
            }
            if variant
            else {}
        )
        OrderItem.objects.create(
            order=order,
            boutique=ci.product.boutique,
            product=ci.product,
            variant=variant,
            item_title=ci.product.name,
            product_name_snapshot=ci.product.name,
            variant_snapshot=variant_snap,
            quantity=ci.quantity,
            unit_price_inr=unit_price,
            line_total_inr=line_total,
        )
        if variant:
            variant.stock_quantity -= ci.quantity
            variant.save(update_fields=["stock_quantity", "updated_at"])

    commissionable = max(Decimal("0.00"), order.subtotal_inr - order.discount_inr)
    platform_fee = (commissionable * Decimal("0.10")).quantize(Decimal("0.01"))
    Commission.objects.create(
        order=order,
        gross_amount_inr=commissionable,
        platform_rate_percent=Decimal("10.00"),
        platform_fee_inr=platform_fee,
        partner_net_inr=commissionable - platform_fee,
    )

    OrderStatusHistory.objects.create(
        order=order,
        from_status="",
        to_status=OrderStatus.PENDING_PAYMENT,
        changed_by=customer,
        note="Boutique checkout order created; awaiting payment verification",
    )
    AuditLog.objects.create(
        actor=customer,
        action="boutique_checkout_created",
        resource_type="order",
        resource_id=str(order.id),
        metadata={"order_number": order.order_number, "total_inr": str(order.total_inr)},
    )
    notify_user(
        recipient=customer,
        event_type=Notification.EventType.NEW_ORDER,
        title_en=f"Order {order.order_number} placed",
        title_te=f"ఆర్డర్ {order.order_number} నమోదైంది",
        body_en=f"Complete payment of ₹{order.total_inr} to confirm your boutique order.",
        body_te=f"₹{order.total_inr} చెల్లింపు పూర్తి చేసి మీ ఆర్డర్‌ను నిర్ధారించండి.",
        metadata={"order_id": str(order.id)},
    )

    # Clear cart after atomic order creation
    CartItem.objects.filter(cart=cart).delete()
    return order, True
