import pytest
from django.urls import reverse
from rest_framework.test import APIClient
from apps.accounts.models import User, UserRole
from apps.measurements.models import MeasurementProfile


@pytest.mark.django_db
def test_health_endpoint():
    client = APIClient()
    res = client.get(reverse("api-health"))
    assert res.status_code == 200
    assert res.json()["service"] == "tejstitch-api"
    assert res.json()["database"]["connected"] is True


@pytest.mark.django_db
def test_register_login_and_me_flow():
    client = APIClient()
    reg = client.post(
        reverse("auth-register"),
        {
            "phone": "+919848011223",
            "full_name": "Sita Devi",
            "password": "StrongPassword@123",
            "role": "customer",
            "preferred_language": "te",
            "city": "Guntur",
        },
        format="json",
    )
    assert reg.status_code == 201
    assert "access" in reg.json()
    assert reg.json()["user"]["role"] == UserRole.CUSTOMER

    login = client.post(
        reverse("auth-login"),
        {"identifier": "+919848011223", "password": "StrongPassword@123"},
        format="json",
    )
    assert login.status_code == 200
    token = login.json()["access"]

    client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
    me = client.get(reverse("auth-me"))
    assert me.status_code == 200
    assert me.json()["full_name"] == "Sita Devi"


@pytest.mark.django_db
def test_cannot_self_register_as_admin():
    client = APIClient()
    res = client.post(
        reverse("auth-register"),
        {
            "phone": "+919848099999",
            "full_name": "Fake Admin",
            "password": "StrongPassword@123",
            "role": "admin",
        },
        format="json",
    )
    assert res.status_code == 400


@pytest.mark.django_db
def test_measurement_profile_strict_privacy():
    u1 = User.objects.create_user(phone="+919848000001", password="StrongPassword@123", full_name="Customer One")
    u2 = User.objects.create_user(phone="+919848000002", password="StrongPassword@123", full_name="Customer Two")
    p1 = MeasurementProfile.objects.create(customer=u1, profile_name="Blouse Fit", garment_type="Blouse")

    client = APIClient()
    client.force_authenticate(user=u2)

    list_res = client.get("/api/v1/measurements/profiles/")
    assert list_res.status_code == 200
    assert list_res.json()["count"] == 0

    detail_res = client.get(f"/api/v1/measurements/profiles/{p1.id}/")
    assert detail_res.status_code == 404
