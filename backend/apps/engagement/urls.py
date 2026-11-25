from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import NotificationViewSet, SupportTicketViewSet, ai_capabilities

router = DefaultRouter()
router.register("notifications", NotificationViewSet, basename="notifications")
router.register("support/tickets", SupportTicketViewSet, basename="support-tickets")

urlpatterns = [
    path("ai/capabilities/", ai_capabilities, name="ai-capabilities"),
    path("", include(router.urls)),
]
