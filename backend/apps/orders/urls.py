from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import DeliveryAssignmentViewSet, InitiatePaymentPlaceholderView, OrderViewSet

router = DefaultRouter()
router.register("deliveries", DeliveryAssignmentViewSet, basename="deliveries")
router.register("", OrderViewSet, basename="orders")

urlpatterns = [
    path("payments/initiate/", InitiatePaymentPlaceholderView.as_view(), name="orders-payment-initiate"),
    path("", include(router.urls)),
]
