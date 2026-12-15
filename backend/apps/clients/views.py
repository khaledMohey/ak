from decimal import Decimal, InvalidOperation

from django.utils.dateparse import parse_date
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.finance.serializers import PaymentInstallmentSerializer
from apps.maintenance.models import MaintenanceContract
from apps.projects.models import Project

from .models import Client
from .serializers import ClientSerializer
from .statement import build_statement, client_balances, collect_from_client


class ClientViewSet(viewsets.ModelViewSet):
    queryset = Client.objects.prefetch_related(
        "projects__payments",
        "projects__server_renewals",
        "maintenance_contracts__payments",
        "payments",
    ).all()
    serializer_class = ClientSerializer
    search_fields = ["name", "phone", "email"]
    ordering_fields = ["name", "created_at"]

    @action(detail=True, methods=["get"])
    def statement(self, request, pk=None):
        client = self.get_object()
        return Response(build_statement(client))

    @action(detail=True, methods=["post"])
    def collect(self, request, pk=None):
        client = self.get_object()
        try:
            amount = Decimal(str(request.data.get("amount", "")))
        except (InvalidOperation, TypeError):
            return Response({"detail": "المبلغ غير صالح."}, status=status.HTTP_400_BAD_REQUEST)
        if amount <= 0:
            return Response({"detail": "المبلغ لازم يكون أكبر من صفر."}, status=status.HTTP_400_BAD_REQUEST)

        paid_at = request.data.get("paid_at")
        if paid_at:
            paid_at = parse_date(str(paid_at))
            if not paid_at:
                return Response({"detail": "تاريخ التحصيل غير صالح."}, status=status.HTTP_400_BAD_REQUEST)

        project = None
        project_id = request.data.get("project")
        if project_id:
            project = Project.objects.filter(id=project_id, client=client).first()
            if not project:
                return Response({"detail": "المشروع غير موجود لهذا العميل."}, status=status.HTTP_400_BAD_REQUEST)

        maintenance = None
        maintenance_id = request.data.get("maintenance_contract")
        if maintenance_id:
            maintenance = MaintenanceContract.objects.filter(id=maintenance_id, client=client).first()
            if not maintenance:
                return Response({"detail": "عقد الصيانة غير موجود لهذا العميل."}, status=status.HTTP_400_BAD_REQUEST)

        if not project and not maintenance:
            return Response(
                {"detail": "اختار مشروع أو عقد صيانة عشان تربط التحصيل."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        payment = collect_from_client(
            client,
            amount=amount,
            paid_at=paid_at,
            project=project,
            maintenance_contract=maintenance,
            title=request.data.get("title") or "تحصيل من العميل",
            notes=request.data.get("notes") or "",
        )
        return Response(
            {
                "payment": PaymentInstallmentSerializer(payment).data,
                "statement": build_statement(client),
            },
            status=status.HTTP_201_CREATED,
        )
