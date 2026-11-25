from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import (
    BoutiqueDiscoveryListView,
    BoutiqueProductManageViewSet,
    CartItemViewSet,
    ProductListView,
    ServiceCategoryListView,
    TailorDiscoveryListView,
    TailorServiceManageViewSet,
    WishlistViewSet,
)

router = DefaultRouter()
router.register("tailor-services", TailorServiceManageViewSet, basename="tailor-services")
router.register("boutique-products", BoutiqueProductManageViewSet, basename="boutique-products")
router.register("wishlist", WishlistViewSet, basename="wishlist")
router.register("cart", CartItemViewSet, basename="cart")

urlpatterns = [
    path("categories/", ServiceCategoryListView.as_view(), name="catalog-categories"),
    path("tailors/", TailorDiscoveryListView.as_view(), name="catalog-tailors"),
    path("boutiques/", BoutiqueDiscoveryListView.as_view(), name="catalog-boutiques"),
    path("products/", ProductListView.as_view(), name="catalog-products"),
    path("", include(router.urls)),
]
