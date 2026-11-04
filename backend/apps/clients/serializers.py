from rest_framework import serializers

from .models import Client


class ClientSerializer(serializers.ModelSerializer):
    projects_count = serializers.IntegerField(source="projects.count", read_only=True)
    maintenance_count = serializers.IntegerField(source="maintenance_contracts.count", read_only=True)

    class Meta:
        model = Client
        fields = [
            "id",
            "name",
            "phone",
            "email",
            "notes",
            "projects_count",
            "maintenance_count",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["created_at", "updated_at"]
