import uuid
from decimal import Decimal, InvalidOperation
from django.db import transaction
from django.db.models import Q
from rest_framework import generics, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response
from rest_framework.views import APIView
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


class CatalogPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = "page_size"
    max_page_size = 50


class ServiceCategoryListView(generics.ListAPIView):
    permission_classes = [permissions.AllowAny]
    queryset = ServiceCategory.objects.filter(is_active=True)
    serializer_class = ServiceCategorySerializer


class TailorDiscoveryListView(generics.ListAPIView):
    permission_classes = [permissions.AllowAny]
    serializer_class = TailorDiscoverySerializer
    filterset_fields = ["availability", "verification_status"]
    search_fields = ["display_name", "display_name_te", "service_area", "city", "specialties"]
    ordering_fields = ["rating_avg", "starting_price_inr", "completed_orders_count"]

    def get_queryset(self):
        qs = (
            TailorProfile.objects.filter(verification_status=VerificationStatus.VERIFIED)
            .select_related("user", "shg")
            .prefetch_related("services", "services__category")
            .order_by("-rating_avg", "-completed_orders_count")
        )
        params = self.request.query_params
        city = (params.get("city") or "").strip()
        if city:
            qs = qs.filter(Q(city__icontains=city) | Q(service_area__icontains=city))

        service = (params.get("service") or "").strip()
        if service:
            service_q = Q(services__category__slug=service, services__is_active=True) | Q(
                services__title__icontains=service.replace("-", " "), services__is_active=True
            )
            try:
                uuid.UUID(service)
                service_q |= Q(services__category_id=service, services__is_active=True)
            except ValueError:
                pass
            qs = qs.filter(service_q)

        min_rating = (params.get("min_rating") or "").strip()
        if min_rating:
            try:
                qs = qs.filter(rating_avg__gte=Decimal(min_rating))
            except InvalidOperation:
                pass

        max_price = (params.get("max_price") or "").strip()
        if max_price:
            try:
                qs = qs.filter(starting_price_inr__lte=Decimal(max_price))
            except InvalidOperation:
                pass

        return qs.distinct()


class BoutiqueDiscoveryListView(generics.ListAPIView):
    permission_classes = [permissions.AllowAny]
    serializer_class = BoutiqueDiscoverySerializer
    filterset_fields = ["verification_status"]
    search_fields = ["business_name", "business_name_te", "city", "state", "address_line", "description"]
    ordering_fields = ["rating_avg", "reviews_count", "created_at"]

    def get_queryset(self):
        qs = BoutiqueProfile.objects.filter(verification_status=VerificationStatus.VERIFIED).order_by("-rating_avg")
        city = (self.request.query_params.get("city") or "").strip()
        if city:
            qs = qs.filter(Q(city__icontains=city) | Q(address_line__icontains=city))
        state = (self.request.query_params.get("state") or "").strip()
        if state:
            qs = qs.filter(state__icontains=state)
        return qs


class BoutiqueDetailView(generics.RetrieveAPIView):
    permission_classes = [permissions.AllowAny]
    serializer_class = BoutiqueDiscoverySerializer
    queryset = BoutiqueProfile.objects.filter(verification_status=VerificationStatus.VERIFIED)


NAMED_REGIONAL_TRADITIONS = {
    "mangalagiri",
    "uppada",
    "gadwal",
    "venkatagiri",
    "kalamkari",
    "ikat",
    "banarasi",
    "kanchipuram",
    "chikankari",
}


class ProductListView(generics.ListAPIView):
    permission_classes = [permissions.AllowAny]
    serializer_class = ProductSerializer
    pagination_class = CatalogPagination
    filterset_fields = ["ready_to_wear", "supports_custom_stitch"]
    search_fields = ["name", "name_te", "fabric", "craft_style", "regional_tradition", "occasion", "description"]
    ordering_fields = ["price_inr", "rating_avg", "reviews_count", "created_at"]

    def get_queryset(self):
        ordering = (self.request.query_params.get("ordering") or "").strip()
        if ordering == "relevance":
            base_qs = (
                Product.objects.filter(is_active=True)
                .select_related("boutique", "category")
                .prefetch_related("variants", "images")
                .order_by("-reviews_count", "-rating_avg", "-created_at")
            )
        else:
            base_qs = (
                Product.objects.filter(is_active=True)
                .select_related("boutique", "category")
                .prefetch_related("variants", "images")
                .order_by("-created_at")
            )
        qs = base_qs
        params = self.request.query_params

        category = (params.get("category") or "").strip()
        if category:
            qs = qs.filter(category_id=category)

        category_slug = (params.get("category_slug") or "").strip()
        if category_slug:
            qs = qs.filter(category__slug=category_slug)

        boutique_id = (params.get("boutique") or "").strip()
        if boutique_id:
            qs = qs.filter(boutique_id=boutique_id)

        city = (params.get("city") or "").strip()
        if city:
            qs = qs.filter(Q(city__icontains=city) | Q(boutique__city__icontains=city) | Q(boutique__address_line__icontains=city))

        tradition = (params.get("regional_tradition") or "").strip()
        if tradition:
            low = tradition.lower()
            if low in {"other", "other regional textiles", "other regional"}:
                q_exclude = Q()
                for named in NAMED_REGIONAL_TRADITIONS:
                    q_exclude |= Q(regional_tradition__icontains=named)
                qs = qs.filter(~Q(regional_tradition="")).exclude(q_exclude)
            else:
                qs = qs.filter(
                    Q(regional_tradition__icontains=tradition)
                    | Q(fabric__icontains=tradition)
                    | Q(name__icontains=tradition)
                )

        fabric = (params.get("fabric") or "").strip()
        if fabric:
            qs = qs.filter(Q(fabric__icontains=fabric) | Q(craft_style__icontains=fabric))

        occasion = (params.get("occasion") or "").strip()
        if occasion:
            qs = qs.filter(occasion__icontains=occasion)

        color = (params.get("color") or "").strip()
        if color:
            qs = qs.filter(variants__color_name__icontains=color, variants__is_active=True)

        size = (params.get("size") or "").strip()
        if size:
            qs = qs.filter(variants__size__iexact=size, variants__is_active=True)

        in_stock = (params.get("in_stock") or "").strip().lower()
        if in_stock in {"true", "1", "yes"}:
            qs = qs.filter(variants__is_active=True, variants__stock_quantity__gt=0)
        elif in_stock in {"false", "0", "no"}:
            qs = qs.exclude(variants__is_active=True, variants__stock_quantity__gt=0)

        min_price = (params.get("min_price") or "").strip()
        if min_price:
            try:
                qs = qs.filter(price_inr__gte=Decimal(min_price))
            except InvalidOperation:
                pass

        max_price = (params.get("max_price") or "").strip()
        if max_price:
            try:
                qs = qs.filter(price_inr__lte=Decimal(max_price))
            except InvalidOperation:
                pass

        return qs.distinct()


class ProductDetailView(generics.RetrieveAPIView):
    permission_classes = [permissions.AllowAny]
    serializer_class = ProductSerializer

    def get_queryset(self):
        return (
            Product.objects.filter(is_active=True)
            .select_related("boutique", "category")
            .prefetch_related("variants", "images")
        )


class CatalogFacetsView(APIView):
    """Returns genuine distinct filter values aggregated strictly from active database products."""

    permission_classes = [permissions.AllowAny]

    def get(self, request):
        active_products = Product.objects.filter(is_active=True)
        active_variants = ProductVariant.objects.filter(product__is_active=True, is_active=True)

        fabrics = sorted({f.strip() for f in active_products.values_list("fabric", flat=True) if f and f.strip()})
        occasions = sorted({o.strip() for o in active_products.values_list("occasion", flat=True) if o and o.strip()})
        cities = sorted({c.strip() for c in active_products.values_list("city", flat=True) if c and c.strip()})
        traditions = sorted(
            {t.strip() for t in active_products.values_list("regional_tradition", flat=True) if t and t.strip()}
        )
        sizes = sorted({s.strip() for s in active_variants.values_list("size", flat=True) if s and s.strip()})

        color_map: dict[str, str] = {}
        for cname, chex in active_variants.values_list("color_name", "color_hex"):
            if cname and cname.strip() and cname.strip() not in color_map:
                color_map[cname.strip()] = chex or "#641E36"

        prices = list(active_products.values_list("price_inr", flat=True))
        return Response(
            {
                "fabrics": fabrics,
                "occasions": occasions,
                "cities": cities,
                "traditions": traditions,
                "sizes": sizes,
                "colors": [{"name": k, "hex": v} for k, v in sorted(color_map.items())],
                "min_price_inr": str(min(prices)) if prices else "0",
                "max_price_inr": str(max(prices)) if prices else "0",
            }
        )


class CatalogSearchSuggestionsView(APIView):
    """Lightweight real DB autocomplete suggestions across products, categories, weaves, tailors & boutiques."""

    permission_classes = [permissions.AllowAny]

    def get(self, request):
        q = (request.query_params.get("q") or "").strip()
        if len(q) < 2:
            return Response({"suggestions": []})

        suggestions = []
        seen = set()

        for prod in Product.objects.filter(
            Q(is_active=True) & (Q(name__icontains=q) | Q(name_te__icontains=q) | Q(fabric__icontains=q) | Q(regional_tradition__icontains=q))
        )[:5]:
            key = ("product", str(prod.id))
            if key not in seen:
                seen.add(key)
                suggestions.append(
                    {
                        "type": "product",
                        "id": str(prod.id),
                        "label": prod.name,
                        "label_te": prod.name_te or prod.name,
                        "sub": f"₹{prod.price_inr} • {prod.city}",
                        "href": f"/boutique/{prod.id}",
                    }
                )

        for cat in ServiceCategory.objects.filter(
            Q(is_active=True) & (Q(name__icontains=q) | Q(name_te__icontains=q))
        )[:3]:
            key = ("category", str(cat.id))
            if key not in seen:
                seen.add(key)
                suggestions.append(
                    {
                        "type": "category",
                        "id": str(cat.id),
                        "label": cat.name,
                        "label_te": cat.name_te or cat.name,
                        "sub": "Category",
                        "href": f"/boutique?category={cat.id}",
                    }
                )

        for tlr in TailorProfile.objects.filter(
            Q(verification_status=VerificationStatus.VERIFIED)
            & (Q(display_name__icontains=q) | Q(display_name_te__icontains=q) | Q(service_area__icontains=q))
        )[:3]:
            key = ("tailor", str(tlr.id))
            if key not in seen:
                seen.add(key)
                suggestions.append(
                    {
                        "type": "tailor",
                        "id": str(tlr.id),
                        "label": tlr.display_name,
                        "label_te": tlr.display_name_te or tlr.display_name,
                        "sub": f"{tlr.service_area}, {tlr.city}",
                        "href": f"/tailors/{tlr.id}",
                    }
                )

        for btq in BoutiqueProfile.objects.filter(
            Q(verification_status=VerificationStatus.VERIFIED)
            & (Q(business_name__icontains=q) | Q(business_name_te__icontains=q) | Q(city__icontains=q))
        )[:2]:
            key = ("boutique", str(btq.id))
            if key not in seen:
                seen.add(key)
                suggestions.append(
                    {
                        "type": "boutique",
                        "id": str(btq.id),
                        "label": btq.business_name,
                        "label_te": btq.business_name_te or btq.business_name,
                        "sub": btq.city,
                        "href": f"/boutique?boutique={btq.id}",
                    }
                )

        return Response({"suggestions": suggestions[:10]})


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
