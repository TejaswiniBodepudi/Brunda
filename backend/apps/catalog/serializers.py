import uuid
from django.db import transaction
from django.utils.text import slugify
from rest_framework import serializers
from apps.accounts.serializers import BoutiquePublicSerializer, TailorPublicSerializer
from .models import (
    CartItem,
    Product,
    ProductImage,
    ProductVariant,
    ServiceCategory,
    TailorService,
    Wishlist,
)


class ServiceCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = ServiceCategory
        fields = [
            "id",
            "name",
            "name_te",
            "slug",
            "description",
            "description_te",
            "icon_name",
            "image_url",
            "base_starting_price_inr",
        ]


class TailorServiceSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)
    category_name_te = serializers.CharField(source="category.name_te", read_only=True)

    class Meta:
        model = TailorService
        fields = [
            "id",
            "category",
            "category_name",
            "category_name_te",
            "title",
            "title_te",
            "description",
            "price_inr",
            "estimated_days",
        ]


class TailorDiscoverySerializer(TailorPublicSerializer):
    services = TailorServiceSerializer(many=True, read_only=True)

    class Meta(TailorPublicSerializer.Meta):
        fields = TailorPublicSerializer.Meta.fields + ["services"]


class ProductVariantSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductVariant
        fields = ["id", "sku", "size", "color_name", "color_hex", "price_override_inr", "stock_quantity"]


class ProductImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductImage
        fields = ["id", "image_url", "alt_text", "is_primary", "sort_order"]


class ProductSerializer(serializers.ModelSerializer):
    boutique_name = serializers.CharField(source="boutique.business_name", read_only=True)
    boutique_city = serializers.CharField(source="boutique.city", read_only=True)
    boutique_state = serializers.CharField(source="boutique.state", read_only=True)
    boutique_verified = serializers.SerializerMethodField()
    category_name = serializers.CharField(source="category.name", read_only=True)
    category_name_te = serializers.CharField(source="category.name_te", read_only=True)
    category_slug = serializers.CharField(source="category.slug", read_only=True)
    variants = ProductVariantSerializer(many=True, read_only=True)
    images = ProductImageSerializer(many=True, read_only=True)

    class Meta:
        model = Product
        fields = [
            "id",
            "boutique",
            "boutique_name",
            "boutique_city",
            "boutique_state",
            "boutique_verified",
            "category",
            "category_name",
            "category_name_te",
            "category_slug",
            "name",
            "name_te",
            "slug",
            "description",
            "fabric",
            "craft_style",
            "regional_tradition",
            "occasion",
            "is_handloom_verified",
            "price_inr",
            "compare_at_price_inr",
            "ready_to_wear",
            "supports_custom_stitch",
            "city",
            "rating_avg",
            "reviews_count",
            "variants",
            "images",
        ]

    def get_boutique_verified(self, obj: Product) -> bool:
        return obj.boutique.verification_status == "verified"


class BoutiqueDiscoverySerializer(BoutiquePublicSerializer):
    pass


class TailorServiceManageSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)
    category_name_te = serializers.CharField(source="category.name_te", read_only=True)

    class Meta:
        model = TailorService
        fields = [
            "id",
            "category",
            "category_name",
            "category_name_te",
            "title",
            "title_te",
            "description",
            "price_inr",
            "estimated_days",
            "is_active",
        ]

    def validate_price_inr(self, value):
        if value <= 0:
            raise serializers.ValidationError("Price must be greater than zero.")
        return value


class ProductVariantManageSerializer(serializers.ModelSerializer):
    sku = serializers.CharField(max_length=80, required=False, allow_blank=True)

    class Meta:
        model = ProductVariant
        fields = ["id", "sku", "size", "color_name", "color_hex", "price_override_inr", "stock_quantity", "is_active"]
        read_only_fields = ["id"]


class ProductImageManageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductImage
        fields = ["id", "image_url", "alt_text", "is_primary", "sort_order"]
        read_only_fields = ["id"]


class BoutiqueProductManageSerializer(serializers.ModelSerializer):
    variants = ProductVariantManageSerializer(many=True, required=False)
    images = ProductImageManageSerializer(many=True, required=False)
    category_name = serializers.CharField(source="category.name", read_only=True)

    class Meta:
        model = Product
        fields = [
            "id",
            "category",
            "category_name",
            "name",
            "name_te",
            "slug",
            "description",
            "fabric",
            "craft_style",
            "regional_tradition",
            "occasion",
            "is_handloom_verified",
            "price_inr",
            "compare_at_price_inr",
            "ready_to_wear",
            "supports_custom_stitch",
            "city",
            "is_active",
            "variants",
            "images",
            "created_at",
        ]
        read_only_fields = ["id", "slug", "is_handloom_verified", "created_at"]

    def validate_price_inr(self, value):
        if value <= 0:
            raise serializers.ValidationError("Product price must be greater than zero.")
        return value

    @transaction.atomic
    def create(self, validated_data: dict) -> Product:
        variants_data = validated_data.pop("variants", [])
        images_data = validated_data.pop("images", [])
        boutique = self.context["request"].user.boutique_profile
        base_slug = slugify(validated_data["name"]) or "product"
        slug = f"{base_slug}-{uuid.uuid4().hex[:6]}"
        product = Product.objects.create(boutique=boutique, slug=slug, **validated_data)

        for idx, var in enumerate(variants_data):
            sku = var.get("sku") or f"TS-{uuid.uuid4().hex[:8].upper()}-{idx}"
            ProductVariant.objects.create(
                product=product,
                sku=sku,
                size=var["size"],
                color_name=var["color_name"],
                color_hex=var.get("color_hex", "#641E36"),
                price_override_inr=var.get("price_override_inr"),
                stock_quantity=max(0, int(var.get("stock_quantity", 0))),
                is_active=var.get("is_active", True),
            )

        for idx, img in enumerate(images_data):
            ProductImage.objects.create(
                product=product,
                image_url=img["image_url"],
                alt_text=img.get("alt_text") or product.name,
                is_primary=img.get("is_primary", idx == 0),
                sort_order=img.get("sort_order", idx),
            )
        return product

    @transaction.atomic
    def update(self, instance: Product, validated_data: dict) -> Product:
        variants_data = validated_data.pop("variants", None)
        images_data = validated_data.pop("images", None)
        for attr, val in validated_data.items():
            setattr(instance, attr, val)
        instance.save()

        if variants_data is not None:
            instance.variants.all().delete()
            for idx, var in enumerate(variants_data):
                sku = var.get("sku") or f"TS-{uuid.uuid4().hex[:8].upper()}-{idx}"
                ProductVariant.objects.create(
                    product=instance,
                    sku=sku,
                    size=var["size"],
                    color_name=var["color_name"],
                    color_hex=var.get("color_hex", "#641E36"),
                    price_override_inr=var.get("price_override_inr"),
                    stock_quantity=max(0, int(var.get("stock_quantity", 0))),
                    is_active=var.get("is_active", True),
                )

        if images_data is not None:
            instance.images.all().delete()
            for idx, img in enumerate(images_data):
                ProductImage.objects.create(
                    product=instance,
                    image_url=img["image_url"],
                    alt_text=img.get("alt_text") or instance.name,
                    is_primary=img.get("is_primary", idx == 0),
                    sort_order=img.get("sort_order", idx),
                )
        return instance


class WishlistSerializer(serializers.ModelSerializer):
    product_detail = ProductSerializer(source="product", read_only=True)

    class Meta:
        model = Wishlist
        fields = ["id", "product", "product_detail", "created_at"]
        read_only_fields = ["id", "created_at"]


class CartItemSerializer(serializers.ModelSerializer):
    product_detail = ProductSerializer(source="product", read_only=True)
    variant_detail = ProductVariantSerializer(source="variant", read_only=True)

    class Meta:
        model = CartItem
        fields = ["id", "product", "variant", "tailor_service", "quantity", "custom_notes", "product_detail", "variant_detail"]
        read_only_fields = ["id"]

    def validate_quantity(self, value):
        if value < 1:
            raise serializers.ValidationError("Quantity must be at least 1.")
        return value
