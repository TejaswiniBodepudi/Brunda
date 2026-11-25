import hashlib
import hmac
import json
from decimal import Decimal
from unittest.mock import patch
import pytest
from django.test import override_settings
from rest_framework.test import APIClient

from apps.accounts.models import (
    Address,
    BoutiqueProfile,
    User,
    UserRole,
    VerificationStatus,
)
from apps.catalog.models import Product, ProductVariant, ServiceCategory
from apps.orders.models import Commission, Order, OrderStatus, Payment, Refund


@pytest.fixture
def commerce_setup(db):
    c1 = User.objects.create_user(phone="+919600000001", password="Password@123", full_name="Buyer 1", role=UserRole.CUSTOMER)
    c2 = User.objects.create_user(phone="+919600000002", password="Password@123", full_name="Buyer 2", role=UserRole.CUSTOMER)
    b_user = User.objects.create_user(phone="+919600000003", password="Password@123", full_name="Boutique Owner", role=UserRole.BOUTIQUE)
    b2_user = User.objects.create_user(phone="+919600000004", password="Password@123", full_name="Boutique 2", role=UserRole.BOUTIQUE)
    admin = User.objects.create_superuser(phone="+919600000005", password="Password@123", full_name="Admin")

    btq = BoutiqueProfile.objects.create(
        user=b_user, business_name="Amaravati Weaves", slug="amaravati-test", verification_status=VerificationStatus.VERIFIED
    )
    BoutiqueProfile.objects.create(
        user=b2_user, business_name="Other Boutique", slug="other-btq", verification_status=VerificationStatus.VERIFIED
    )
    cat = ServiceCategory.objects.create(name="Kurtis", slug="kurtis-test", base_starting_price_inr=500)
    prod = Product.objects.create(
        boutique=btq,
        category=cat,
        name="Mangalagiri Kurti",
        slug="mgl-kurti-test",
        price_inr=Decimal("1000.00"),
        is_active=True,
    )
    var = ProductVariant.objects.create(
        product=prod, sku="TEST-SKU-1", size="M", color_name="Wine", color_hex="#641E36", stock_quantity=3
    )
    addr = Address.objects.create(
        user=c1, recipient_name="Buyer 1", phone="+919600000001", line1="4/2 Brodipet", city="Guntur", pincode="522002"
    )
    addr2 = Address.objects.create(
        user=c2, recipient_name="Buyer 2", phone="+919600000002", line1="Arundalpet", city="Guntur", pincode="522002"
    )
    return {"c1": c1, "c2": c2, "b_user": b_user, "b2_user": b2_user, "admin": admin, "prod": prod, "var": var, "addr": addr, "addr2": addr2}


@pytest.mark.django_db
def test_cart_wishlist_ownership_merge_and_stock_limits(commerce_setup):
    client = APIClient()
    c1, c2 = commerce_setup["c1"], commerce_setup["c2"]
    prod, var = commerce_setup["prod"], commerce_setup["var"]

    client.force_authenticate(user=c1)
    # Add qty 2 -> succeeds
    r1 = client.post("/api/v1/catalog/cart/", {"product": str(prod.id), "variant": str(var.id), "quantity": 2}, format="json")
    assert r1.status_code == 201
    cart_item_id = r1.json()["id"]

    # Adding same variant merges cleanly instead of duplicating
    r2 = client.post("/api/v1/catalog/cart/", {"product": str(prod.id), "variant": str(var.id), "quantity": 1}, format="json")
    assert r2.status_code == 200
    assert r2.json()["quantity"] == 3

    # Adding 1 more exceeds stock_quantity=3 -> rejected
    r3 = client.post("/api/v1/catalog/cart/", {"product": str(prod.id), "variant": str(var.id), "quantity": 1}, format="json")
    assert r3.status_code == 400

    # Wishlist toggle & ownership
    w_res = client.post("/api/v1/catalog/wishlist/toggle/", {"product": str(prod.id)}, format="json")
    assert w_res.status_code == 200 and w_res.json()["wishlisted"] is True

    # Customer 2 cannot view or delete Customer 1's cart item
    client.force_authenticate(user=c2)
    assert client.get(f"/api/v1/catalog/cart/{cart_item_id}/").status_code == 404
    assert client.delete(f"/api/v1/catalog/cart/{cart_item_id}/").status_code == 404
    assert client.get("/api/v1/catalog/wishlist/").json()["count"] == 0


@pytest.mark.django_db
def test_checkout_idempotency_stock_deduction_and_unconfigured_razorpay(commerce_setup):
    client = APIClient()
    c1, prod, var, addr = commerce_setup["c1"], commerce_setup["prod"], commerce_setup["var"], commerce_setup["addr"]
    client.force_authenticate(user=c1)

    # Empty cart checkout rejected
    assert client.post("/api/v1/orders/checkout/", {"address_id": str(addr.id)}, format="json").status_code == 400

    # Add 2 items -> ₹2000.00 (free delivery >= 999)
    client.post("/api/v1/catalog/cart/", {"product": str(prod.id), "variant": str(var.id), "quantity": 2}, format="json")
    summary = client.get("/api/v1/catalog/cart/summary/").json()
    assert summary["subtotal_inr"] == "2000.00"
    assert summary["delivery_fee_inr"] == "0.00"

    # Cannot use another customer's address
    assert client.post("/api/v1/orders/checkout/", {"address_id": str(commerce_setup["addr2"].id)}, format="json").status_code == 400

    # Checkout with idempotency key
    co1 = client.post(
        "/api/v1/orders/checkout/",
        {"address_id": str(addr.id), "idempotency_key": "idem-123"},
        format="json",
    )
    assert co1.status_code == 201
    order_id = co1.json()["order"]["id"]
    assert co1.json()["order"]["status"] == OrderStatus.PENDING_PAYMENT
    assert co1.json()["order"]["total_inr"] == "2000.00"
    assert co1.json()["order"]["commission_detail"]["platform_fee_inr"] == "200.00"
    assert co1.json()["order"]["commission_detail"]["partner_net_inr"] == "1800.00"

    # Stock deducted from 3 -> 1
    var.refresh_from_db()
    assert var.stock_quantity == 1

    # Duplicate idempotency key returns existing order instead of creating another
    co2 = client.post(
        "/api/v1/orders/checkout/",
        {"address_id": str(addr.id), "idempotency_key": "idem-123"},
        format="json",
    )
    assert co2.status_code == 200
    assert co2.json()["order"]["id"] == order_id

    # Boutique cannot confirm unpaid order before payment verification
    client.force_authenticate(user=commerce_setup["b_user"])
    assert client.post(f"/api/v1/orders/{order_id}/transition/", {"to_status": OrderStatus.ORDER_CONFIRMED}, format="json").status_code == 400

    # Unconfigured Razorpay mode returns honest placeholder without marking paid
    client.force_authenticate(user=c1)
    init_res = client.post("/api/v1/orders/payments/initiate/", {"order_id": order_id}, format="json")
    assert init_res.status_code == 201
    assert init_res.json()["integration_mode"] == "unconfigured"
    assert Order.objects.get(id=order_id).status == OrderStatus.PENDING_PAYMENT


@pytest.mark.django_db
@override_settings(RAZORPAY_KEY_ID="rzp_test_12345", RAZORPAY_KEY_SECRET="rzp_secret_12345", RAZORPAY_WEBHOOK_SECRET="wh_secret_12345")
def test_razorpay_signature_verification_retry_webhook_and_refund(commerce_setup):
    client = APIClient()
    c1, prod, var, addr = commerce_setup["c1"], commerce_setup["prod"], commerce_setup["var"], commerce_setup["addr"]
    client.force_authenticate(user=c1)

    client.post("/api/v1/catalog/cart/", {"product": str(prod.id), "variant": str(var.id), "quantity": 1}, format="json")
    co = client.post("/api/v1/orders/checkout/", {"address_id": str(addr.id)}, format="json")
    order_id = co.json()["order"]["id"]

    with patch("apps.orders.payment_views.get_razorpay_client") as mock_client_fn:
        mock_client = mock_client_fn.return_value
        mock_client.order.create.return_value = {"id": "order_rzp_001"}

        init_res = client.post("/api/v1/orders/payments/initiate/", {"order_id": order_id}, format="json")
        assert init_res.status_code == 201
        assert init_res.json()["integration_mode"] == "razorpay"
        assert init_res.json()["checkout"]["razorpay_order_id"] == "order_rzp_001"

        # Tampered signature fails verification & sets order payment_failed
        mock_client.utility.verify_payment_signature.side_effect = Exception("bad sig")
        bad_verify = client.post(
            "/api/v1/orders/payments/verify/",
            {
                "order_id": order_id,
                "razorpay_order_id": "order_rzp_001",
                "razorpay_payment_id": "pay_bad",
                "razorpay_signature": "bad_sig",
            },
            format="json",
        )
        assert bad_verify.status_code == 400
        assert Order.objects.get(id=order_id).status == OrderStatus.PAYMENT_FAILED

        # Retry initiate creates new Razorpay order & sets pending_payment
        mock_client.order.create.return_value = {"id": "order_rzp_002"}
        retry_res = client.post("/api/v1/orders/payments/initiate/", {"order_id": order_id}, format="json")
        assert retry_res.status_code == 201
        assert Order.objects.get(id=order_id).status == OrderStatus.PENDING_PAYMENT

        # Valid signature verifies payment & confirms order
        mock_client.utility.verify_payment_signature.side_effect = None
        mock_client.utility.verify_payment_signature.return_value = True
        ok_verify = client.post(
            "/api/v1/orders/payments/verify/",
            {
                "order_id": order_id,
                "razorpay_order_id": "order_rzp_002",
                "razorpay_payment_id": "pay_ok_002",
                "razorpay_signature": "valid_sig",
            },
            format="json",
        )
        assert ok_verify.status_code == 200
        assert ok_verify.json()["order"]["status"] == OrderStatus.PAYMENT_CONFIRMED
        assert Payment.objects.get(provider_order_id="order_rzp_002").status == Payment.PaymentStatus.PAID

    # Webhook signature validation + idempotency
    webhook_body = json.dumps({"event": "payment.captured", "payload": {"payment": {"entity": {"order_id": "order_rzp_002", "id": "pay_ok_002"}}}}).encode("utf-8")
    valid_wh_sig = hmac.new(b"wh_secret_12345", webhook_body, hashlib.sha256).hexdigest()

    client.force_authenticate(user=None)
    bad_wh = client.post("/api/v1/orders/payments/webhook/", data=webhook_body, content_type="application/json", HTTP_X_RAZORPAY_SIGNATURE="invalid")
    assert bad_wh.status_code == 400

    wh1 = client.post(
        "/api/v1/orders/payments/webhook/",
        data=webhook_body,
        content_type="application/json",
        HTTP_X_RAZORPAY_SIGNATURE=valid_wh_sig,
        HTTP_X_RAZORPAY_EVENT_ID="evt_001",
    )
    assert wh1.status_code == 200 and wh1.json()["status"] == "processed"

    wh2 = client.post(
        "/api/v1/orders/payments/webhook/",
        data=webhook_body,
        content_type="application/json",
        HTTP_X_RAZORPAY_SIGNATURE=valid_wh_sig,
        HTTP_X_RAZORPAY_EVENT_ID="evt_001",
    )
    assert wh2.status_code == 200 and wh2.json()["status"] == "duplicate_ignored"

    # Refund request + duplicate guard + admin processing restores inventory & zeroes commission
    client.force_authenticate(user=c1)
    ref_req = client.post(f"/api/v1/orders/{order_id}/request-refund/", {"reason": "Size mismatch"}, format="json")
    assert ref_req.status_code == 201
    refund_id = ref_req.json()["id"]

    # Duplicate refund blocked
    assert client.post(f"/api/v1/orders/{order_id}/request-refund/", {"reason": "Again"}, format="json").status_code == 400

    # Customer cannot self-approve refund
    assert client.post(f"/api/v1/orders/refunds/{refund_id}/process/", {"decision": "approve"}, format="json").status_code == 403

    # Admin approves & processes refund
    client.force_authenticate(user=commerce_setup["admin"])
    with patch("apps.orders.payment_views.get_razorpay_client") as mock_client_fn:
        mock_client_fn.return_value.payment.refund.return_value = {"id": "rfnd_001"}
        proc_res = client.post(f"/api/v1/orders/refunds/{refund_id}/process/", {"decision": "approve"}, format="json")
        assert proc_res.status_code == 200
        assert proc_res.json()["status"] == Refund.RefundStatus.PROCESSED

    var.refresh_from_db()
    assert var.stock_quantity == 3
    comm = Commission.objects.get(order_id=order_id)
    assert comm.platform_fee_inr == Decimal("0.00")
