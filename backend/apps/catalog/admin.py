from django.contrib import admin
from .models import (
    Cart,
    CartItem,
    Coupon,
    Product,
    ProductImage,
    ProductVariant,
    Review,
    ServiceCategory,
    TailorService,
    Wishlist,
)

admin.site.register(ServiceCategory)
admin.site.register(TailorService)
admin.site.register(Product)
admin.site.register(ProductVariant)
admin.site.register(ProductImage)
admin.site.register(Cart)
admin.site.register(CartItem)
admin.site.register(Wishlist)
admin.site.register(Coupon)
admin.site.register(Review)
