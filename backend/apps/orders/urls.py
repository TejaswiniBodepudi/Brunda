from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .payment_views import (
    AdminRefundProcessView,
    InitiateRazorpayPaymentView,
    MarkPaymentFailedView,
    PaymentHistoryListView,
    RazorpayWebhookView,
    VerifyRazorpayPaymentView,
)
from .views import BoutiqueCheckoutView, DeliveryAssignmentViewSet, OrderViewSet, RefundListView

router = DefaultRouter()
router.register("deliveries", DeliveryAssignmentViewSet, basename="deliveries")
router.register("", OrderViewSet, basename="orders")

urlpatterns = [
    path("checkout/", BoutiqueCheckoutView.as_view(), name="orders-boutique-checkout"),
    path("payments/", PaymentHistoryListView.as_view(), name="orders-payment-history"),
    path("payments/initiate/", InitiateRazorpayPaymentView.as_view(), name="orders-payment-initiate"),
    path("payments/verify/", VerifyRazorpayPaymentView.as_view(), name="orders-payment-verify"),
    path("payments/mark-failed/", MarkPaymentFailedView.as_view(), name="orders-payment-mark-failed"),
    path("payments/webhook/", RazorpayWebhookView.as_view(), name="orders-payment-webhook"),
    path("refunds/", RefundListView.as_view(), name="orders-refund-list"),
    path("refunds/<uuid:refund_id>/process/", AdminRefundProcessView.as_view(), name="orders-refund-process"),
    path("", include(router.urls)),
]
