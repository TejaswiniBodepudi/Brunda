import os
import uuid
from pathlib import Path
from PIL import Image
from django.conf import settings
from django.core.files.base import ContentFile
from django.core.files.storage import default_storage
from django.db import connection
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view, parser_classes, permission_classes
from rest_framework.parsers import MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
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


ALLOWED_IMAGE_FORMATS = {"JPEG": ".jpg", "PNG": ".png", "WEBP": ".webp"}
MAX_UPLOAD_BYTES = 5 * 1024 * 1024


@api_view(["POST"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser])
def upload_image(request):
    """Validate and store an uploaded garment, portfolio, or delivery proof image."""
    file_obj = request.FILES.get("file")
    if not file_obj:
        return Response({"detail": "No image file provided."}, status=status.HTTP_400_BAD_REQUEST)
    if file_obj.size > MAX_UPLOAD_BYTES:
        return Response({"detail": "Image file exceeds 5 MB limit."}, status=status.HTTP_400_BAD_REQUEST)

    try:
        img = Image.open(file_obj)
        fmt = img.format
        img.verify()
    except Exception:
        return Response({"detail": "Invalid or corrupted image file."}, status=status.HTTP_400_BAD_REQUEST)

    if fmt not in ALLOWED_IMAGE_FORMATS:
        return Response(
            {"detail": "Unsupported image format. Allowed: JPEG, PNG, WEBP."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    file_obj.seek(0)
    ext = ALLOWED_IMAGE_FORMATS[fmt]
    rel_path = os.path.join("uploads", f"{uuid.uuid4().hex}{ext}")
    Path(settings.MEDIA_ROOT, "uploads").mkdir(parents=True, exist_ok=True)
    saved_path = default_storage.save(rel_path, ContentFile(file_obj.read()))
    url = request.build_absolute_uri(f"{settings.MEDIA_URL}{saved_path.replace(os.sep, '/')}")
    return Response({"url": url, "path": saved_path}, status=status.HTTP_201_CREATED)
