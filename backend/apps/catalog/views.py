from decimal import Decimal
from django.db import transaction
from rest_framework import generics, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from apps.accounts.models import BoutiqueProfile, TailorProfile, VerificationStatus
from apps.accounts.permissions import IsBoutique, IsCustomer, IsTailor
from .models import Cart, CartItem, Product, ProductVariant, ServiceCategory, TailorService, Wishlist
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

FREE_DELIVERY_THRESHOLD_INR = Decimal("999.00")
STANDARD_DELIVERY_FEE_INR = Decimal("40.00")


def _compute_cart_summary(cart: Cart) -> dict:
    items = (
        CartItem.objects.filter(cart=cart)
        .select_related("product", "product__boutique", "variant")
        .prefetch_related("product__images", "product__variants")
        .order_by("-created_at")
    )
    subtotal = Decimal("0.00")
    item_count = 0
    stock_issues = []

    for ci in items:
        if not ci.product or not ci.product.is_active:
            stock_issues.append({"cart_item_id": str(ci.id), "reason": "Product is no longer available."})
            continue
        unit_price = (
            ci.variant.price_override_inr
            if ci.variant and ci.variant.price_override_inr is not None
            else ci.product.price_inr
        )
        if ci.variant:
            if not ci.variant.is_active or ci.variant.stock_quantity < ci.quantity:
                stock_issues.append(
                    {
                        "cart_item_id": str(ci.id),
                        "product_name": ci.product.name,
                        "available": ci.variant.stock_quantity,
                        "requested": ci.quantity,
                        "reason": f"Only {ci.variant.stock_quantity} left in stock.",
                    }
                )
        subtotal += unit_price * ci.quantity
        item_count += ci.quantity

    delivery_fee = Decimal("0.00") if (subtotal == 0 or subtotal >= FREE_DELIVERY_THRESHOLD_INR) else STANDARD_DELIVERY_FEE_INR
    total = subtotal + delivery_fee
    return {
        "items": CartItemSerializer(items, many=True).data,
        "item_count": item_count,
        "subtotal_inr": str(subtotal.quantize(Decimal("0.01"))),
        "delivery_fee_inr": str(delivery_fee.quantize(Decimal("0.01"))),
        "free_delivery_threshold_inr": str(FREE_DELIVERY_THRESHOLD_INR),
        "total_inr": str(total.quantize(Decimal("0.01"))),
        "stock_issues": stock_issues,
    }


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

    @action(detail=True, methods=["post"], url_path="update-stock")
    def update_stock(self, request, pk=None):
        product = self.get_object()
        variant_id = request.data.get("variant_id")
        try:
            stock_quantity = int(request.data.get("stock_quantity", -1))
        except (TypeError, ValueError):
            stock_quantity = -1
        if stock_quantity < 0:
            return Response({"detail": "stock_quantity must be zero or greater."}, status=status.HTTP_400_BAD_REQUEST)
        variant = product.variants.filter(id=variant_id).first() if variant_id else product.variants.first()
        if not variant:
            return Response({"detail": "Product variant not found."}, status=status.HTTP_404_NOT_FOUND)
        variant.stock_quantity = stock_quantity
        variant.save(update_fields=["stock_quantity", "updated_at"])
        return Response(BoutiqueProductManageSerializer(product, context={"request": request}).data)


class WishlistViewSet(viewsets.ModelViewSet):
    serializer_class = WishlistSerializer
    permission_classes = [permissions.IsAuthenticated, IsCustomer]

    def get_queryset(self):
        return (
            Wishlist.objects.filter(user=self.request.user)
            .select_related("product", "product__boutique", "product__category")
            .prefetch_related("product__images", "product__variants")
            .order_by("-created_at")
        )

    def create(self, request, *args, **kwargs):
        product_id = request.data.get("product")
        existing = Wishlist.objects.filter(user=request.user, product_id=product_id).first()
        if existing:
            return Response(WishlistSerializer(existing).data, status=status.HTTP_200_OK)
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(user=request.user)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=["post"], url_path="toggle")
    def toggle(self, request):
        product_id = request.data.get("product")
        product = Product.objects.filter(id=product_id, is_active=True).first()
        if not product:
            return Response({"detail": "Product not found."}, status=status.HTTP_404_NOT_FOUND)
        existing = Wishlist.objects.filter(user=request.user, product=product).first()
        if existing:
            existing.delete()
            return Response({"wishlisted": False, "product": str(product.id)})
        item = Wishlist.objects.create(user=request.user, product=product)
        return Response({"wishlisted": True, "product": str(product.id), "item": WishlistSerializer(item).data})

    @action(detail=False, methods=["post"], url_path="sync")
    def sync(self, request):
        product_ids = request.data.get("product_ids") or []
        for pid in product_ids[:50]:
            product = Product.objects.filter(id=pid, is_active=True).first()
            if product:
                Wishlist.objects.get_or_create(user=request.user, product=product)
        return Response({"items": WishlistSerializer(self.get_queryset(), many=True).data})


class CartItemViewSet(viewsets.ModelViewSet):
    serializer_class = CartItemSerializer
    permission_classes = [permissions.IsAuthenticated, IsCustomer]

    def get_queryset(self):
        cart, _ = Cart.objects.get_or_create(user=self.request.user)
        return (
            CartItem.objects.filter(cart=cart)
            .select_related("product", "product__boutique", "variant")
            .prefetch_related("product__images", "product__variants")
            .order_by("-created_at")
        )

    def _validate_product_and_variant(self, product: Product | None, variant: ProductVariant | None, qty: int):
        if not product or not product.is_active:
            raise ValidationError({"product": "Selected product is not available."})
        if variant:
            if variant.product_id != product.id or not variant.is_active:
                raise ValidationError({"variant": "Selected variant does not match this product."})
            if variant.stock_quantity < qty:
                raise ValidationError({"quantity": f"Only {variant.stock_quantity} left in stock for this variant."})
        elif product.variants.filter(is_active=True).exists():
            # Require choosing a variant if product has active variants and none supplied
            raise ValidationError({"variant": "Please select a size and color variant."})

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        cart, _ = Cart.objects.get_or_create(user=request.user)
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        product = serializer.validated_data.get("product")
        variant = serializer.validated_data.get("variant")
        qty = int(serializer.validated_data.get("quantity", 1))

        existing = CartItem.objects.filter(cart=cart, product=product, variant=variant).first()
        merged_qty = (existing.quantity + qty) if existing else qty
        self._validate_product_and_variant(product, variant, merged_qty)

        if existing:
            existing.quantity = merged_qty
            existing.save(update_fields=["quantity", "updated_at"])
            return Response(CartItemSerializer(existing).data, status=status.HTTP_200_OK)

        item = serializer.save(cart=cart)
        return Response(CartItemSerializer(item).data, status=status.HTTP_201_CREATED)

    @transaction.atomic
    def perform_update(self, serializer):
        instance = self.get_object()
        new_qty = int(serializer.validated_data.get("quantity", instance.quantity))
        self._validate_product_and_variant(instance.product, instance.variant, new_qty)
        serializer.save()

    @action(detail=False, methods=["get"], url_path="summary")
    def summary(self, request):
        cart, _ = Cart.objects.get_or_create(user=request.user)
        return Response(_compute_cart_summary(cart))

    @action(detail=False, methods=["post"], url_path="sync")
    @transaction.atomic
    def sync(self, request):
        cart, _ = Cart.objects.get_or_create(user=request.user)
        incoming = request.data.get("items") or []
        for entry in incoming[:50]:
            product = Product.objects.filter(id=entry.get("product"), is_active=True).first()
            if not product:
                continue
            variant_id = entry.get("variant")
            variant = (
                ProductVariant.objects.filter(id=variant_id, product=product, is_active=True).first()
                if variant_id
                else product.variants.filter(is_active=True, stock_quantity__gt=0).first()
            )
            qty = max(1, int(entry.get("quantity", 1)))
            if variant and variant.stock_quantity <= 0:
                continue
            existing = CartItem.objects.filter(cart=cart, product=product, variant=variant).first()
            target_qty = (existing.quantity + qty) if existing else qty
            if variant:
                target_qty = min(target_qty, variant.stock_quantity)
            if target_qty <= 0:
                continue
            if existing:
                existing.quantity = target_qty
                existing.save(update_fields=["quantity", "updated_at"])
            else:
                CartItem.objects.create(cart=cart, product=product, variant=variant, quantity=target_qty)
        return Response(_compute_cart_summary(cart))

    @action(detail=False, methods=["post"], url_path="clear")
    def clear(self, request):
        cart, _ = Cart.objects.get_or_create(user=request.user)
        CartItem.objects.filter(cart=cart).delete()
        return Response(_compute_cart_summary(cart))
