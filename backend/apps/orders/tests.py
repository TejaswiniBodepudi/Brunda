import pytest
from rest_framework.test import APIClient
from apps.accounts.models import User, UserRole
from apps.orders.models import OrderStatus


@pytest.mark.django_db
def test_order_creation_and_invalid_transition_rejected():
    customer = User.objects.create_user(
        phone="+919848000010", password="StrongPassword@123", full_name="Ananya", role=UserRole.CUSTOMER
    )
    other_customer = User.objects.create_user(
        phone="+919848000011", password="StrongPassword@123", full_name="Other", role=UserRole.CUSTOMER
    )

    client = APIClient()
    client.force_authenticate(user=customer)

    create_res = client.post(
        "/api/v1/orders/",
        {
            "order_type": "custom_stitching",
            "city": "Guntur",
            "delivery_fee_inr": "40.00",
            "items": [
                {
                    "item_title": "Lining Saree Blouse",
                    "quantity": 1,
                    "unit_price_inr": "500.00",
                }
            ],
        },
        format="json",
    )
    assert create_res.status_code == 201
    order_id = create_res.json()["id"]
    assert create_res.json()["total_inr"] == "540.00"

    # Invalid direct jump from 'placed' to 'delivered' must be rejected
    bad_transition = client.post(
        f"/api/v1/orders/{order_id}/transition/",
        {"to_status": OrderStatus.DELIVERED},
        format="json",
    )
    assert bad_transition.status_code == 400

    # Other customer cannot view this order
    client.force_authenticate(user=other_customer)
    other_get = client.get(f"/api/v1/orders/{order_id}/")
    assert other_get.status_code == 404
