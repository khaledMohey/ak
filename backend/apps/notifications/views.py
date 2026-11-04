from django.conf import settings
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.clients.models import Client
from apps.finance.models import PaymentInstallment, VaultTransaction
from apps.maintenance.models import MaintenanceContract
from apps.projects.models import Project

from .models import Notification
from .serializers import NotificationSerializer
from .services import run_daily_alerts


class NotificationViewSet(viewsets.ModelViewSet):
    queryset = Notification.objects.select_related("client").all()
    serializer_class = NotificationSerializer
    http_method_names = ["get", "patch", "post", "head", "options"]
    filterset_fields = ["kind", "is_read"]
    ordering_fields = ["created_at", "due_date"]

    @action(detail=False, methods=["post"])
    def mark_all_read(self, request):
        updated = self.get_queryset().filter(is_read=False).update(is_read=True)
        return Response({"updated": updated})

    @action(detail=True, methods=["post"])
    def mark_read(self, request, pk=None):
        notification = self.get_object()
        notification.is_read = True
        notification.save(update_fields=["is_read"])
        return Response(self.get_serializer(notification).data)


class RunAlertsView(APIView):
    def post(self, request):
        created = run_daily_alerts()
        return Response({"created": len(created)}, status=status.HTTP_200_OK)


class CronAlertsView(APIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def get(self, request):
        expected = f"Bearer {settings.CRON_SECRET}"
        if not settings.CRON_SECRET or request.headers.get("Authorization") != expected:
            return Response({"detail": "forbidden"}, status=status.HTTP_403_FORBIDDEN)
        created = run_daily_alerts()
        return Response({"created": len(created)})


class DashboardView(APIView):
    def get(self, request):
        overdue_payments = PaymentInstallment.objects.filter(
            status=PaymentInstallment.Status.OVERDUE
        ).count()
        pending_soon = PaymentInstallment.objects.filter(
            status=PaymentInstallment.Status.PENDING
        ).count()
        return Response(
            {
                "clients_count": Client.objects.count(),
                "projects_in_progress": Project.objects.filter(
                    status=Project.Status.IN_PROGRESS
                ).count(),
                "projects_total": Project.objects.count(),
                "maintenance_active": MaintenanceContract.objects.filter(
                    status=MaintenanceContract.Status.ACTIVE
                ).count(),
                "maintenance_expiring": MaintenanceContract.objects.filter(
                    status=MaintenanceContract.Status.EXPIRING
                ).count(),
                "overdue_payments": overdue_payments,
                "pending_payments": pending_soon,
                "vault_balance": VaultTransaction.balance(),
                "unread_notifications": Notification.objects.filter(is_read=False).count(),
                "recent_notifications": NotificationSerializer(
                    Notification.objects.select_related("client").all()[:8], many=True
                ).data,
            }
        )
