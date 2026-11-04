from django.db import models


class WhatsAppContact(models.Model):
    phone = models.CharField("رقم واتساب", max_length=30, unique=True, db_index=True)
    wa_id = models.CharField("WhatsApp ID", max_length=50, blank=True)
    profile_name = models.CharField("الاسم الظاهر", max_length=200, blank=True)
    client = models.ForeignKey(
        "clients.Client",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="whatsapp_contacts",
        verbose_name="العميل",
    )
    last_message_at = models.DateTimeField("آخر رسالة", null=True, blank=True)
    last_message_preview = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "جهة واتساب"
        verbose_name_plural = "جهات واتساب"
        ordering = ["-last_message_at", "-created_at"]

    def __str__(self):
        return self.profile_name or self.phone
