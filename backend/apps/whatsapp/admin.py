from django.contrib import admin

from .models import WhatsAppContact


@admin.register(WhatsAppContact)
class WhatsAppContactAdmin(admin.ModelAdmin):
    list_display = ("phone", "profile_name", "client", "last_message_at")
    search_fields = ("phone", "profile_name", "client__name")
