from rest_framework import serializers

from .models import WhatsAppContact


class WhatsAppContactSerializer(serializers.ModelSerializer):
    client_name = serializers.CharField(source="client.name", read_only=True, default=None)

    class Meta:
        model = WhatsAppContact
        fields = [
            "id",
            "phone",
            "wa_id",
            "profile_name",
            "client",
            "client_name",
            "last_message_at",
            "last_message_preview",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["created_at", "updated_at", "wa_id", "last_message_at", "last_message_preview"]
