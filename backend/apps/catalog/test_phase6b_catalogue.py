import pytest
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient
from apps.accounts.models import BoutiqueProfile, User, UserRole, VerificationStatus
from apps.catalog.models import Product, ProductImage, ProductVariant, ServiceCategory


@pytest.fixture
def catalogue_fixture(db):
    cat_kurti = ServiceCategory.objects.create(
        name="Kurtis", name_te="కుర్తీలు", slug="kurtis", sort_order=1, is_active=True
    )
    cat_saree = ServiceCategory.objects.create(
        name="Sarees", name_te="చీరలు", slug="sarees", sort_order=2, is_active=True
    )

    u_b1 = User.objects.create_user(phone="+919700001001", password="Password@123", role=UserRole.BOUTIQUE, full_name="Owner One", city="Guntur")
    b1 = BoutiqueProfile.objects.create(
        user=u_b1,
        business_name="Guntur Handloom House",
        slug="guntur-handloom-house",
        city="Guntur",
        state="Andhra Pradesh",
        address_line="Brodipet 4th Line, Guntur",
        verification_status=VerificationStatus.VERIFIED,
    )

    u_b2 = User.objects.create_user(phone="+919700001002", password="Password@123", role=UserRole.BOUTIQUE, full_name="Owner Two", city="Vijayawada")
    b2 = BoutiqueProfile.objects.create(
        user=u_b2,
        business_name="Krishna Silk Looms",
        slug="krishna-silk-looms",
        city="Vijayawada",
        state="Andhra Pradesh",
        address_line="MG Road, Vijayawada",
        verification_status=VerificationStatus.VERIFIED,
    )

    p1 = Product.objects.create(
        boutique=b1,
        category=cat_kurti,
        name="Mangalagiri Cotton Straight Kurti",
        slug="mangalagiri-kurti-test",
        fabric="Mangalagiri Cotton",
        craft_style="Nizam Zari",
        regional_tradition="Mangalagiri",
        occasion="Daily & Office",
        is_handloom_verified=True,
        price_inr="1450.00",
        ready_to_wear=True,
        supports_custom_stitch=True,
        city="Guntur",
        rating_avg="4.80",
        reviews_count=22,
    )
    ProductVariant.objects.create(product=p1, sku="TEST-MGL-M", size="M", color_name="Deep Wine", color_hex="#641E36", stock_quantity=5)
    ProductImage.objects.create(product=p1, image_url="https://example.com/p1.jpg", is_primary=True)

    p2 = Product.objects.create(
        boutique=b2,
        category=cat_saree,
        name="Uppada Silk Jamdani Saree",
        slug="uppada-saree-test",
        fabric="Pure Uppada Silk",
        craft_style="Jamdani Buti",
        regional_tradition="Uppada",
        occasion="Bridal & Wedding",
        is_handloom_verified=False,
        price_inr="5200.00",
        ready_to_wear=False,
        supports_custom_stitch=False,
        city="Vijayawada",
        rating_avg="4.90",
        reviews_count=8,
    )
    ProductVariant.objects.create(product=p2, sku="TEST-UPP-FS", size="Free Size", color_name="Antique Gold", color_hex="#B68D40", stock_quantity=0)

    p3 = Product.objects.create(
        boutique=b1,
        category=cat_kurti,
        name="Chanderi Embroidered Set",
        slug="chanderi-set-test",
        fabric="Chanderi Silk",
        craft_style="Gota Patti",
        regional_tradition="Other Regional",
        occasion="Festive",
        is_handloom_verified=False,
        price_inr="2400.00",
        ready_to_wear=True,
        supports_custom_stitch=True,
        city="Guntur",
        rating_avg="4.50",
        reviews_count=15,
    )
    ProductVariant.objects.create(product=p3, sku="TEST-CHN-L", size="L", color_name="Emerald Green", color_hex="#1B4D3E", stock_quantity=3)

    customer = User.objects.create_user(phone="+919700001003", password="Password@123", role=UserRole.CUSTOMER, full_name="Test Shopper")
    return {
        "cat_kurti": cat_kurti,
        "cat_saree": cat_saree,
        "b1": b1,
        "b2": b2,
        "u_b1": u_b1,
        "customer": customer,
        "p1": p1,
        "p2": p2,
        "p3": p3,
    }


@pytest.mark.django_db
def test_phase6b_product_filters_and_sorting(catalogue_fixture):
    client = APIClient()
    url = reverse("catalog-products")

    # Category slug filter
    res = client.get(url, {"category_slug": "sarees"})
    assert res.status_code == status.HTTP_200_OK
    assert [item["slug"] for item in res.data["results"]] == ["uppada-saree-test"]

    # Price range filter
    res = client.get(url, {"min_price": "2000", "max_price": "3000"})
    assert [item["slug"] for item in res.data["results"]] == ["chanderi-set-test"]

    # Colour, Size, Occasion & Fabric filters
    assert [i["slug"] for i in client.get(url, {"color": "Deep Wine"}).data["results"]] == ["mangalagiri-kurti-test"]
    assert [i["slug"] for i in client.get(url, {"size": "L"}).data["results"]] == ["chanderi-set-test"]
    assert [i["slug"] for i in client.get(url, {"occasion": "Bridal"}).data["results"]] == ["uppada-saree-test"]
    assert [i["slug"] for i in client.get(url, {"fabric": "Uppada Silk"}).data["results"]] == ["uppada-saree-test"]

    # Boutique & City & Availability (in_stock=true excludes p2 stock_quantity=0)
    assert len(client.get(url, {"boutique": str(catalogue_fixture["b1"].id)}).data["results"]) == 2
    assert [i["slug"] for i in client.get(url, {"city": "Vijayawada"}).data["results"]] == ["uppada-saree-test"]
    in_stock_slugs = {i["slug"] for i in client.get(url, {"in_stock": "true"}).data["results"]}
    assert in_stock_slugs == {"mangalagiri-kurti-test", "chanderi-set-test"}

    # Regional tradition including "other"
    assert [i["slug"] for i in client.get(url, {"regional_tradition": "Mangalagiri"}).data["results"]] == ["mangalagiri-kurti-test"]
    assert [i["slug"] for i in client.get(url, {"regional_tradition": "other"}).data["results"]] == ["chanderi-set-test"]

    # Ordering by popularity (-reviews_count) and price ascending
    pop_slugs = [i["slug"] for i in client.get(url, {"ordering": "-reviews_count"}).data["results"]]
    assert pop_slugs == ["mangalagiri-kurti-test", "chanderi-set-test", "uppada-saree-test"]
    price_asc = [i["slug"] for i in client.get(url, {"ordering": "price_inr"}).data["results"]]
    assert price_asc == ["mangalagiri-kurti-test", "chanderi-set-test", "uppada-saree-test"]


@pytest.mark.django_db
def test_phase6b_detail_facets_and_handloom_verification_protection(catalogue_fixture):
    client = APIClient()

    # Detail endpoints
    detail = client.get(reverse("catalog-product-detail", args=[catalogue_fixture["p1"].id]))
    assert detail.status_code == status.HTTP_200_OK
    assert detail.data["is_handloom_verified"] is True
    assert detail.data["boutique_city"] == "Guntur"

    b_detail = client.get(reverse("catalog-boutique-detail", args=[catalogue_fixture["b1"].id]))
    assert b_detail.status_code == status.HTTP_200_OK
    assert b_detail.data["business_name"] == "Guntur Handloom House"

    # Facets endpoint derives strictly from real DB records
    facets = client.get(reverse("catalog-facets"))
    assert facets.status_code == status.HTTP_200_OK
    assert "Mangalagiri Cotton" in facets.data["fabrics"]
    assert "Daily & Office" in facets.data["occasions"]
    assert "Guntur" in facets.data["cities"]
    assert "M" in facets.data["sizes"]

    # Seller cannot self-verify is_handloom_verified via BoutiqueProductManageViewSet
    client.force_authenticate(user=catalogue_fixture["u_b1"])
    create_res = client.post(
        reverse("boutique-products-list"),
        {
            "category": str(catalogue_fixture["cat_kurti"].id),
            "name": "Gadwal Cotton Top",
            "fabric": "Gadwal Cotton",
            "regional_tradition": "Gadwal",
            "occasion": "Festive",
            "is_handloom_verified": True,
            "price_inr": "1800.00",
            "variants": [{"size": "M", "color_name": "Maroon", "color_hex": "#641E36", "stock_quantity": 4}],
        },
        format="json",
    )
    assert create_res.status_code == status.HTTP_201_CREATED
    assert create_res.data["is_handloom_verified"] is False
    assert create_res.data["regional_tradition"] == "Gadwal"
    assert create_res.data["occasion"] == "Festive"

    # Customer cannot create boutique products
    client.force_authenticate(user=catalogue_fixture["customer"])
    forb = client.post(reverse("boutique-products-list"), {"name": "Fake"}, format="json")
    assert forb.status_code == status.HTTP_403_FORBIDDEN
