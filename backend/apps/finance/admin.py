from django.contrib import admin

from .models import Expense, PaymentInstallment, VaultTransaction


@admin.register(PaymentInstallment)
class PaymentInstallmentAdmin(admin.ModelAdmin):
    list_display = ("title", "client", "amount", "due_date", "status", "paid_at")
    list_filter = ("status",)
    search_fields = ("title", "client__name")


@admin.register(Expense)
class ExpenseAdmin(admin.ModelAdmin):
    list_display = ("description", "category", "amount", "occurred_at")
    search_fields = ("description", "category")


@admin.register(VaultTransaction)
class VaultTransactionAdmin(admin.ModelAdmin):
    list_display = ("type", "amount", "category", "description", "occurred_at")
    list_filter = ("type",)
