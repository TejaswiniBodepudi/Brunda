from rest_framework import generics, permissions
from apps.accounts.models import BoutiqueProfile, TailorProfile, VerificationStatus
from .models import Product, ServiceCategory
from .serializers import (
    BoutiqueDiscoverySerializer,
    ProductSerializer,
    ServiceCategorySerializer,
    TailorDiscoverySerializer,
)


class ServiceCategoryListView(generics.ListAPIView):
    permission_classes = [permissions.AllowAny]
    queryset = ServiceCategory.objects.filter(is_active=True)
    serializer_class = ServiceCategorySerializer


class TailorDiscoveryListView(generics.ListAPIView):
    permission_classes = [permissions.AllowAny]
    serializer_class = TailorDiscoverySerializer
    filterset_fields = ["city", "availability", "verification_status"]
    search_fields = ["display_name", "display_name_te", "service_area", "city", "specialties"]
    ordering_fields = ["rating_avg", "starting_price_inr", "completed_orders_count"]

    def get_queryset(self):
        return (
            TailorProfile.objects.filter(verification_status=VerificationStatus.VERIFIED)
            .select_related("user", "shg")
            .prefetch_related("services", "services__category")
            .order_by("-rating_avg", "-completed_orders_count")
        )


class BoutiqueDiscoveryListView(generics.ListAPIView):
    permission_classes = [permissions.AllowAny]
    serializer_class = BoutiqueDiscoverySerializer
    filterset_fields = ["city", "verification_status"]
    search_fields = ["business_name", "business_name_te", "city", "description"]

    def get_queryset(self):
        return BoutiqueProfile.objects.filter(verification_status=VerificationStatus.VERIFIED).order_by(
            "-rating_avg"
        )


class ProductListView(generics.ListAPIView):
    permission_classes = [permissions.AllowAny]
    serializer_class = ProductSerializer
    filterset_fields = ["city", "category", "ready_to_wear", "supports_custom_stitch"]
    search_fields = ["name", "name_te", "fabric", "craft_style", "description"]
    ordering_fields = ["price_inr", "rating_avg", "created_at"]

    def get_queryset(self):
        return (
            Product.objects.filter(is_active=True)
            .select_related("boutique", "category")
            .prefetch_related("variants", "images")
            .order_by("-created_at")
        )
