"""Cloud/local media storage with strict validation and private signed URL access."""
from __future__ import annotations

import os
import uuid
from pathlib import Path
from typing import Any

import boto3
from botocore.config import Config as BotoConfig
from django.conf import settings
from django.core import signing
from django.core.files.base import ContentFile
from django.core.files.storage import default_storage
from PIL import Image

ALLOWED_IMAGE_FORMATS = {"JPEG": ".jpg", "PNG": ".png", "WEBP": ".webp"}
FORMAT_CONTENT_TYPES = {"JPEG": "image/jpeg", "PNG": "image/png", "WEBP": "image/webp"}
PRIVATE_CATEGORIES = {"reference_design", "measurement_photo", "verification_doc", "delivery_proof"}
MAX_UPLOAD_BYTES = 5 * 1024 * 1024
PRIVATE_SIGNER = signing.TimestampSigner(salt="tejstitch.private.media")


def _clean_configured(val: str | None) -> bool:
    v = (val or "").strip()
    if not v:
        return False
    low = v.lower()
    return not (low.endswith("placeholder") or low.startswith("your_") or low.startswith("change_me"))


def is_s3_configured() -> bool:
    return bool(
        getattr(settings, "USE_S3_STORAGE", False)
        and _clean_configured(getattr(settings, "AWS_ACCESS_KEY_ID", ""))
        and _clean_configured(getattr(settings, "AWS_SECRET_ACCESS_KEY", ""))
        and _clean_configured(getattr(settings, "AWS_STORAGE_BUCKET_NAME", ""))
    )


def get_s3_client():
    endpoint_url = (getattr(settings, "AWS_S3_ENDPOINT_URL", "") or "").strip() or None
    return boto3.client(
        "s3",
        aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
        aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
        region_name=getattr(settings, "AWS_S3_REGION_NAME", "ap-south-1") or "ap-south-1",
        endpoint_url=endpoint_url,
        config=BotoConfig(signature_version="s3v4"),
    )


def sanitize_key(key: str) -> str:
    cleaned = key.replace("\\", "/").lstrip("/")
    if ".." in cleaned.split("/") or not cleaned:
        raise ValueError("Invalid storage key.")
    return cleaned


def validate_image_file(file_obj) -> tuple[str, str, bytes]:
    if not file_obj:
        raise ValueError("No image file provided.")
    if file_obj.size > MAX_UPLOAD_BYTES:
        raise ValueError("Image file exceeds 5 MB limit.")
    try:
        img = Image.open(file_obj)
        fmt = img.format
        img.verify()
    except Exception as exc:
        raise ValueError("Invalid or corrupted image file.") from exc
    if fmt not in ALLOWED_IMAGE_FORMATS:
        raise ValueError("Unsupported image format. Allowed: JPEG, PNG, WEBP.")
    file_obj.seek(0)
    raw_bytes = file_obj.read()
    return fmt, ALLOWED_IMAGE_FORMATS[fmt], raw_bytes


def store_validated_image(
    file_obj,
    *,
    owner_id: str,
    visibility: str = "public",
    category: str = "general",
    request=None,
) -> dict[str, Any]:
    fmt, ext, raw_bytes = validate_image_file(file_obj)
    is_private = visibility == "private" or category in PRIVATE_CATEGORIES
    filename = f"{uuid.uuid4().hex}{ext}"

    if is_private:
        key = f"private/uploads/{owner_id}/{filename}"
    else:
        key = f"public/uploads/{filename}"

    content_type = FORMAT_CONTENT_TYPES[fmt]

    if is_s3_configured():
        client = get_s3_client()
        extra_args = {"ContentType": content_type}
        if is_private:
            extra_args["ACL"] = "private"
        client.put_object(
            Bucket=settings.AWS_STORAGE_BUCKET_NAME,
            Key=key,
            Body=raw_bytes,
            **extra_args,
        )
        if is_private:
            signed_api = f"/api/v1/uploads/signed-url/?key={key}"
            url = request.build_absolute_uri(signed_api) if request else signed_api
        else:
            custom_domain = (getattr(settings, "AWS_S3_PUBLIC_CUSTOM_DOMAIN", "") or "").strip().rstrip("/")
            if custom_domain:
                url = f"{custom_domain}/{key}"
            elif getattr(settings, "AWS_S3_ENDPOINT_URL", ""):
                url = f"{settings.AWS_S3_ENDPOINT_URL.rstrip('/')}/{settings.AWS_STORAGE_BUCKET_NAME}/{key}"
            else:
                url = f"https://{settings.AWS_STORAGE_BUCKET_NAME}.s3.{settings.AWS_S3_REGION_NAME}.amazonaws.com/{key}"
        return {
            "url": url,
            "path": key,
            "visibility": "private" if is_private else "public",
            "storage": "s3",
        }

    # Local fallback storage (private assets live outside static /media/!)
    if is_private:
        dest = Path(settings.PRIVATE_MEDIA_ROOT) / key
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(raw_bytes)
        signed_api = f"/api/v1/uploads/signed-url/?key={key}"
        url = request.build_absolute_uri(signed_api) if request else signed_api
    else:
        rel_path = os.path.join("uploads", filename)
        Path(settings.MEDIA_ROOT, "uploads").mkdir(parents=True, exist_ok=True)
        saved_path = default_storage.save(rel_path, ContentFile(raw_bytes))
        key = saved_path.replace(os.sep, "/")
        media_url = f"{settings.MEDIA_URL}{key}"
        url = request.build_absolute_uri(media_url) if request else media_url

    return {
        "url": url,
        "path": key,
        "visibility": "private" if is_private else "public",
        "storage": "local",
    }


def authorize_private_key(user, key: str) -> bool:
    """Only owner, Admin, or assigned Tailor/Boutique/Delivery on a matching order may access private keys."""
    from apps.accounts.models import UserRole
    from apps.orders.models import Order

    if not user or not user.is_authenticated:
        return False
    if user.role == UserRole.ADMIN:
        return True
    cleaned = sanitize_key(key)
    parts = cleaned.split("/")
    # Expected shape: private/uploads/<owner_id>/<filename>
    if len(parts) < 4 or parts[0] != "private":
        return False
    owner_id = parts[2]
    if str(user.id) == owner_id:
        return True

    # Check if user is an assigned partner on an order referencing this key
    matching_orders = (
        Order.objects.filter(customer_id=owner_id)
        .select_related("tailor__user", "boutique__user")
        .prefetch_related("deliveries__agent__user")
    )
    for order in matching_orders:
        refs = " ".join(str(x) for x in (order.reference_image_urls or []))
        deliveries = list(order.deliveries.all())
        proofs = " ".join(d.proof_image_url for d in deliveries if d.proof_image_url)
        if cleaned in refs or cleaned in proofs:
            if order.tailor and order.tailor.user_id == user.id:
                return True
            if order.boutique and order.boutique.user_id == user.id:
                return True
            if any(d.agent and d.agent.user_id == user.id for d in deliveries):
                return True
    return False


def generate_signed_download_url(key: str, request=None) -> dict[str, Any]:
    cleaned = sanitize_key(key)
    ttl = getattr(settings, "AWS_PRESIGNED_URL_TTL", 300)
    if is_s3_configured():
        client = get_s3_client()
        presigned = client.generate_presigned_url(
            "get_object",
            Params={"Bucket": settings.AWS_STORAGE_BUCKET_NAME, "Key": cleaned},
            ExpiresIn=ttl,
        )
        return {"url": presigned, "expires_in": ttl, "storage": "s3", "key": cleaned}

    token = PRIVATE_SIGNER.sign(cleaned)
    local_path = f"/api/v1/uploads/private-file/?token={token}"
    url = request.build_absolute_uri(local_path) if request else local_path
    return {"url": url, "expires_in": ttl, "storage": "local", "key": cleaned}
