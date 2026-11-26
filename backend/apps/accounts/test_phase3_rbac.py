from io import BytesIO
from PIL import Image
import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.test import APIClient

from apps.accounts.models import (
    Address,
    AuditLog,
    BoutiqueProfile,
    DeliveryAgentProfile,
    TailorProfile,
    User,
    UserRole,
    VerificationStatus,
)
from apps.catalog.models import Product, ServiceCategory
from apps.engagement.models import Notification
from apps.measurements.models import MeasurementProfile
from apps.orders.models import Delivery, Order, OrderStatus


@pytest.fixture
def setup_actors(db):
    customer = User.objects.create_user(phone="+919800000001", password="Password@123", full_name="Customer A", role=UserRole.CUSTOMER)
    customer2 = User.objects.create_user(phone="+919800000002", password="Password@123", full_name="Customer B", role=UserRole.CUSTOMER)

    tailor_user1 = User.objects.create_user(phone="+919800000003", password="Password@123", full_name="Tailor A", role=UserRole.TAILOR)
    tailor1 = TailorProfile.objects.create(user=tailor_user1, display_name="Tailor Studio A", verification_status=VerificationStatus.VERIFIED)

    tailor_user2 = User.objects.create_user(phone="+919800000004", password="Password@123", full_name="Tailor B", role=UserRole.TAILOR)
    tailor2 = TailorProfile.objects.create(user=tailor_user2, display_name="Tailor Studio B", verification_status=VerificationStatus.PENDING)

    boutique_user1 = User.objects.create_user(phone="+919800000005", password="Password@123", full_name="Boutique A", role=UserRole.BOUTIQUE)
    boutique1 = BoutiqueProfile.objects.create(user=boutique_user1, business_name="Boutique A", slug="boutique-a")

    boutique_user2 = User.objects.create_user(phone="+919800000006", password="Password@123", full_name="Boutique B", role=UserRole.BOUTIQUE)
    boutique2 = BoutiqueProfile.objects.create(user=boutique_user2, business_name="Boutique B", slug="boutique-b")

    delivery_user1 = User.objects.create_user(phone="+919800000007", password="Password@123", full_name="Delivery A", role=UserRole.DELIVERY_AGENT)
    delivery1 = DeliveryAgentProfile.objects.create(user=delivery_user1, city="Guntur")

    delivery_user2 = User.objects.create_user(phone="+919800000008", password="Password@123", full_name="Delivery B", role=UserRole.DELIVERY_AGENT)
    delivery2 = DeliveryAgentProfile.objects.create(user=delivery_user2, city="Guntur")

    admin_user = User.objects.create_superuser(phone="+919800000009", password="Password@123", full_name="Admin HQ")
    cat = ServiceCategory.objects.create(name="Blouse", slug="blouse-rbac", base_starting_price_inr=450)

    return {
        "customer": customer,
        "customer2": customer2,
        "tailor_user1": tailor_user1,
        "tailor1": tailor1,
        "tailor_user2": tailor_user2,
        "tailor2": tailor2,
        "boutique_user1": boutique_user1,
        "boutique1": boutique1,
        "boutique_user2": boutique_user2,
        "boutique2": boutique2,
        "delivery_user1": delivery_user1,
        "delivery1": delivery1,
        "delivery_user2": delivery_user2,
        "delivery2": delivery2,
        "admin": admin_user,
        "category": cat,
    }


@pytest.mark.django_db
def test_cross_role_dashboard_access_blocked(setup_actors):
    client = APIClient()
    client.force_authenticate(user=setup_actors["customer"])
    assert client.get("/api/v1/dashboard/customer/overview/").status_code == 200
    assert client.get("/api/v1/dashboard/tailor/overview/").status_code == 403
    assert client.get("/api/v1/dashboard/boutique/overview/").status_code == 403
    assert client.get("/api/v1/dashboard/delivery/overview/").status_code == 403
    assert client.get("/api/v1/admin/overview/").status_code == 403

    client.force_authenticate(user=setup_actors["admin"])
    assert client.get("/api/v1/admin/overview/").status_code == 200
    assert client.get("/api/v1/dashboard/tailor/overview/").status_code == 403
    assert client.get("/api/v1/dashboard/boutique/overview/").status_code == 403
    assert client.get("/api/v1/dashboard/delivery/overview/").status_code == 403


@pytest.mark.django_db
def test_tailor_quotation_approval_and_isolation(setup_actors):
    client = APIClient()
    c1 = setup_actors["customer"]
    t1 = setup_actors["tailor1"]
    mp = MeasurementProfile.objects.create(customer=c1, profile_name="Mom Blouse", garment_type="Blouse")
    addr = Address.objects.create(user=c1, recipient_name="C1", phone="+919800000001", line1="Brodipet", city="Guntur", pincode="522002")

    client.force_authenticate(user=c1)
    create_res = client.post(
        "/api/v1/orders/",
        {
            "order_type": "custom_stitching",
            "garment_type": "Saree Blouse",
            "tailor": str(t1.id),
            "measurement_profile": str(mp.id),
            "delivery_address": str(addr.id),
            "city": "Guntur",
            "items": [{"item_title": "Lining Blouse", "quantity": 1, "unit_price_inr": "500.00"}],
        },
        format="json",
    )
    assert create_res.status_code == 201
    order_id = create_res.json()["id"]
    assert create_res.json()["status"] == OrderStatus.REQUESTED

    # Tailor 2 (unassigned) must NOT see Tailor 1's order
    client.force_authenticate(user=setup_actors["tailor_user2"])
    assert client.get(f"/api/v1/orders/{order_id}/").status_code == 404

    # Tailor 1 cannot quote negative amount
    client.force_authenticate(user=setup_actors["tailor_user1"])
    assert client.post(f"/api/v1/orders/{order_id}/quote/", {"quoted_amount_inr": "-100"}, format="json").status_code == 400

    # Tailor 1 sends valid quote -> customer receives notification
    q_res = client.post(
        f"/api/v1/orders/{order_id}/quote/",
        {"quoted_amount_inr": "650.00", "quotation_notes": "Includes silk lining"},
        format="json",
    )
    assert q_res.status_code == 200
    assert q_res.json()["status"] == OrderStatus.QUOTATION_SENT
    assert Notification.objects.filter(recipient=c1).exists()

    # Customer approves quotation -> commission recalculated on backend
    client.force_authenticate(user=c1)
    app_res = client.post(f"/api/v1/orders/{order_id}/respond-quotation/", {"decision": "approve"}, format="json")
    assert app_res.status_code == 200
    assert app_res.json()["status"] == OrderStatus.CUSTOMER_APPROVED
    assert app_res.json()["subtotal_inr"] == "650.00"
    assert app_res.json()["commission_detail"]["platform_fee_inr"] == "65.00"
    assert app_res.json()["commission_detail"]["partner_net_inr"] == "585.00"


@pytest.mark.django_db
def test_boutique_product_ownership_isolation(setup_actors):
    client = APIClient()
    client.force_authenticate(user=setup_actors["boutique_user1"])
    create_res = client.post(
        "/api/v1/catalog/boutique-products/",
        {
            "category": str(setup_actors["category"].id),
            "name": "Mangalagiri Kurti",
            "price_inr": "1200.00",
            "city": "Guntur",
            "variants": [{"size": "M", "color_name": "Wine", "color_hex": "#641E36", "stock_quantity": 5}],
        },
        format="json",
    )
    assert create_res.status_code == 201
    prod_id = create_res.json()["id"]

    # Boutique 2 cannot modify or delete Boutique 1's product
    client.force_authenticate(user=setup_actors["boutique_user2"])
    assert client.patch(f"/api/v1/catalog/boutique-products/{prod_id}/", {"price_inr": "100.00"}, format="json").status_code == 404
    assert client.delete(f"/api/v1/catalog/boutique-products/{prod_id}/").status_code == 404


@pytest.mark.django_db
def test_delivery_assignment_isolation_and_transitions(setup_actors):
    client = APIClient()
    order = Order.objects.create(
        order_number="TS-DEL-001",
        customer=setup_actors["customer"],
        status=OrderStatus.READY_FOR_PICKUP,
        total_inr="500.00",
    )
    client.force_authenticate(user=setup_actors["admin"])
    assign_res = client.post(
        f"/api/v1/admin/orders/{order.id}/assign-delivery/",
        {"agent_id": str(setup_actors["delivery1"].id), "pickup_address_snapshot": "Brodipet", "delivery_address_snapshot": "Arundalpet"},
        format="json",
    )
    assert assign_res.status_code == 201
    del_id = assign_res.json()["delivery_id"]

    # Delivery Agent 2 cannot view or transition Delivery Agent 1's assignment
    client.force_authenticate(user=setup_actors["delivery_user2"])
    assert client.get(f"/api/v1/orders/deliveries/{del_id}/").status_code == 404

    # Delivery Agent 1 follows valid transitions
    client.force_authenticate(user=setup_actors["delivery_user1"])
    assert client.post(f"/api/v1/orders/deliveries/{del_id}/transition/", {"to_status": "delivered"}, format="json").status_code == 400
    assert client.post(f"/api/v1/orders/deliveries/{del_id}/transition/", {"to_status": "picked_up"}, format="json").status_code == 200
    assert client.post(f"/api/v1/orders/deliveries/{del_id}/transition/", {"to_status": "delivered"}, format="json").status_code == 200


@pytest.mark.django_db
def test_admin_verification_and_image_upload_validation(setup_actors):
    client = APIClient()
    client.force_authenticate(user=setup_actors["admin"])
    rev_res = client.post(
        "/api/v1/admin/verifications/review/",
        {"entity_type": "tailor", "entity_id": str(setup_actors["tailor2"].id), "decision": "verified"},
        format="json",
    )
    assert rev_res.status_code == 200
    setup_actors["tailor2"].refresh_from_db()
    assert setup_actors["tailor2"].verification_status == VerificationStatus.VERIFIED
    assert AuditLog.objects.filter(action="partner_verification_reviewed").exists()

    # Admin cannot suspend themselves
    assert client.post(f"/api/v1/admin/users/{setup_actors['admin'].id}/toggle-active/").status_code == 400

    # Valid image upload check
    buf = BytesIO()
    Image.new("RGB", (20, 20), color=(100, 30, 54)).save(buf, format="JPEG")
    buf.seek(0)
    up = SimpleUploadedFile("sample.jpg", buf.read(), content_type="image/jpeg")
    up_res = client.post("/api/v1/uploads/image/", {"file": up}, format="multipart")
    assert up_res.status_code == 201
    assert "/media/uploads/" in up_res.json()["url"]

    # Reject non-image upload
    bad = SimpleUploadedFile("bad.txt", b"not-an-image", content_type="text/plain")
    assert client.post("/api/v1/uploads/image/", {"file": bad}, format="multipart").status_code == 400
