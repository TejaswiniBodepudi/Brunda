from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from apps.accounts.models import BoutiqueProfile, TailorProfile, User
from apps.core.models import UUIDTimeStampedModel


class ServiceCategory(UUIDTimeStampedModel):
    name = models.CharField(max_length=120)
    name_te = models.CharField(max_length=120, blank=True)
    slug = models.SlugField(max_length=120, unique=True)
    description = models.TextField(blank=True)
    description_te = models.TextField(blank=True)
    icon_name = models.CharField(max_length=60, default="scissors")
    image_url = models.URLField(blank=True)
    base_starting_price_inr = models.DecimalField(max_digits=10, decimal_places=2, default=350)
    sort_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True, db_index=True)

    class Meta:
        ordering = ["sort_order", "name"]
        verbose_name_plural = "Service Categories"

    def __str__(self) -> str:
        return self.name


class TailorService(UUIDTimeStampedModel):
    tailor = models.ForeignKey(TailorProfile, on_delete=models.CASCADE, related_name="services")
    category = models.ForeignKey(ServiceCategory, on_delete=models.PROTECT, related_name="tailor_services")
    title = models.CharField(max_length=150)
    title_te = models.CharField(max_length=150, blank=True)
    description = models.TextField(blank=True)
    price_inr = models.DecimalField(max_digits=10, decimal_places=2)
    estimated_days = models.PositiveSmallIntegerField(default=4)
    is_active = models.BooleanField(default=True)

    class Meta:
        indexes = [
            models.Index(fields=["tailor", "is_active"]),
            models.Index(fields=["category", "is_active"]),
        ]
        unique_together = [("tailor", "category", "title")]

    def __str__(self) -> str:
        return f"{self.tailor.display_name} - {self.title}"


class Product(UUIDTimeStampedModel):
    boutique = models.ForeignKey(BoutiqueProfile, on_delete=models.CASCADE, related_name="products")
    category = models.ForeignKey(ServiceCategory, on_delete=models.PROTECT, related_name="products")
    name = models.CharField(max_length=180)
    name_te = models.CharField(max_length=180, blank=True)
    slug = models.SlugField(max_length=200, unique=True)
    description = models.TextField(blank=True)
    fabric = models.CharField(max_length=120, blank=True)
    craft_style = models.CharField(max_length=120, blank=True)
    regional_tradition = models.CharField(max_length=80, blank=True, db_index=True)
    occasion = models.CharField(max_length=80, blank=True, db_index=True)
    is_handloom_verified = models.BooleanField(default=False)
    price_inr = models.DecimalField(max_digits=10, decimal_places=2)
    compare_at_price_inr = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    ready_to_wear = models.BooleanField(default=True)
    supports_custom_stitch = models.BooleanField(default=False)
    city = models.CharField(max_length=80, default="Guntur", db_index=True)
    is_active = models.BooleanField(default=True, db_index=True)
    rating_avg = models.DecimalField(max_digits=3, decimal_places=2, default=0)
    reviews_count = models.PositiveIntegerField(default=0)

    class Meta:
        indexes = [
            models.Index(fields=["city", "is_active", "category"]),
            models.Index(fields=["is_active", "-created_at"]),
            models.Index(fields=["boutique", "is_active"]),
        ]

    def __str__(self) -> str:
        return self.name


class ProductVariant(UUIDTimeStampedModel):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="variants")
    sku = models.CharField(max_length=80, unique=True)
    size = models.CharField(max_length=30)
    color_name = models.CharField(max_length=50)
    color_hex = models.CharField(max_length=16, default="#641E36")
    price_override_inr = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    stock_quantity = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        unique_together = [("product", "size", "color_name")]


class ProductImage(UUIDTimeStampedModel):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="images")
    image_url = models.URLField()
    alt_text = models.CharField(max_length=180, blank=True)
    is_primary = models.BooleanField(default=False)
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["-is_primary", "sort_order"]


class Cart(UUIDTimeStampedModel):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="cart")

    def __str__(self) -> str:
        return f"Cart ({self.user.phone})"


class CartItem(UUIDTimeStampedModel):
    cart = models.ForeignKey(Cart, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey(Product, on_delete=models.CASCADE, null=True, blank=True)
    variant = models.ForeignKey(ProductVariant, on_delete=models.SET_NULL, null=True, blank=True)
    tailor_service = models.ForeignKey(TailorService, on_delete=models.SET_NULL, null=True, blank=True)
    quantity = models.PositiveIntegerField(default=1)
    custom_notes = models.TextField(blank=True)

    class Meta:
        indexes = [models.Index(fields=["cart"])]


class Wishlist(UUIDTimeStampedModel):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="wishlist_items")
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="wishlisted_by")

    class Meta:
        unique_together = [("user", "product")]


class Coupon(UUIDTimeStampedModel):
    class DiscountType(models.TextChoices):
        PERCENT = "percent", "Percentage"
        FLAT = "flat", "Flat Amount"

    code = models.CharField(max_length=40, unique=True)
    description = models.CharField(max_length=255, blank=True)
    discount_type = models.CharField(max_length=16, choices=DiscountType.choices, default=DiscountType.FLAT)
    discount_value = models.DecimalField(max_digits=10, decimal_places=2)
    min_order_amount_inr = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    max_discount_inr = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    valid_from = models.DateTimeField()
    valid_until = models.DateTimeField()
    usage_limit = models.PositiveIntegerField(null=True, blank=True)
    used_count = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)


class Review(UUIDTimeStampedModel):
    class TargetType(models.TextChoices):
        TAILOR = "tailor", "Tailor"
        BOUTIQUE = "boutique", "Boutique"
        PRODUCT = "product", "Product"

    reviewer = models.ForeignKey(User, on_delete=models.CASCADE, related_name="reviews")
    target_type = models.CharField(max_length=20, choices=TargetType.choices, db_index=True)
    tailor = models.ForeignKey(TailorProfile, on_delete=models.CASCADE, null=True, blank=True, related_name="reviews")
    boutique = models.ForeignKey(
        BoutiqueProfile, on_delete=models.CASCADE, null=True, blank=True, related_name="reviews"
    )
    product = models.ForeignKey(Product, on_delete=models.CASCADE, null=True, blank=True, related_name="reviews")
    rating = models.PositiveSmallIntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)])
    comment = models.TextField(blank=True)
    is_moderated_hidden = models.BooleanField(default=False)

    class Meta:
        indexes = [models.Index(fields=["target_type", "is_moderated_hidden"])]
