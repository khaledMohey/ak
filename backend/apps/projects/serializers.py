from django.db import transaction
from django.utils import timezone
from rest_framework import serializers

from .models import Project, Server, ServerRenewal, advance_by_duration
from .services import add_renewal_to_vault, sync_last_payment


class ServerSerializer(serializers.ModelSerializer):
    projects_count = serializers.IntegerField(source="projects.count", read_only=True)
    project_titles = serializers.SerializerMethodField()

    class Meta:
        model = Server
        fields = [
            "id",
            "name",
            "provider",
            "ip_address",
            "username",
            "password",
            "notes",
            "projects_count",
            "project_titles",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["created_at", "updated_at"]

    def get_project_titles(self, obj):
        return list(obj.projects.values_list("title", flat=True)[:20])


class ProjectSerializer(serializers.ModelSerializer):
    client_name = serializers.CharField(source="client.name", read_only=True)
    paid_amount = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    remaining_amount = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    server_total_paid = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    host_server_name = serializers.CharField(source="host_server.name", read_only=True, default=None)
    host_server_provider = serializers.CharField(source="host_server.provider", read_only=True, default=None)
    host_server_label = serializers.CharField(read_only=True)
    last_server_payment_at = serializers.DateField(required=False, allow_null=True)
    last_server_payment_amount = serializers.DecimalField(
        max_digits=12, decimal_places=2, required=False, allow_null=True, min_value=0
    )
    add_last_payment_to_vault = serializers.BooleanField(required=False, default=False, write_only=True)

    class Meta:
        model = Project
        fields = [
            "id",
            "client",
            "client_name",
            "title",
            "details",
            "total_amount",
            "paid_amount",
            "remaining_amount",
            "delivery_date",
            "status",
            "host_server",
            "host_server_name",
            "host_server_provider",
            "host_server_label",
            "server_provider",
            "server_billing_cycle",
            "server_payment_due_date",
            "last_server_payment_at",
            "last_server_payment_amount",
            "add_last_payment_to_vault",
            "server_total_paid",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["created_at", "updated_at"]

    def _pop_last_payment(self, validated_data):
        return (
            validated_data.pop("last_server_payment_at", None),
            validated_data.pop("last_server_payment_amount", None),
            validated_data.pop("add_last_payment_to_vault", False),
        )

    def create(self, validated_data):
        last_payment = self._pop_last_payment(validated_data)
        with transaction.atomic():
            project = super().create(validated_data)
            sync_last_payment(project, *last_payment)
        return project

    def update(self, instance, validated_data):
        last_payment = self._pop_last_payment(validated_data)
        with transaction.atomic():
            project = super().update(instance, validated_data)
            sync_last_payment(project, *last_payment)
        return project


class ServerRenewalSerializer(serializers.ModelSerializer):
    project_title = serializers.CharField(source="project.title", read_only=True)
    client = serializers.IntegerField(source="project.client_id", read_only=True)
    client_name = serializers.CharField(source="project.client.name", read_only=True)
    host_server_label = serializers.CharField(source="project.host_server_label", read_only=True)

    class Meta:
        model = ServerRenewal
        fields = [
            "id",
            "project",
            "project_title",
            "client",
            "client_name",
            "host_server_label",
            "paid_at",
            "amount",
            "duration",
            "next_payment_date",
            "notes",
            "created_at",
        ]
        read_only_fields = ["created_at"]
        extra_kwargs = {"duration": {"required": False}}

    def create(self, validated_data):
        project = validated_data["project"]
        paid_at = validated_data.get("paid_at") or timezone.localdate()
        duration = validated_data.get("duration") or project.server_billing_cycle
        validated_data["paid_at"] = paid_at
        validated_data["duration"] = duration
        if not validated_data.get("next_payment_date"):
            validated_data["next_payment_date"] = advance_by_duration(
                project.server_payment_due_date or paid_at, duration
            )

        with transaction.atomic():
            renewal = super().create(validated_data)
            project.server_payment_due_date = renewal.next_payment_date
            project.server_billing_cycle = duration
            project.save(update_fields=["server_payment_due_date", "server_billing_cycle", "updated_at"])
            add_renewal_to_vault(renewal)
        return renewal
