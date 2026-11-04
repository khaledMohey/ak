from django.db import models


class Client(models.Model):
    name = models.CharField("الاسم", max_length=200)
    phone = models.CharField("الهاتف", max_length=30, blank=True, db_index=True)
    email = models.EmailField("الإيميل", blank=True)
    notes = models.TextField("ملاحظات", blank=True)
    created_at = models.DateTimeField("تاريخ الإضافة", auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "عميل"
        verbose_name_plural = "العملاء"
        ordering = ["-created_at"]

    def __str__(self):
        return self.name
