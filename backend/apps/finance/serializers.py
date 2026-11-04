from rest_framework import serializers

from .models import Expense, PaymentInstallment, VaultTransaction


class PaymentInstallmentSerializer(serializers.ModelSerializer):
    client_name = serializers.CharField(source="client.name", read_only=True)
    project_title = serializers.CharField(source="project.title", read_only=True, default=None)
    maintenance_title = serializers.SerializerMethodField()

    class Meta:
        model = PaymentInstallment
        fields = [
            "id",
            "client",
            "client_name",
            "project",
            "project_title",
            "maintenance_contract",
            "maintenance_title",
            "title",
            "amount",
            "due_date",
            "paid_at",
            "status",
            "notes",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["created_at", "updated_at"]

    def get_maintenance_title(self, obj):
        if obj.maintenance_contract_id:
            return str(obj.maintenance_contract)
        return None

    def validate(self, attrs):
        project = attrs.get("project", getattr(self.instance, "project", None))
        maintenance = attrs.get(
            "maintenance_contract", getattr(self.instance, "maintenance_contract", None)
        )
        if not project and not maintenance:
            raise serializers.ValidationError("يجب ربط الدفعة بمشروع أو عقد صيانة.")
        return attrs

    def create(self, validated_data):
        obj = super().create(validated_data)
        obj.refresh_status()
        obj.save(update_fields=["status"])
        return obj

    def update(self, instance, validated_data):
        was_paid = instance.status == PaymentInstallment.Status.PAID
        obj = super().update(instance, validated_data)
        if obj.paid_at or obj.status == PaymentInstallment.Status.PAID:
            obj.status = PaymentInstallment.Status.PAID
            if not obj.paid_at:
                from django.utils import timezone

                obj.paid_at = timezone.localdate()
            obj.save(update_fields=["status", "paid_at", "updated_at"])
            if not was_paid and not obj.vault_entries.exists():
                VaultTransaction.objects.create(
                    type=VaultTransaction.Type.INCOME,
                    amount=obj.amount,
                    category="دفعة عميل",
                    description=obj.title or f"دفعة من {obj.client}",
                    occurred_at=obj.paid_at,
                    payment=obj,
                )
        else:
            obj.refresh_status()
            obj.save(update_fields=["status", "updated_at"])
        return obj


class ExpenseSerializer(serializers.ModelSerializer):
    class Meta:
        model = Expense
        fields = [
            "id",
            "description",
            "category",
            "amount",
            "occurred_at",
            "notes",
            "created_at",
        ]
        read_only_fields = ["created_at"]


class VaultTransactionSerializer(serializers.ModelSerializer):
    class Meta:
        model = VaultTransaction
        fields = [
            "id",
            "type",
            "amount",
            "category",
            "description",
            "occurred_at",
            "payment",
            "expense",
            "server_renewal",
            "created_at",
        ]
        read_only_fields = ["created_at", "payment", "expense", "server_renewal"]
