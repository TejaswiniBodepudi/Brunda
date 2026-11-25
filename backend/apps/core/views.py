from django.conf import settings
from django.db import connection
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response


@api_view(["GET"])
@permission_classes([AllowAny])
def health_check(request):
    """Public health check reporting API status and database connectivity."""
    db_ok = True
    db_error = None
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
            cursor.fetchone()
    except Exception as exc:  # pragma: no cover - runtime DB guard
        db_ok = False
        db_error = str(exc)

    payload = {
        "service": "tejstitch-api",
        "status": "ok" if db_ok else "degraded",
        "timestamp": timezone.now().isoformat(),
        "launch_market": "Guntur, Andhra Pradesh, India",
        "supported_languages": ["en", "te"],
        "database": {
            "connected": db_ok,
            "engine": connection.vendor,
        },
        "integrations": {
            "razorpay_configured": bool(
                settings.RAZORPAY_KEY_ID and not settings.RAZORPAY_KEY_ID.endswith("placeholder")
            ),
            "google_maps_configured": bool(
                settings.GOOGLE_MAPS_API_KEY and not settings.GOOGLE_MAPS_API_KEY.endswith("placeholder")
            ),
            "whatsapp_configured": bool(
                settings.WHATSAPP_API_TOKEN and not settings.WHATSAPP_API_TOKEN.endswith("placeholder")
            ),
            "gemini_configured": bool(
                settings.GEMINI_API_KEY and not settings.GEMINI_API_KEY.endswith("placeholder")
            ),
        },
    }
    if db_error and settings.DEBUG:
        payload["database"]["error"] = db_error

    http_status = status.HTTP_200_OK if db_ok else status.HTTP_503_SERVICE_UNAVAILABLE
    return Response(payload, status=http_status)
