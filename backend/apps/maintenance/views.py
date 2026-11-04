from rest_framework import viewsets

from .models import MaintenanceContract
from .serializers import MaintenanceContractSerializer


class MaintenanceContractViewSet(viewsets.ModelViewSet):
    queryset = MaintenanceContract.objects.select_related("client", "project").all()
    serializer_class = MaintenanceContractSerializer
    filterset_fields = ["client", "project", "status", "is_paid"]
    search_fields = ["title", "client__name", "notes"]
    ordering_fields = ["end_date", "start_date", "amount"]
