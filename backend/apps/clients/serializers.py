from rest_framework import serializers

from .models import Client
from .statement import client_balances


class ClientSerializer(serializers.ModelSerializer):
    projects_count = serializers.IntegerField(source="projects.count", read_only=True)
    maintenance_count = serializers.IntegerField(source="maintenance_contracts.count", read_only=True)
    amount_due = serializers.SerializerMethodField()
    total_collected = serializers.SerializerMethodField()
    overdue_installments = serializers.SerializerMethodField()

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
            "amount_due",
            "total_collected",
            "overdue_installments",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["created_at", "updated_at"]

    def _balances(self, obj):
        cache = getattr(obj, "_balances_cache", None)
        if cache is None:
            cache = client_balances(obj)
            obj._balances_cache = cache
        return cache

    def get_amount_due(self, obj):
        return str(self._balances(obj)["amount_due"])

    def get_total_collected(self, obj):
        return str(self._balances(obj)["total_collected"])

    def get_overdue_installments(self, obj):
        return str(self._balances(obj)["overdue_installments"])
