from django.db import models


class CompanySettings(models.Model):
    company_name = models.CharField("اسم الشركة", max_length=200, default="AK Tech")
    phone = models.CharField("هاتف الشركة", max_length=30, blank=True)
    email = models.EmailField("إيميل الشركة", blank=True)
    address = models.TextField("العنوان", blank=True)
    notes = models.TextField("ملاحظات", blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "إعدادات الشركة"
        verbose_name_plural = "إعدادات الشركة"

    def __str__(self):
        return self.company_name

    @classmethod
    def get_solo(cls):
        obj, _ = cls.objects.get_or_create(pk=1)
        return obj
