import calendar
from datetime import date
from decimal import Decimal

from django.db import models
from django.db.models import Sum
from django.utils import timezone


class SubscriptionDuration(models.TextChoices):
    MONTHLY = "monthly", "شهر"
    QUARTERLY = "quarterly", "3 شهور"
    SEMIANNUAL = "semiannual", "6 شهور"
    YEARLY = "yearly", "سنة"


DURATION_MONTHS = {
    SubscriptionDuration.MONTHLY: 1,
    SubscriptionDuration.QUARTERLY: 3,
    SubscriptionDuration.SEMIANNUAL: 6,
    SubscriptionDuration.YEARLY: 12,
}


def add_months(value: date, months: int) -> date:
    month_index = value.month - 1 + months
    year = value.year + month_index // 12
    month = month_index % 12 + 1
    day = min(value.day, calendar.monthrange(year, month)[1])
    return date(year, month, day)


def advance_by_duration(value: date, duration: str) -> date:
    return add_months(value, DURATION_MONTHS.get(duration, 12))


class Server(models.Model):
    """Physical/shared hosting server that can host multiple client projects."""

    name = models.CharField("اسم السيرفر", max_length=150)
    provider = models.CharField("المزود", max_length=100, blank=True)
    ip_address = models.CharField("IP", max_length=100, blank=True)
    username = models.CharField("Username", max_length=150, blank=True)
    password = models.CharField("Password", max_length=255, blank=True)
    notes = models.TextField("ملاحظات", blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "سيرفر"
        verbose_name_plural = "السيرفرات"
        ordering = ["name"]

    def __str__(self):
        if self.provider:
            return f"{self.name} ({self.provider})"
        return self.name


class Project(models.Model):
    class Status(models.TextChoices):
        IN_PROGRESS = "in_progress", "جارٍ"
        DELIVERED = "delivered", "مسلّم"
        ON_HOLD = "on_hold", "متوقف"

    client = models.ForeignKey(
        "clients.Client",
        on_delete=models.CASCADE,
        related_name="projects",
        verbose_name="العميل",
    )
    title = models.CharField("العنوان", max_length=255)
    details = models.TextField("التفاصيل", blank=True)
    total_amount = models.DecimalField("المبلغ الكلي", max_digits=12, decimal_places=2, default=Decimal("0"))
    delivery_date = models.DateField("تاريخ التسليم", null=True, blank=True)
    status = models.CharField(
        "الحالة",
        max_length=20,
        choices=Status.choices,
        default=Status.IN_PROGRESS,
    )
    host_server = models.ForeignKey(
        Server,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="projects",
        verbose_name="السيرفر",
    )
    server_provider = models.CharField("مزود السيرفر", max_length=100, blank=True)
    server_billing_cycle = models.CharField(
        "مدة الاشتراك",
        max_length=20,
        choices=SubscriptionDuration.choices,
        default=SubscriptionDuration.YEARLY,
    )
    server_payment_due_date = models.DateField(
        "ميعاد الدفع القادم لتجديد السيرفر", null=True, blank=True
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "مشروع"
        verbose_name_plural = "المشاريع"
        ordering = ["-created_at"]

    def __str__(self):
        return self.title

    @property
    def paid_amount(self):
        total = self.payments.filter(status="paid").aggregate(s=Sum("amount"))["s"]
        return total or Decimal("0")

    @property
    def remaining_amount(self):
        return self.total_amount - self.paid_amount

    @property
    def last_server_renewal(self):
        renewals = list(self.server_renewals.all())
        return max(renewals, key=lambda r: (r.paid_at, r.id)) if renewals else None

    @property
    def last_server_payment_at(self):
        last = self.last_server_renewal
        return last.paid_at if last else None

    @property
    def last_server_payment_amount(self):
        last = self.last_server_renewal
        return last.amount if last else None

    @property
    def server_total_paid(self):
        return sum((r.amount for r in self.server_renewals.all()), Decimal("0"))

    @property
    def host_server_label(self):
        if self.host_server_id:
            return str(self.host_server)
        return self.server_provider or ""


class ServerRenewal(models.Model):
    project = models.ForeignKey(
        Project,
        on_delete=models.CASCADE,
        related_name="server_renewals",
        verbose_name="المشروع",
    )
    paid_at = models.DateField("تاريخ الدفع", default=timezone.localdate)
    amount = models.DecimalField("المبلغ المدفوع", max_digits=12, decimal_places=2)
    duration = models.CharField(
        "مدة الاشتراك",
        max_length=20,
        choices=SubscriptionDuration.choices,
        default=SubscriptionDuration.YEARLY,
    )
    next_payment_date = models.DateField("ميعاد الدفع القادم", null=True, blank=True)
    notes = models.TextField("ملاحظات", blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "دفعة اشتراك سيرفر"
        verbose_name_plural = "سجل اشتراكات السيرفرات"
        ordering = ["-paid_at", "-id"]

    def __str__(self):
        return f"اشتراك سيرفر {self.project} — {self.paid_at}"
