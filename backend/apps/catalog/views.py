from rest_framework import generics, permissions, status, viewsets
from rest_framework.response import Response
from apps.accounts.models import BoutiqueProfile, TailorProfile, VerificationStatus
from apps.accounts.permissions import IsBoutique, IsCustomer, IsTailor
from .models import Cart, CartItem, Product, ServiceCategory, TailorService, Wishlist
from .serializers import (
    BoutiqueDiscoverySerializer,
    BoutiqueProductManageSerializer,
    CartItemSerializer,
    ProductSerializer,
    ServiceCategorySerializer,
    TailorDiscoverySerializer,
    TailorServiceManageSerializer,
    WishlistSerializer,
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


class TailorServiceManageViewSet(viewsets.ModelViewSet):
    """Tailor-owned stitching service & pricing management."""

    serializer_class = TailorServiceManageSerializer
    permission_classes = [permissions.IsAuthenticated, IsTailor]

    def get_queryset(self):
        return (
            TailorService.objects.filter(tailor=self.request.user.tailor_profile)
            .select_related("category")
            .order_by("-created_at")
        )

    def perform_create(self, serializer):
        serializer.save(tailor=self.request.user.tailor_profile)


class BoutiqueProductManageViewSet(viewsets.ModelViewSet):
    """Boutique-owned product & variant inventory management."""

    serializer_class = BoutiqueProductManageSerializer
    permission_classes = [permissions.IsAuthenticated, IsBoutique]

    def get_queryset(self):
        return (
            Product.objects.filter(boutique=self.request.user.boutique_profile)
            .select_related("category")
            .prefetch_related("variants", "images")
            .order_by("-created_at")
        )


class WishlistViewSet(viewsets.ModelViewSet):
    serializer_class = WishlistSerializer
    permission_classes = [permissions.IsAuthenticated, IsCustomer]

    def get_queryset(self):
        return Wishlist.objects.filter(user=self.request.user).select_related("product").order_by("-created_at")

    def create(self, request, *args, **kwargs):
        product_id = request.data.get("product")
        existing = Wishlist.objects.filter(user=request.user, product_id=product_id).first()
        if existing:
            return Response(WishlistSerializer(existing).data, status=status.HTTP_200_OK)
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(user=request.user)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class CartItemViewSet(viewsets.ModelViewSet):
    serializer_class = CartItemSerializer
    permission_classes = [permissions.IsAuthenticated, IsCustomer]

    def get_queryset(self):
        cart, _ = Cart.objects.get_or_create(user=self.request.user)
        return CartItem.objects.filter(cart=cart).select_related("product", "variant").order_by("-created_at")

    def perform_create(self, serializer):
        cart, _ = Cart.objects.get_or_create(user=self.request.user)
        variant = serializer.validated_data.get("variant")
        qty = serializer.validated_data.get("quantity", 1)
        if variant and variant.stock_quantity < qty:
            from rest_framework.exceptions import ValidationError

            raise ValidationError({"quantity": f"Only {variant.stock_quantity} left in stock for this variant."})
        serializer.save(cart=cart)
