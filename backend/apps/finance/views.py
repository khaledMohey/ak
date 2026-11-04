from django.db import transaction
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Expense, PaymentInstallment, VaultTransaction
from .serializers import ExpenseSerializer, PaymentInstallmentSerializer, VaultTransactionSerializer


class PaymentInstallmentViewSet(viewsets.ModelViewSet):
    queryset = PaymentInstallment.objects.select_related(
        "client", "project", "maintenance_contract"
    ).all()
    serializer_class = PaymentInstallmentSerializer
    filterset_fields = ["client", "project", "maintenance_contract", "status"]
    search_fields = ["title", "client__name", "notes"]
    ordering_fields = ["due_date", "amount", "paid_at"]

    @action(detail=True, methods=["post"])
    def mark_paid(self, request, pk=None):
        payment = self.get_object()
        if payment.status == PaymentInstallment.Status.PAID:
            return Response({"detail": "الدفعة مدفوعة مسبقاً."}, status=status.HTTP_400_BAD_REQUEST)
        payment.mark_paid(request.data.get("paid_at"))
        return Response(self.get_serializer(payment).data)


class ExpenseViewSet(viewsets.ModelViewSet):
    queryset = Expense.objects.all()
    serializer_class = ExpenseSerializer
    filterset_fields = ["category"]
    search_fields = ["description", "category", "notes"]
    ordering_fields = ["occurred_at", "amount"]

    def perform_create(self, serializer):
        with transaction.atomic():
            expense = serializer.save()
            VaultTransaction.objects.create(
                type=VaultTransaction.Type.EXPENSE,
                amount=expense.amount,
                category=expense.category or "مصروف",
                description=expense.description,
                occurred_at=expense.occurred_at,
                expense=expense,
            )

    def perform_destroy(self, instance):
        with transaction.atomic():
            VaultTransaction.objects.filter(expense=instance).delete()
            instance.delete()


class VaultTransactionViewSet(viewsets.ModelViewSet):
    queryset = VaultTransaction.objects.all()
    serializer_class = VaultTransactionSerializer
    filterset_fields = ["type", "category"]
    search_fields = ["description", "category"]
    ordering_fields = ["occurred_at", "amount", "created_at"]
    http_method_names = ["get", "post", "head", "options"]


class VaultSummaryView(APIView):
    def get(self, request):
        return Response({"balance": VaultTransaction.balance()})
