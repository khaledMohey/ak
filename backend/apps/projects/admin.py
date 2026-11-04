from django.contrib import admin

from .models import Project, ServerRenewal


@admin.register(Project)
class ProjectAdmin(admin.ModelAdmin):
    list_display = ("title", "client", "total_amount", "delivery_date", "status", "server_payment_due_date")
    list_filter = ("status", "server_billing_cycle")
    search_fields = ("title", "client__name")


@admin.register(ServerRenewal)
class ServerRenewalAdmin(admin.ModelAdmin):
    list_display = ("project", "paid_at", "amount", "duration", "next_payment_date")
    search_fields = ("project__title", "project__client__name")
