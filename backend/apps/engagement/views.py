from django.conf import settings
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response
from apps.accounts.models import UserRole
from .models import Notification, SupportTicket
from .serializers import NotificationSerializer, SupportTicketSerializer


class NotificationViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = NotificationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Notification.objects.filter(recipient=self.request.user)

    @action(detail=True, methods=["post"], url_path="read")
    def mark_read(self, request, pk=None):
        notification = self.get_object()
        notification.is_read = True
        notification.save(update_fields=["is_read", "updated_at"])
        return Response(NotificationSerializer(notification).data, status=status.HTTP_200_OK)

    @action(detail=False, methods=["post"], url_path="read-all")
    def mark_all_read(self, request):
        updated = Notification.objects.filter(recipient=request.user, is_read=False).update(is_read=True)
        return Response({"marked_read": updated}, status=status.HTTP_200_OK)


class SupportTicketViewSet(viewsets.ModelViewSet):
    serializer_class = SupportTicketSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        if self.request.user.role == UserRole.ADMIN:
            return SupportTicket.objects.all()
        return SupportTicket.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


@api_view(["GET"])
@permission_classes([permissions.AllowAny])
def ai_capabilities(request):
    """Honest manifest of future Gemini-powered AI modules and current readiness."""
    gemini_ready = bool(settings.GEMINI_API_KEY and not settings.GEMINI_API_KEY.endswith("placeholder"))
    return Response(
        {
            "provider": "gemini",
            "configured": gemini_ready,
            "modules": [
                {"key": "virtual_try_on", "label": "AI Virtual Try-On (Consent Required)", "status": "coming_soon"},
                {"key": "outfit_recommendations", "label": "AI Outfit Recommendations", "status": "coming_soon"},
                {"key": "smart_tailor_matching", "label": "Smart Tailor Matching", "status": "coming_soon"},
                {"key": "voice_assistant_te_en", "label": "Telugu & English Voice Assistant", "status": "planned"},
            ],
        }
    )
