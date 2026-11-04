import logging

from django.conf import settings
from django.http import HttpResponse
from rest_framework import permissions, status, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.notifications.models import Notification

from .models import WhatsAppContact
from .serializers import WhatsAppContactSerializer
from .services import upsert_contact_from_inbound

logger = logging.getLogger(__name__)


class WhatsAppContactViewSet(viewsets.ModelViewSet):
    queryset = WhatsAppContact.objects.select_related("client").all()
    serializer_class = WhatsAppContactSerializer
    search_fields = ["phone", "profile_name", "client__name"]
    filterset_fields = ["client"]


class WhatsAppWebhookView(APIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def get(self, request):
        mode = request.query_params.get("hub.mode")
        token = request.query_params.get("hub.verify_token")
        challenge = request.query_params.get("hub.challenge")
        if mode == "subscribe" and token == settings.WHATSAPP_VERIFY_TOKEN:
            return HttpResponse(challenge or "", content_type="text/plain")
        return Response({"detail": "forbidden"}, status=status.HTTP_403_FORBIDDEN)

    def post(self, request):
        payload = request.data
        try:
            entries = payload.get("entry", [])
            for entry in entries:
                for change in entry.get("changes", []):
                    value = change.get("value", {})
                    messages = value.get("messages", [])
                    contacts = {c.get("wa_id"): c for c in value.get("contacts", [])}
                    for msg in messages:
                        wa_id = msg.get("from", "")
                        contact_meta = contacts.get(wa_id, {})
                        profile_name = contact_meta.get("profile", {}).get("name", "")
                        text = ""
                        if msg.get("type") == "text":
                            text = msg.get("text", {}).get("body", "")
                        else:
                            text = f"[{msg.get('type', 'message')}]"
                        contact = upsert_contact_from_inbound(wa_id, profile_name, text)
                        if contact:
                            Notification.objects.create(
                                kind=Notification.Kind.WHATSAPP,
                                title=f"رسالة واتساب من {contact.profile_name or contact.phone}",
                                message=text,
                                client=contact.client,
                                related_object_type="whatsapp_contact",
                                related_object_id=contact.id,
                            )
        except Exception:
            logger.exception("خطأ أثناء معالجة Webhook واتساب")
        return Response({"status": "ok"})
