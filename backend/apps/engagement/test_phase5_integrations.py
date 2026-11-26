import hashlib
import hmac
import io
import json
import logging
from unittest.mock import MagicMock, patch

import pytest
from django.core import mail
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from PIL import Image
from rest_framework.test import APIClient

from apps.accounts.models import Address, TailorProfile, User, UserRole, VerificationStatus
from apps.core.logging_filters import SensitiveDataFilter
from apps.engagement.models import Notification, NotificationDeliveryLog
from apps.engagement.services import notify_user
from apps.orders.models import Order, WebhookEventLog


def _make_png_upload(name: str = "sample.png", color=(100, 30, 54)) -> SimpleUploadedFile:
    buf = io.BytesIO()
    Image.new("RGB", (16, 16), color=color).save(buf, format="PNG")
    buf.seek(0)
    return SimpleUploadedFile(name, buf.read(), content_type="image/png")


@pytest.fixture
def integrations_users(db):
    c1 = User.objects.create_user(
        phone="+919700000001",
        email="customer1@example.com",
        password="Password@123",
        full_name="Lakshmi Customer",
        role=UserRole.CUSTOMER,
        preferred_language="te",
    )
    c2 = User.objects.create_user(
        phone="+919700000002",
        email="other@example.com",
        password="Password@123",
        full_name="Other User",
        role=UserRole.CUSTOMER,
    )
    t_user = User.objects.create_user(
        phone="+919700000003",
        password="Password@123",
        full_name="Padma Tailor",
        role=UserRole.TAILOR,
    )
    tailor = TailorProfile.objects.create(
        user=t_user,
        display_name="Padma Boutique Tailors",
        service_area="Brodipet, Guntur",
        city="Guntur",
        verification_status=VerificationStatus.VERIFIED,
    )
    admin = User.objects.create_superuser(
        phone="+919700000009",
        password="Password@123",
        full_name="TEJSTITCH Admin",
    )
    addr = Address.objects.create(
        user=c1,
        recipient_name="Lakshmi Customer",
        phone="+919700000001",
        line1="4/2 Brodipet",
        area="Brodipet",
        city="Guntur",
        pincode="522002",
        latitude="16.306700",
        longitude="80.436500",
    )
    return {"c1": c1, "c2": c2, "t_user": t_user, "tailor": tailor, "admin": admin, "addr": addr}


@pytest.mark.django_db
def test_health_and_providers_unconfigured_state(integrations_users):
    client = APIClient()
    res = client.get("/api/v1/health/")
    assert res.status_code == 200
    assert res.data["integrations"]["whatsapp_configured"] is False
    assert res.data["integrations"]["email_configured"] is False
    assert res.data["integrations"]["sms_configured"] is False
    assert res.data["integrations"]["s3_storage_configured"] is False

    client.force_authenticate(user=integrations_users["c1"])
    prov = client.get("/api/v1/notifications/providers/")
    assert prov.status_code == 200
    assert prov.data["whatsapp"]["configured"] is False
    assert prov.data["email"]["configured"] is False
    assert prov.data["sms"]["configured"] is False


@pytest.mark.django_db
def test_consent_enforced_and_multi_channel_dispatch_with_idempotency(integrations_users):
    c1 = integrations_users["c1"]
    client = APIClient()
    client.force_authenticate(user=c1)

    # Without opt-in consent, external channels must be skipped_no_consent
    notify_user(
        recipient=c1,
        event_type=Notification.EventType.NEW_ORDER,
        title_en="Order created",
        body_en="Order TJS-TEST-1 received",
        dedupe_key="order-consent-off",
    )
    assert Notification.objects.filter(recipient=c1).count() == 1
    assert (
        NotificationDeliveryLog.objects.filter(
            recipient=c1, status=NotificationDeliveryLog.DeliveryStatus.SKIPPED_NO_CONSENT
        ).count()
        == 3
    )

    # User opts into all three external channels
    pref_res = client.patch(
        "/api/v1/notifications/preferences/",
        {"whatsapp_opt_in": True, "email_opt_in": True, "sms_opt_in": True},
        format="json",
    )
    assert pref_res.status_code == 200
    assert pref_res.data["preferences"]["whatsapp_opt_in"] is True

    c1.refresh_from_db()

    mock_wa_resp = MagicMock(status_code=200)
    mock_wa_resp.json.return_value = {"messages": [{"id": "wamid.HBgMOTE5NzAw"}]}
    mock_sms_resp = MagicMock(status_code=202, content=b'{"request_id": "sms_req_1"}')
    mock_sms_resp.json.return_value = {"request_id": "sms_req_1"}

    with override_settings(
        WHATSAPP_API_TOKEN="live_wa_token_test",
        WHATSAPP_PHONE_NUMBER_ID="1234567890",
        EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend",
        EMAIL_HOST="smtp.tejstitch.in",
        EMAIL_HOST_USER="alerts@tejstitch.in",
        EMAIL_HOST_PASSWORD="live_smtp_password_test",
        SMS_PROVIDER="generic_http",
        SMS_API_URL="https://sms.example.test/send",
        SMS_API_KEY="live_sms_key_test",
    ), patch("apps.engagement.providers.requests.post", side_effect=[mock_wa_resp, mock_sms_resp]):
        # First call dispatches once per channel
        notify_user(
            recipient=c1,
            event_type=Notification.EventType.QUOTATION_SENT,
            title_en="Quotation Sent",
            title_te="ధర అంచనా పంపబడింది",
            body_en="Tailor quoted ₹750.",
            body_te="టైలర్ ₹750 కోట్ పంపారు.",
            dedupe_key="quote-123",
        )
        # Duplicate call with same dedupe_key must NOT create duplicate external dispatches
        notify_user(
            recipient=c1,
            event_type=Notification.EventType.QUOTATION_SENT,
            title_en="Quotation Sent",
            title_te="ధర అంచనా పంపబడింది",
            body_en="Tailor quoted ₹750.",
            body_te="టైలర్ ₹750 కోట్ పంపారు.",
            dedupe_key="quote-123",
        )

    assert len(mail.outbox) == 1
    assert "₹750" in mail.outbox[0].body
    wa_log = NotificationDeliveryLog.objects.get(
        recipient=c1, channel=Notification.Channel.WHATSAPP, event_type=Notification.EventType.QUOTATION_SENT
    )
    assert wa_log.status == NotificationDeliveryLog.DeliveryStatus.SENT
    assert wa_log.provider_message_id == "wamid.HBgMOTE5NzAw"
    assert wa_log.recipient_masked.startswith("+91") and "*" in wa_log.recipient_masked

    sms_log = NotificationDeliveryLog.objects.get(
        recipient=c1, channel=Notification.Channel.SMS, event_type=Notification.EventType.QUOTATION_SENT
    )
    assert sms_log.status == NotificationDeliveryLog.DeliveryStatus.SENT
    assert sms_log.provider_message_id == "sms_req_1"


@pytest.mark.django_db
def test_whatsapp_failure_and_webhook_signature_delivery_status(integrations_users):
    c1 = integrations_users["c1"]
    c1.whatsapp_opt_in = True
    c1.save(update_fields=["whatsapp_opt_in"])

    client = APIClient()

    # Transient WhatsApp HTTP 500 should cleanly mark failed & increment attempt_count
    failed_resp = MagicMock(status_code=500)
    with override_settings(
        WHATSAPP_API_TOKEN="live_wa_token_test",
        WHATSAPP_PHONE_NUMBER_ID="1234567890",
    ), patch("apps.engagement.providers.requests.post", return_value=failed_resp):
        notify_user(
            recipient=c1,
            event_type=Notification.EventType.PAYMENT_SUCCESS,
            title_en="Payment received",
            body_en="₹950 paid",
            dedupe_key="pay-fail-test",
        )
    fail_log = NotificationDeliveryLog.objects.get(
        recipient=c1, channel=Notification.Channel.WHATSAPP, event_type=Notification.EventType.PAYMENT_SUCCESS
    )
    assert fail_log.status == NotificationDeliveryLog.DeliveryStatus.FAILED
    assert fail_log.attempt_count == 1
    assert "500" in fail_log.error_message

    # Now create a sent WhatsApp delivery log and verify webhook signature + delivery callback
    log_row = NotificationDeliveryLog.objects.create(
        recipient=c1,
        channel=Notification.Channel.WHATSAPP,
        provider="meta_whatsapp_cloud",
        event_type=Notification.EventType.DELIVERED,
        idempotency_key="wa-webhook-status-test",
        recipient_masked="+91******0001",
        status=NotificationDeliveryLog.DeliveryStatus.SENT,
        provider_message_id="wamid.WEBHOOK_OK_1",
    )

    with override_settings(WHATSAPP_VERIFY_TOKEN="verify_me_123", WHATSAPP_APP_SECRET="app_secret_xyz"):
        bad_verify = client.get("/api/v1/webhooks/whatsapp/?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=999")
        assert bad_verify.status_code == 403

        good_verify = client.get(
            "/api/v1/webhooks/whatsapp/?hub.mode=subscribe&hub.verify_token=verify_me_123&hub.challenge=CHALLENGE_42"
        )
        assert good_verify.status_code == 200
        assert good_verify.content.decode() == "CHALLENGE_42"

        payload = {
            "entry": [
                {
                    "changes": [
                        {
                            "value": {
                                "statuses": [{"id": "wamid.WEBHOOK_OK_1", "status": "delivered"}]
                            }
                        }
                    ]
                }
            ]
        }
        body_bytes = json.dumps(payload).encode("utf-8")

        tampered = client.post(
            "/api/v1/webhooks/whatsapp/",
            data=body_bytes,
            content_type="application/json",
            HTTP_X_HUB_SIGNATURE_256="sha256=deadbeef",
        )
        assert tampered.status_code == 403

        sig = "sha256=" + hmac.new(b"app_secret_xyz", body_bytes, hashlib.sha256).hexdigest()
        ok_resp = client.post(
            "/api/v1/webhooks/whatsapp/",
            data=body_bytes,
            content_type="application/json",
            HTTP_X_HUB_SIGNATURE_256=sig,
        )
        assert ok_resp.status_code == 200
        assert ok_resp.data["updated"] == 1

    log_row.refresh_from_db()
    assert log_row.status == NotificationDeliveryLog.DeliveryStatus.DELIVERED
    assert log_row.delivered_at is not None
    assert WebhookEventLog.objects.filter(provider="whatsapp", event_id="wa:wamid.WEBHOOK_OK_1:delivered").count() == 1


@pytest.mark.django_db
def test_google_maps_configured_and_fallback_behavior(integrations_users):
    client = APIClient()
    cfg = client.get("/api/v1/maps/config/")
    assert cfg.status_code == 200
    assert cfg.data["configured"] is False
    assert cfg.data["mode"] == "fallback"

    client.force_authenticate(user=integrations_users["c1"])
    geo = client.post("/api/v1/maps/geocode/", {"query": "Lakshmipuram", "city": "Guntur"}, format="json")
    assert geo.status_code == 200
    assert geo.data["mode"] == "fallback"
    assert "google.com/maps/search" in geo.data["google_maps_url"]

    order = Order.objects.create(
        customer=integrations_users["c1"],
        tailor=integrations_users["tailor"],
        pickup_address=integrations_users["addr"],
        delivery_address=integrations_users["addr"],
        garment_type="Blouse",
    )
    mock_dm_resp = MagicMock(status_code=200)
    mock_dm_resp.json.return_value = {
        "status": "OK",
        "rows": [{"elements": [{"status": "OK", "distance": {"value": 4200}, "duration": {"value": 840}}]}],
    }
    with override_settings(GOOGLE_MAPS_API_KEY="AIza_fake_test_key_only"), patch(
        "apps.core.maps.requests.get", return_value=mock_dm_resp
    ):
        dist = client.post("/api/v1/maps/distance/", {"order_id": str(order.id)}, format="json")
        assert dist.status_code == 200
        assert dist.data["mode"] == "google_maps"
        assert dist.data["distance_km"] == 4.2
        assert dist.data["duration_minutes"] == 14
        assert "AIza_fake_test_key_only" not in json.dumps(dist.data)


@pytest.mark.django_db
def test_private_upload_access_control_and_s3_presigned(integrations_users, tmp_path):
    c1 = integrations_users["c1"]
    c2 = integrations_users["c2"]
    t_user = integrations_users["t_user"]
    tailor = integrations_users["tailor"]
    client = APIClient()

    with override_settings(PRIVATE_MEDIA_ROOT=tmp_path / "priv", MEDIA_ROOT=tmp_path / "pub"):
        client.force_authenticate(user=c1)
        upload = _make_png_upload()
        res = client.post(
            "/api/v1/uploads/image/",
            {"file": upload, "visibility": "private", "category": "reference_design"},
            format="multipart",
        )
        assert res.status_code == 201
        key = res.data["path"]
        assert key.startswith(f"private/uploads/{c1.id}/")
        assert "/uploads/signed-url/" in res.data["url"]

        # Unauthorized other customer must receive 403
        client.force_authenticate(user=c2)
        denied = client.get(f"/api/v1/uploads/signed-url/?key={key}")
        assert denied.status_code == 403

        # Assigned tailor on an order referencing that private key gets 200
        Order.objects.create(
            customer=c1,
            tailor=tailor,
            garment_type="Blouse",
            reference_image_urls=[res.data["url"]],
        )
        client.force_authenticate(user=t_user)
        tailor_ok = client.get(f"/api/v1/uploads/signed-url/?key={key}")
        assert tailor_ok.status_code == 200
        signed_local_url = tailor_ok.data["url"]
        token = signed_local_url.split("token=")[-1]

        # Valid signed token serves bytes; tampered token fails 403
        serve_ok = APIClient().get(f"/api/v1/uploads/private-file/?token={token}")
        assert serve_ok.status_code == 200
        serve_bad = APIClient().get(f"/api/v1/uploads/private-file/?token={token}tamper")
        assert serve_bad.status_code == 403

        # Reject invalid non-image file
        client.force_authenticate(user=c1)
        bad_file = SimpleUploadedFile("evil.txt", b"not-an-image", content_type="text/plain")
        bad_res = client.post("/api/v1/uploads/image/", {"file": bad_file}, format="multipart")
        assert bad_res.status_code == 400

    # Mocked S3/R2 path: private ACL put_object & generate_presigned_url
    mock_s3 = MagicMock()
    mock_s3.generate_presigned_url.return_value = "https://r2.example.test/signed-obj?X-Amz-Signature=abc"
    with override_settings(
        USE_S3_STORAGE=True,
        AWS_ACCESS_KEY_ID="AKIA_TEST_KEY",
        AWS_SECRET_ACCESS_KEY="SECRET_TEST_KEY",
        AWS_STORAGE_BUCKET_NAME="tejstitch-bucket",
    ), patch("apps.core.storage.get_s3_client", return_value=mock_s3):
        client.force_authenticate(user=c1)
        s3_up = client.post(
            "/api/v1/uploads/image/",
            {"file": _make_png_upload(), "visibility": "private", "category": "measurement_photo"},
            format="multipart",
        )
        assert s3_up.status_code == 201
        assert s3_up.data["storage"] == "s3"
        mock_s3.put_object.assert_called_once()
        assert mock_s3.put_object.call_args.kwargs["ACL"] == "private"

        s3_key = s3_up.data["path"]
        s3_signed = client.get(f"/api/v1/uploads/signed-url/?key={s3_key}")
        assert s3_signed.status_code == 200
        assert s3_signed.data["storage"] == "s3"
        assert "X-Amz-Signature=abc" in s3_signed.data["url"]


def test_sensitive_logging_filter_redaction():
    filt = SensitiveDataFilter()
    record = logging.LogRecord(
        name="tejstitch",
        level=logging.INFO,
        pathname=__file__,
        lineno=1,
        msg="Auth header Bearer supersecrettoken123 password=MyPassword99",
        args=(),
        exc_info=None,
    )
    filt.filter(record)
    assert "supersecrettoken123" not in record.msg
    assert "MyPassword99" not in record.msg
    assert "[REDACTED]" in record.msg
