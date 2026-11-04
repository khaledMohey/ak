from django.contrib.auth.models import User
from rest_framework import serializers

from .models import CompanySettings


class CompanySettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = CompanySettings
        fields = ["id", "company_name", "phone", "email", "address", "notes", "updated_at"]
        read_only_fields = ["id", "updated_at"]


class MeSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "username", "email", "first_name", "last_name"]
