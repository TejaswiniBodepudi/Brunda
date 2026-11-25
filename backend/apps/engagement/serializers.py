from rest_framework import serializers
from apps.accounts.models import LanguageCode, User
from .models import Notification, NotificationDeliveryLog, SupportTicket


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = [
            "id",
            "event_type",
            "channel",
            "title_en",
            "title_te",
            "body_en",
            "body_te",
            "is_read",
            "delivery_status",
            "created_at",
        ]
        read_only_fields = ["id", "event_type", "channel", "title_en", "title_te", "body_en", "body_te", "created_at"]


class SupportTicketSerializer(serializers.ModelSerializer):
    class Meta:
        model = SupportTicket
        fields = [
            "id",
            "order",
            "subject",
            "category",
            "description",
            "status",
            "resolution_notes",
            "created_at",
        ]
        read_only_fields = ["id", "status", "resolution_notes", "created_at"]


class NotificationDeliveryLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = NotificationDeliveryLog
        fields = [
            "id",
            "notification",
            "channel",
            "provider",
            "event_type",
            "template_name",
            "recipient_masked",
            "status",
            "attempt_count",
            "provider_message_id",
            "error_message",
            "last_attempt_at",
            "delivered_at",
            "created_at",
        ]
        read_only_fields = fields


class NotificationPreferenceSerializer(serializers.ModelSerializer):
    preferred_language = serializers.ChoiceField(choices=LanguageCode.choices, required=False)

    class Meta:
        model = User
        fields = ["whatsapp_opt_in", "sms_opt_in", "email_opt_in", "preferred_language"]
