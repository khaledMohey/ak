from django.contrib import admin

from .models import Project, Server, ServerRenewal


@admin.register(Server)
class ServerAdmin(admin.ModelAdmin):
    list_display = ("name", "provider", "ip_address", "username", "created_at")
    search_fields = ("name", "provider", "ip_address", "username", "notes")


@admin.register(Project)
class ProjectAdmin(admin.ModelAdmin):
    list_display = (
        "title",
        "client",
        "host_server",
        "total_amount",
        "delivery_date",
        "status",
        "server_payment_due_date",
    )
    list_filter = ("status", "server_billing_cycle", "host_server")
    search_fields = ("title", "client__name")


@admin.register(ServerRenewal)
class ServerRenewalAdmin(admin.ModelAdmin):
    list_display = ("project", "paid_at", "amount", "duration", "next_payment_date")
    search_fields = ("project__title", "project__client__name")
