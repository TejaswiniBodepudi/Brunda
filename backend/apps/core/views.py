import mimetypes
from pathlib import Path

from django.conf import settings
from django.core import signing
from django.db import connection
from django.http import FileResponse
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view, parser_classes, permission_classes
from rest_framework.parsers import MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from apps.accounts.models import Address
from apps.engagement.providers import is_email_configured, is_sms_configured, is_whatsapp_configured
from apps.orders.models import Order
from .maps import estimate_distance, geocode_address, is_google_maps_configured
from .storage import (
    PRIVATE_SIGNER,
    authorize_private_key,
    generate_signed_download_url,
    is_s3_configured,
    sanitize_key,
    store_validated_image,
)


@api_view(["GET"])
@permission_classes([AllowAny])
def health_check(request):
    """Public health check reporting API status, database connectivity, and integration states."""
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
            "google_maps_configured": is_google_maps_configured(),
            "whatsapp_configured": is_whatsapp_configured(),
            "email_configured": is_email_configured(),
            "sms_configured": is_sms_configured(),
            "s3_storage_configured": is_s3_configured(),
            "gemini_configured": bool(
                settings.GEMINI_API_KEY and not settings.GEMINI_API_KEY.endswith("placeholder")
            ),
        },
    }
    if db_error and settings.DEBUG:
        payload["database"]["error"] = db_error

    http_status = status.HTTP_200_OK if db_ok else status.HTTP_503_SERVICE_UNAVAILABLE
    return Response(payload, status=http_status)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser])
def upload_image(request):
    """Validate and store an uploaded garment, portfolio, reference, or delivery proof image."""
    file_obj = request.FILES.get("file")
    visibility = (request.data.get("visibility") or "public").strip().lower()
    category = (request.data.get("category") or "general").strip().lower()
    if visibility not in {"public", "private"}:
        return Response({"detail": "visibility must be 'public' or 'private'."}, status=status.HTTP_400_BAD_REQUEST)
    try:
        result = store_validated_image(
            file_obj,
            owner_id=str(request.user.id),
            visibility=visibility,
            category=category,
            request=request,
        )
    except ValueError as exc:
        return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
    return Response(result, status=status.HTTP_201_CREATED)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def signed_upload_url(request):
    """Return a time-limited signed URL for private customer/verification assets."""
    raw_key = (request.query_params.get("key") or "").strip()
    if not raw_key:
        return Response({"detail": "key query parameter is required."}, status=status.HTTP_400_BAD_REQUEST)
    try:
        key = sanitize_key(raw_key)
    except ValueError as exc:
        return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

    if not authorize_private_key(request.user, key):
        return Response({"detail": "You do not have permission to access this private file."}, status=status.HTTP_403_FORBIDDEN)

    if not is_s3_configured():
        target = Path(settings.PRIVATE_MEDIA_ROOT) / key
        if not target.exists():
            return Response({"detail": "Private file not found."}, status=status.HTTP_404_NOT_FOUND)

    return Response(generate_signed_download_url(key, request=request), status=status.HTTP_200_OK)


@api_view(["GET"])
@permission_classes([AllowAny])
def serve_private_media(request):
    """Serve locally stored private media ONLY with a valid time-limited HMAC token."""
    token = (request.query_params.get("token") or "").strip()
    if not token:
        return Response({"detail": "Missing signed token."}, status=status.HTTP_401_UNAUTHORIZED)
    ttl = getattr(settings, "AWS_PRESIGNED_URL_TTL", 300)
    try:
        key = sanitize_key(PRIVATE_SIGNER.unsign(token, max_age=ttl))
    except signing.SignatureExpired:
        return Response({"detail": "Signed URL expired."}, status=status.HTTP_403_FORBIDDEN)
    except (signing.BadSignature, ValueError):
        return Response({"detail": "Invalid signed URL."}, status=status.HTTP_403_FORBIDDEN)

    base_root = Path(settings.PRIVATE_MEDIA_ROOT).resolve()
    target = (base_root / key).resolve()
    if base_root not in target.parents or not target.exists() or not target.is_file():
        return Response({"detail": "File not found."}, status=status.HTTP_404_NOT_FOUND)

    content_type = mimetypes.guess_type(target.name)[0] or "application/octet-stream"
    return FileResponse(target.open("rb"), content_type=content_type)


@api_view(["GET"])
@permission_classes([AllowAny])
def maps_config(request):
    configured = is_google_maps_configured()
    return Response(
        {
            "configured": configured,
            "mode": "google_maps" if configured else "fallback",
            "default_city": "Guntur",
            "default_state": "Andhra Pradesh",
        }
    )


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def maps_geocode(request):
    query = (request.data.get("query") or "").strip()
    city = (request.data.get("city") or "Guntur").strip()
    state = (request.data.get("state") or "Andhra Pradesh").strip()
    if len(query) < 3:
        return Response({"detail": "Enter at least 3 characters to look up an address."}, status=status.HTTP_400_BAD_REQUEST)
    return Response(geocode_address(query=query, city=city, state=state), status=status.HTTP_200_OK)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def maps_distance(request):
    origin = (request.data.get("origin") or "").strip()
    destination = (request.data.get("destination") or "").strip()
    order_id = request.data.get("order_id")

    origin_coords = None
    dest_coords = None

    if order_id and (not origin or not destination):
        order = (
            Order.objects.select_related("pickup_address", "delivery_address", "tailor", "boutique")
            .filter(id=order_id)
            .first()
        )
        if not order:
            return Response({"detail": "Order not found."}, status=status.HTTP_404_NOT_FOUND)
        delivery_agent_ids = {
            d.agent.user_id for d in order.deliveries.select_related("agent").all() if d.agent
        }
        if request.user.role != "admin" and request.user.id not in (
            {
                order.customer_id,
                order.tailor.user_id if order.tailor else None,
                order.boutique.user_id if order.boutique else None,
            }
            | delivery_agent_ids
        ):
            return Response({"detail": "Permission denied for this order route."}, status=status.HTTP_403_FORBIDDEN)

        if not origin:
            if order.pickup_address:
                addr = order.pickup_address
                origin = f"{addr.line1}, {addr.area or ''} {addr.city} {addr.pincode}".strip()
                if addr.latitude and addr.longitude:
                    origin_coords = (float(addr.latitude), float(addr.longitude))
            elif order.tailor:
                origin = f"{order.tailor.service_area}, {order.tailor.city}"
            elif order.boutique:
                origin = f"{order.boutique.address_line or order.boutique.business_name}, {order.boutique.city}"

        if not destination and order.delivery_address:
            d = order.delivery_address
            destination = f"{d.line1}, {d.area or ''} {d.city} {d.pincode}".strip()
            if d.latitude and d.longitude:
                dest_coords = (float(d.latitude), float(d.longitude))

    if not origin or not destination:
        # Optional fallback to user's default address if destination omitted
        if not destination:
            default_addr = Address.objects.filter(user=request.user).order_by("-is_default", "-created_at").first()
            if default_addr:
                destination = f"{default_addr.line1}, {default_addr.city} {default_addr.pincode}"
                if default_addr.latitude and default_addr.longitude:
                    dest_coords = (float(default_addr.latitude), float(default_addr.longitude))
        if not origin or not destination:
            return Response(
                {"detail": "Both origin and destination (or a valid order_id with addresses) are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

    return Response(
        estimate_distance(
            origin=origin,
            destination=destination,
            origin_coords=origin_coords,
            destination_coords=dest_coords,
        ),
        status=status.HTTP_200_OK,
    )
