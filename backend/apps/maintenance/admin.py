from django.contrib import admin

from .models import MaintenanceContract


@admin.register(MaintenanceContract)
class MaintenanceContractAdmin(admin.ModelAdmin):
    list_display = ("title", "client", "start_date", "end_date", "amount", "status", "is_paid")
    list_filter = ("status", "is_paid")
    search_fields = ("title", "client__name")
