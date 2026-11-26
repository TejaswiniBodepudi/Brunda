from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import (
    BoutiqueDetailView,
    BoutiqueDiscoveryListView,
    BoutiqueProductManageViewSet,
    CartItemViewSet,
    CatalogFacetsView,
    CatalogSearchSuggestionsView,
    ProductDetailView,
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
    path("boutiques/<uuid:pk>/", BoutiqueDetailView.as_view(), name="catalog-boutique-detail"),
    path("products/", ProductListView.as_view(), name="catalog-products"),
    path("products/<uuid:pk>/", ProductDetailView.as_view(), name="catalog-product-detail"),
    path("facets/", CatalogFacetsView.as_view(), name="catalog-facets"),
    path("suggestions/", CatalogSearchSuggestionsView.as_view(), name="catalog-suggestions"),
    path("", include(router.urls)),
]
