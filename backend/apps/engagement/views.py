import hmac
import json
from django.conf import settings
from django.http import HttpResponse
from django.utils import timezone
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import UserRole
from apps.orders.models import WebhookEventLog
from .models import Notification, NotificationDeliveryLog, SupportTicket
from .providers import (
    get_providers_status,
    is_value_configured,
    verify_whatsapp_webhook_signature,
)
from .serializers import (
    NotificationDeliveryLogSerializer,
    NotificationPreferenceSerializer,
    NotificationSerializer,
    SupportTicketSerializer,
)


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


class NotificationDeliveryLogViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = NotificationDeliveryLogSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        if self.request.user.role == UserRole.ADMIN:
            return NotificationDeliveryLog.objects.all()
        return NotificationDeliveryLog.objects.filter(recipient=self.request.user)


class SupportTicketViewSet(viewsets.ModelViewSet):
    serializer_class = SupportTicketSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        if self.request.user.role == UserRole.ADMIN:
            return SupportTicket.objects.all()
        return SupportTicket.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class NotificationPreferencesView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        return Response(
            {
                "preferences": NotificationPreferenceSerializer(request.user).data,
                "providers": get_providers_status(),
            },
            status=status.HTTP_200_OK,
        )

    def patch(self, request):
        serializer = NotificationPreferenceSerializer(request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(
            {
                "preferences": serializer.data,
                "providers": get_providers_status(),
            },
            status=status.HTTP_200_OK,
        )


@api_view(["GET"])
@permission_classes([permissions.IsAuthenticated])
def notification_providers_status(request):
    return Response(get_providers_status(), status=status.HTTP_200_OK)


class WhatsAppWebhookView(APIView):
    """Meta WhatsApp Cloud API webhook verification and delivery status callback."""

    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def get(self, request):
        mode = request.query_params.get("hub.mode", "")
        token = request.query_params.get("hub.verify_token", "")
        challenge = request.query_params.get("hub.challenge", "")
        expected = getattr(settings, "WHATSAPP_VERIFY_TOKEN", "")
        if not is_value_configured(expected):
            return Response({"detail": "WhatsApp webhook verify token not configured."}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        if mode == "subscribe" and token and hmac.compare_digest(token, expected):
            return HttpResponse(challenge, content_type="text/plain", status=200)
        return Response({"detail": "Invalid verify token."}, status=status.HTTP_403_FORBIDDEN)

    def post(self, request):
        raw_body = request.body or b""
        signature = request.META.get("HTTP_X_HUB_SIGNATURE_256")
        if not is_value_configured(getattr(settings, "WHATSAPP_APP_SECRET", "")):
            return Response(
                {"detail": "WhatsApp webhook app secret is not configured."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        if not verify_whatsapp_webhook_signature(raw_body, signature):
            return Response({"detail": "Invalid WhatsApp webhook signature."}, status=status.HTTP_403_FORBIDDEN)

        try:
            payload = json.loads(raw_body.decode("utf-8") or "{}")
        except json.JSONDecodeError:
            return Response({"detail": "Invalid JSON payload."}, status=status.HTTP_400_BAD_REQUEST)

        updated_count = 0
        status_map = {
            "sent": NotificationDeliveryLog.DeliveryStatus.SENT,
            "delivered": NotificationDeliveryLog.DeliveryStatus.DELIVERED,
            "read": NotificationDeliveryLog.DeliveryStatus.READ,
            "failed": NotificationDeliveryLog.DeliveryStatus.FAILED,
        }

        for entry in payload.get("entry") or []:
            for change in entry.get("changes") or []:
                value = change.get("value") or {}
                for status_item in value.get("statuses") or []:
                    wamid = status_item.get("id", "")
                    raw_status = (status_item.get("status") or "").lower()
                    mapped_status = status_map.get(raw_status)
                    if not wamid or not mapped_status:
                        continue
                    event_id = f"wa:{wamid}:{raw_status}"
                    if WebhookEventLog.objects.filter(provider="whatsapp", event_id=event_id).exists():
                        continue
                    WebhookEventLog.objects.create(
                        provider="whatsapp",
                        event_id=event_id,
                        event_type=f"status.{raw_status}",
                        payload={"wamid": wamid, "status": raw_status, "verified": True},
                    )
                    log_row = NotificationDeliveryLog.objects.filter(provider_message_id=wamid).first()
                    if log_row:
                        log_row.status = mapped_status
                        if mapped_status in {
                            NotificationDeliveryLog.DeliveryStatus.DELIVERED,
                            NotificationDeliveryLog.DeliveryStatus.READ,
                        } and not log_row.delivered_at:
                            log_row.delivered_at = timezone.now()
                        if mapped_status == NotificationDeliveryLog.DeliveryStatus.FAILED:
                            errors = status_item.get("errors") or []
                            if errors:
                                log_row.error_message = str(errors[0].get("title") or errors[0].get("message") or "Delivery failed")[:240]
                        log_row.save()
                        updated_count += 1

        return Response({"status": "processed", "updated": updated_count}, status=status.HTTP_200_OK)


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
