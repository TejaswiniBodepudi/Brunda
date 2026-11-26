import datetime
import pytest
from django.urls import reverse
from rest_framework.test import APIClient

from apps.accounts.models import (
    TailorProfile,
    User,
    UserRole,
    VerificationStatus,
)
from apps.orders.models import OrderStatus


@pytest.mark.django_db
def test_phase6c_blouse_studio_full_flow_and_measurement_privacy():
    client = APIClient()

    customer = User.objects.create_user(
        phone="+919888000001",
        full_name="Meena Kumari",
        role=UserRole.CUSTOMER,
        city="Guntur",
        password="TestPass@2026",
    )
    other_customer = User.objects.create_user(
        phone="+919888000099",
        full_name="Other Shopper",
        role=UserRole.CUSTOMER,
        city="Guntur",
        password="TestPass@2026",
    )
    tailor_user = User.objects.create_user(
        phone="+919888000002",
        full_name="Padma Tailors",
        role=UserRole.TAILOR,
        city="Guntur",
        password="TestPass@2026",
    )
    tailor = TailorProfile.objects.create(
        user=tailor_user,
        display_name="Padma Maggam Studio",
        display_name_te="పద్మ మగ్గం స్టూడియో",
        city="Guntur",
        service_area="Brodipet",
        starting_price_inr="650.00",
        verification_status=VerificationStatus.VERIFIED,
    )

    # 1. Customer creates private 7-field blouse measurement profile
    client.force_authenticate(user=customer)
    mp_resp = client.post(
        "/api/v1/measurements/profiles/",
        {
            "profile_name": "Meena Silk Blouse",
            "garment_type": "Blouse",
            "unit": "inches",
            "capture_method": "self",
            "is_default": True,
            "values": [
                {"metric_key": "bust", "label_en": "Bust", "label_te": "ఛాతీ", "value": "36.00"},
                {"metric_key": "waist", "label_en": "Waist", "label_te": "నడుము", "value": "30.00"},
                {"metric_key": "shoulder", "label_en": "Shoulder", "label_te": "భుజం", "value": "14.00"},
                {"metric_key": "blouse_length", "label_en": "Blouse length", "label_te": "బ్లౌజ్ పొడవు", "value": "14.50"},
                {"metric_key": "sleeve_length", "label_en": "Sleeve length", "label_te": "చేతుల పొడవు", "value": "10.00"},
                {"metric_key": "armhole", "label_en": "Armhole", "label_te": "ఆర్మ్‌హోల్", "value": "15.50"},
                {"metric_key": "neck_depth", "label_en": "Neck depth", "label_te": "నెక్ లోతు", "value": "9.50"},
            ],
        },
        format="json",
    )
    assert mp_resp.status_code == 201, mp_resp.data
    mp_id = mp_resp.data["id"]

    # Unrelated customer cannot access this measurement profile
    client.force_authenticate(user=other_customer)
    assert client.get(f"/api/v1/measurements/profiles/{mp_id}/").status_code == 404

    # 2. Customer submits interactive Blouse Design Studio request with preferred completion date & private ref
    client.force_authenticate(user=customer)
    target_date = (datetime.date.today() + datetime.timedelta(days=7)).isoformat()
    order_resp = client.post(
        "/api/v1/orders/",
        {
            "order_type": "custom_stitching",
            "garment_type": "Saree Blouse (Pattu Blouse)",
            "tailor": str(tailor.id),
            "measurement_profile": mp_id,
            "city": "Guntur",
            "scheduled_pickup_slot": "Morning (10 AM - 1 PM)",
            "estimated_due_date": target_date,
            "customer_instructions": "Blouse Type: Pattu Blouse | Budget Range: ₹1,200 – ₹2,500",
            "reference_image_urls": ["/api/v1/media/private/blouse_ref.jpg"],
            "items": [
                {
                    "item_title": "Saree Blouse (Pattu Blouse)",
                    "quantity": 1,
                    "unit_price_inr": "650.00",
                    "customization_spec": {
                        "studio": "blouse_design_studio",
                        "blouse_type": "Pattu Blouse",
                        "neck_design": "Sweetheart",
                        "sleeve_design": "Three-quarter sleeve",
                        "back_design": "Keyhole back",
                        "decoration": "Zari",
                        "fabric": "Silk",
                        "color_name": "Guntur Maroon",
                        "color_hex": "#641E36",
                        "budget_range": "₹1,200 – ₹2,500",
                    },
                }
            ],
        },
        format="json",
    )
    assert order_resp.status_code == 201, order_resp.data
    order_id = order_resp.data["id"]
    assert order_resp.data["status"] == OrderStatus.REQUESTED
    assert order_resp.data["estimated_due_date"] == target_date
    assert order_resp.data["items"][0]["customization_spec"]["back_design"] == "Keyhole back"
    assert len(order_resp.data["measurement_profile_summary"]["values"]) == 7

    # 3. Assigned tailor reviews request and sends formal quotation
    client.force_authenticate(user=tailor_user)
    tailor_get = client.get(f"/api/v1/orders/{order_id}/")
    assert tailor_get.status_code == 200
    assert tailor_get.data["measurement_profile_summary"] is not None

    quote_resp = client.post(
        f"/api/v1/orders/{order_id}/quote/",
        {
            "quoted_amount_inr": "1450.00",
            "estimated_due_date": target_date,
            "quotation_notes": "Includes pure silk lining and antique zari border finishing",
        },
        format="json",
    )
    assert quote_resp.status_code == 200, quote_resp.data
    assert quote_resp.data["status"] == OrderStatus.QUOTATION_SENT
    assert quote_resp.data["quoted_amount_inr"] == "1450.00"

    # 4. Customer approves quotation -> Tailor starts stitching
    client.force_authenticate(user=customer)
    approve_resp = client.post(
        f"/api/v1/orders/{order_id}/respond-quotation/",
        {"decision": "approve"},
        format="json",
    )
    assert approve_resp.status_code == 200, approve_resp.data
    assert approve_resp.data["status"] == OrderStatus.CUSTOMER_APPROVED

    client.force_authenticate(user=tailor_user)
    accept_resp = client.post(
        f"/api/v1/orders/{order_id}/transition/",
        {"to_status": OrderStatus.ACCEPTED},
        format="json",
    )
    assert accept_resp.status_code == 200
    assert accept_resp.data["status"] == OrderStatus.ACCEPTED
