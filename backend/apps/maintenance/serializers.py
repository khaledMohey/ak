from rest_framework import serializers

from .models import MaintenanceContract


class MaintenanceContractSerializer(serializers.ModelSerializer):
    client_name = serializers.CharField(source="client.name", read_only=True)
    project_title = serializers.CharField(source="project.title", read_only=True, default=None)
    paid_amount = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    remaining_amount = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)

    class Meta:
        model = MaintenanceContract
        fields = [
            "id",
            "client",
            "client_name",
            "project",
            "project_title",
            "title",
            "start_date",
            "end_date",
            "amount",
            "paid_amount",
            "remaining_amount",
            "is_paid",
            "status",
            "notes",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["created_at", "updated_at", "status"]

    def create(self, validated_data):
        obj = super().create(validated_data)
        obj.refresh_status()
        obj.save(update_fields=["status"])
        return obj

    def update(self, instance, validated_data):
        obj = super().update(instance, validated_data)
        obj.refresh_status()
        obj.save(update_fields=["status"])
        return obj
