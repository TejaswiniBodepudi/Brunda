from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import (
    NotificationDeliveryLogViewSet,
    NotificationPreferencesView,
    NotificationViewSet,
    SupportTicketViewSet,
    WhatsAppWebhookView,
    ai_capabilities,
    notification_providers_status,
)

router = DefaultRouter()
router.register("notifications/delivery-logs", NotificationDeliveryLogViewSet, basename="notification-delivery-logs")
router.register("notifications", NotificationViewSet, basename="notifications")
router.register("support/tickets", SupportTicketViewSet, basename="support-tickets")

urlpatterns = [
    path("notifications/preferences/", NotificationPreferencesView.as_view(), name="notification-preferences"),
    path("notifications/providers/", notification_providers_status, name="notification-providers"),
    path("webhooks/whatsapp/", WhatsAppWebhookView.as_view(), name="whatsapp-webhook"),
    path("ai/capabilities/", ai_capabilities, name="ai-capabilities"),
    path("", include(router.urls)),
]
