import pytest
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient

from apps.accounts.models import (
    BoutiqueProfile,
    TailorProfile,
    User,
    UserRole,
    VerificationStatus,
)
from apps.catalog.models import Product, ServiceCategory, TailorService


@pytest.mark.django_db
def test_phase6d_pagination_suggestions_and_tailor_filters():
    client = APIClient()

    cat_saree = ServiceCategory.objects.create(
        name="Sarees", name_te="చీరలు", slug="sarees", sort_order=1, is_active=True
    )
    cat_blouse = ServiceCategory.objects.create(
        name="Blouses", name_te="బ్లౌజులు", slug="saree-blouse", sort_order=2, is_active=True
    )

    u_b = User.objects.create_user(
        phone="+919711000001", password="Password@123", role=UserRole.BOUTIQUE, full_name="Owner", city="Guntur"
    )
    btq = BoutiqueProfile.objects.create(
        user=u_b,
        business_name="Amaravati Silks",
        slug="amaravati-silks-test",
        city="Guntur",
        verification_status=VerificationStatus.VERIFIED,
    )

    for idx in range(5):
        Product.objects.create(
            boutique=btq,
            category=cat_saree if idx % 2 == 0 else cat_blouse,
            name=f"Mangalagiri Silk Item {idx}",
            name_te=f"మంగళగిరి వస్త్రం {idx}",
            slug=f"mgl-item-{idx}",
            fabric="Mangalagiri Silk",
            regional_tradition="Mangalagiri",
            price_inr=str(900 + idx * 200),
            reviews_count=idx * 5,
            rating_avg="4.80",
            city="Guntur",
            is_active=True,
        )

    # 1. Pagination support (page_size=2)
    prod_url = reverse("catalog-products")
    res_p1 = client.get(prod_url, {"page_size": 2, "ordering": "relevance"})
    assert res_p1.status_code == status.HTTP_200_OK
    assert res_p1.data["count"] == 5
    assert len(res_p1.data["results"]) == 2
    assert res_p1.data["next"] is not None
    # Highest reviews_count first on relevance
    assert res_p1.data["results"][0]["slug"] == "mgl-item-4"

    res_p3 = client.get(prod_url, {"page_size": 2, "page": 3, "ordering": "relevance"})
    assert res_p3.status_code == status.HTTP_200_OK
    assert len(res_p3.data["results"]) == 1

    # 2. Search suggestions endpoint
    sugg_url = reverse("catalog-suggestions")
    res_sugg = client.get(sugg_url, {"q": "Mangalagiri"})
    assert res_sugg.status_code == status.HTTP_200_OK
    assert len(res_sugg.data["suggestions"]) >= 1

    # 3. Tailor server-side filtering (city/service/max_price/min_rating)
    u_t1 = User.objects.create_user(
        phone="+919711000010", password="Password@123", role=UserRole.TAILOR, full_name="Guntur Tailor", city="Guntur"
    )
    t1 = TailorProfile.objects.create(
        user=u_t1,
        display_name="Sita Blouse Craft",
        city="Guntur",
        service_area="Brodipet",
        starting_price_inr="450.00",
        rating_avg="4.90",
        verification_status=VerificationStatus.VERIFIED,
    )
    TailorService.objects.create(
        tailor=t1, category=cat_blouse, title="Maggam Blouse", price_inr="450.00", estimated_days=4, is_active=True
    )

    u_t2 = User.objects.create_user(
        phone="+919711000011", password="Password@123", role=UserRole.TAILOR, full_name="Other Tailor", city="Vijayawada"
    )
    t2 = TailorProfile.objects.create(
        user=u_t2,
        display_name="Vijayawada Tailors",
        city="Vijayawada",
        service_area="Benz Circle",
        starting_price_inr="950.00",
        rating_avg="4.20",
        verification_status=VerificationStatus.VERIFIED,
    )
    TailorService.objects.create(
        tailor=t2, category=cat_saree, title="Saree Fall Pico", price_inr="950.00", estimated_days=2, is_active=True
    )

    tlr_url = reverse("catalog-tailors")
    res_tlr = client.get(tlr_url, {"city": "Brodipet", "service": "saree-blouse", "max_price": "500", "min_rating": "4.5"})
    assert res_tlr.status_code == status.HTTP_200_OK
    assert [item["display_name"] for item in res_tlr.data["results"]] == ["Sita Blouse Craft"]
