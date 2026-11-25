from rest_framework import serializers
from .models import Notification, SupportTicket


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
