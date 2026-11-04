from decimal import Decimal

from django.db import models
from django.db.models import Sum
from django.utils import timezone


class MaintenanceContract(models.Model):
    class Status(models.TextChoices):
        ACTIVE = "active", "نشط"
        EXPIRING = "expiring", "قارب على الانتهاء"
        EXPIRED = "expired", "منتهي"
        CANCELLED = "cancelled", "ملغي"

    client = models.ForeignKey(
        "clients.Client",
        on_delete=models.CASCADE,
        related_name="maintenance_contracts",
        verbose_name="العميل",
    )
    project = models.ForeignKey(
        "projects.Project",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="maintenance_contracts",
        verbose_name="المشروع",
    )
    title = models.CharField("العنوان", max_length=255, blank=True)
    start_date = models.DateField("تاريخ البداية")
    end_date = models.DateField("تاريخ الانتهاء")
    amount = models.DecimalField("المبلغ", max_digits=12, decimal_places=2, default=Decimal("0"))
    is_paid = models.BooleanField("مدفوع بالكامل", default=False)
    status = models.CharField(
        "الحالة",
        max_length=20,
        choices=Status.choices,
        default=Status.ACTIVE,
    )
    notes = models.TextField("ملاحظات", blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "عقد صيانة"
        verbose_name_plural = "عقود الصيانة"
        ordering = ["-end_date"]

    def __str__(self):
        return self.title or f"صيانة {self.client}"

    @property
    def paid_amount(self):
        total = self.payments.filter(status="paid").aggregate(s=Sum("amount"))["s"]
        return total or Decimal("0")

    @property
    def remaining_amount(self):
        if self.is_paid:
            return Decimal("0")
        return max(self.amount - self.paid_amount, Decimal("0"))

    def refresh_status(self):
        if self.status == self.Status.CANCELLED:
            return
        today = timezone.localdate()
        days_left = (self.end_date - today).days
        if days_left < 0:
            self.status = self.Status.EXPIRED
        elif days_left <= 7:
            self.status = self.Status.EXPIRING
        else:
            self.status = self.Status.ACTIVE
