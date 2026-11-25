from rest_framework import serializers
from apps.accounts.serializers import BoutiquePublicSerializer, TailorPublicSerializer
from .models import Product, ProductImage, ProductVariant, ServiceCategory, TailorService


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
    category_name = serializers.CharField(source="category.name", read_only=True)
    variants = ProductVariantSerializer(many=True, read_only=True)
    images = ProductImageSerializer(many=True, read_only=True)

    class Meta:
        model = Product
        fields = [
            "id",
            "boutique",
            "boutique_name",
            "category",
            "category_name",
            "name",
            "name_te",
            "slug",
            "description",
            "fabric",
            "craft_style",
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


class BoutiqueDiscoverySerializer(BoutiquePublicSerializer):
    pass
