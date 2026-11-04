from decimal import Decimal

from django.db import models
from django.db.models import Sum
from django.utils import timezone


class PaymentInstallment(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "معلق"
        PAID = "paid", "مدفوع"
        OVERDUE = "overdue", "متأخر"

    client = models.ForeignKey(
        "clients.Client",
        on_delete=models.CASCADE,
        related_name="payments",
        verbose_name="العميل",
    )
    project = models.ForeignKey(
        "projects.Project",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="payments",
        verbose_name="المشروع",
    )
    maintenance_contract = models.ForeignKey(
        "maintenance.MaintenanceContract",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="payments",
        verbose_name="عقد الصيانة",
    )
    title = models.CharField("الوصف", max_length=255, blank=True)
    amount = models.DecimalField("المبلغ", max_digits=12, decimal_places=2)
    due_date = models.DateField("تاريخ الاستحقاق")
    paid_at = models.DateField("تاريخ الدفع", null=True, blank=True)
    status = models.CharField(
        "الحالة",
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
    )
    notes = models.TextField("ملاحظات", blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "دفعة"
        verbose_name_plural = "الدفعات"
        ordering = ["due_date"]

    def __str__(self):
        return self.title or f"دفعة {self.amount}"

    def refresh_status(self):
        if self.status == self.Status.PAID or self.paid_at:
            self.status = self.Status.PAID
            return
        today = timezone.localdate()
        if self.due_date < today:
            self.status = self.Status.OVERDUE
        else:
            self.status = self.Status.PENDING

    def mark_paid(self, paid_at=None):
        self.paid_at = paid_at or timezone.localdate()
        self.status = self.Status.PAID
        self.save(update_fields=["paid_at", "status", "updated_at"])
        VaultTransaction.objects.create(
            type=VaultTransaction.Type.INCOME,
            amount=self.amount,
            category="دفعة عميل",
            description=self.title or f"دفعة من {self.client}",
            occurred_at=self.paid_at,
            payment=self,
        )


class Expense(models.Model):
    description = models.CharField("الوصف", max_length=255)
    category = models.CharField("الفئة", max_length=100, blank=True)
    amount = models.DecimalField("المبلغ", max_digits=12, decimal_places=2)
    occurred_at = models.DateField("التاريخ", default=timezone.localdate)
    notes = models.TextField("ملاحظات", blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "مصروف"
        verbose_name_plural = "المصاريف"
        ordering = ["-occurred_at"]

    def __str__(self):
        return self.description


class VaultTransaction(models.Model):
    class Type(models.TextChoices):
        INCOME = "income", "وارد"
        EXPENSE = "expense", "صادر"

    type = models.CharField("النوع", max_length=20, choices=Type.choices)
    amount = models.DecimalField("المبلغ", max_digits=12, decimal_places=2)
    category = models.CharField("التصنيف", max_length=100, blank=True)
    description = models.CharField("الوصف", max_length=255, blank=True)
    occurred_at = models.DateField("التاريخ", default=timezone.localdate)
    payment = models.ForeignKey(
        PaymentInstallment,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="vault_entries",
    )
    expense = models.ForeignKey(
        Expense,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="vault_entries",
    )
    server_renewal = models.ForeignKey(
        "projects.ServerRenewal",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="vault_entries",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "حركة خزنة"
        verbose_name_plural = "حركات الخزنة"
        ordering = ["-occurred_at", "-id"]

    def __str__(self):
        return f"{self.get_type_display()} {self.amount}"

    @classmethod
    def balance(cls):
        income = cls.objects.filter(type=cls.Type.INCOME).aggregate(s=Sum("amount"))["s"] or Decimal("0")
        expense = cls.objects.filter(type=cls.Type.EXPENSE).aggregate(s=Sum("amount"))["s"] or Decimal("0")
        return income - expense
