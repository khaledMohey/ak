from rest_framework import serializers

from .models import Notification


class NotificationSerializer(serializers.ModelSerializer):
    client_name = serializers.CharField(source="client.name", read_only=True, default=None)

    class Meta:
        model = Notification
        fields = [
            "id",
            "kind",
            "title",
            "message",
            "is_read",
            "client",
            "client_name",
            "related_object_type",
            "related_object_id",
            "due_date",
            "email_sent",
            "whatsapp_sent",
            "created_at",
        ]
        read_only_fields = [
            "kind",
            "title",
            "message",
            "client",
            "related_object_type",
            "related_object_id",
            "due_date",
            "email_sent",
            "whatsapp_sent",
            "created_at",
        ]
