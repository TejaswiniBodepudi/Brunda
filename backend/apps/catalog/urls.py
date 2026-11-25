from django.urls import path
from .views import (
    BoutiqueDiscoveryListView,
    ProductListView,
    ServiceCategoryListView,
    TailorDiscoveryListView,
)

urlpatterns = [
    path("categories/", ServiceCategoryListView.as_view(), name="catalog-categories"),
    path("tailors/", TailorDiscoveryListView.as_view(), name="catalog-tailors"),
    path("boutiques/", BoutiqueDiscoveryListView.as_view(), name="catalog-boutiques"),
    path("products/", ProductListView.as_view(), name="catalog-products"),
]
