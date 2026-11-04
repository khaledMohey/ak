from django.db import transaction
from rest_framework import viewsets

from apps.finance.models import VaultTransaction

from .models import Project, ServerRenewal
from .serializers import ProjectSerializer, ServerRenewalSerializer


class ProjectViewSet(viewsets.ModelViewSet):
    queryset = Project.objects.select_related("client").prefetch_related("server_renewals").all()
    serializer_class = ProjectSerializer
    filterset_fields = ["client", "status"]
    search_fields = ["title", "client__name", "details", "server_provider"]
    ordering_fields = ["delivery_date", "created_at", "total_amount", "server_payment_due_date"]


class ServerRenewalViewSet(viewsets.ModelViewSet):
    queryset = ServerRenewal.objects.select_related("project", "project__client").all()
    serializer_class = ServerRenewalSerializer
    filterset_fields = ["project", "project__client"]
    search_fields = ["project__title", "project__client__name", "notes"]
    ordering_fields = ["paid_at", "amount", "created_at"]
    http_method_names = ["get", "post", "delete", "head", "options"]

    def perform_destroy(self, instance):
        with transaction.atomic():
            VaultTransaction.objects.filter(server_renewal=instance).delete()
            instance.delete()
