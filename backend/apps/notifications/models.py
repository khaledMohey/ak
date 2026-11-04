from django.db import models


class Notification(models.Model):
    class Kind(models.TextChoices):
        MAINTENANCE_EXPIRING = "maintenance_expiring", "صيانة قاربت على الانتهاء"
        MAINTENANCE_EXPIRED = "maintenance_expired", "صيانة منتهية"
        PAYMENT_DUE = "payment_due", "دفعة مستحقة قريباً"
        PAYMENT_OVERDUE = "payment_overdue", "دفعة متأخرة"
        SERVER_RENEWAL_DUE = "server_renewal_due", "تجديد سيرفر قريب"
        SERVER_RENEWAL_OVERDUE = "server_renewal_overdue", "تجديد سيرفر متأخر"
        SERVER_PAYMENT_DUE = "server_payment_due", "ميعاد تجديد سيرفر قريب"
        SERVER_PAYMENT_OVERDUE = "server_payment_overdue", "تجديد سيرفر متأخر"
        WHATSAPP = "whatsapp", "واتساب"
        GENERAL = "general", "عام"

    kind = models.CharField("النوع", max_length=40, choices=Kind.choices, default=Kind.GENERAL)
    title = models.CharField("العنوان", max_length=255)
    message = models.TextField("الرسالة")
    is_read = models.BooleanField("مقروء", default=False)
    client = models.ForeignKey(
        "clients.Client",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="notifications",
    )
    related_object_type = models.CharField(max_length=50, blank=True)
    related_object_id = models.PositiveIntegerField(null=True, blank=True)
    due_date = models.DateField(null=True, blank=True)
    email_sent = models.BooleanField(default=False)
    whatsapp_sent = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "تنبيه"
        verbose_name_plural = "التنبيهات"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["kind", "related_object_type", "related_object_id", "due_date"]),
        ]

    def __str__(self):
        return self.title
