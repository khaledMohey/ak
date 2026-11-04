import logging
import re

import requests
from django.conf import settings
from django.utils import timezone

from apps.clients.models import Client

from .models import WhatsAppContact

logger = logging.getLogger(__name__)


def normalize_phone(phone: str) -> str:
    digits = re.sub(r"\D+", "", phone or "")
    return digits


def upsert_contact_from_inbound(wa_id: str, profile_name: str, message_preview: str):
    phone = normalize_phone(wa_id)
    if not phone:
        return None

    client = Client.objects.filter(phone__icontains=phone[-9:]).first() if len(phone) >= 9 else None
    if client is None:
        client = Client.objects.create(
            name=profile_name or f"عميل واتساب {phone}",
            phone=phone,
            notes="أُنشئ تلقائياً من واتساب",
        )

    contact, _ = WhatsAppContact.objects.update_or_create(
        phone=phone,
        defaults={
            "wa_id": wa_id or phone,
            "profile_name": profile_name or "",
            "client": client,
            "last_message_at": timezone.now(),
            "last_message_preview": (message_preview or "")[:255],
        },
    )
    return contact


def send_admin_whatsapp_alert(title: str, message: str) -> bool:
    token = settings.WHATSAPP_TOKEN
    phone_id = settings.WHATSAPP_PHONE_NUMBER_ID
    admin_number = normalize_phone(settings.ADMIN_WHATSAPP_NUMBER)
    template = settings.WHATSAPP_ALERT_TEMPLATE_NAME

    if not all([token, phone_id, admin_number]):
        logger.info("واتساب غير مُعد — تخطي إرسال التنبيه")
        return False

    url = f"https://graph.facebook.com/v19.0/{phone_id}/messages"
    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json",
    }

    body_text = f"{title}\n\n{message}"[:1000]

    if template:
        payload = {
            "messaging_product": "whatsapp",
            "to": admin_number,
            "type": "template",
            "template": {
                "name": template,
                "language": {"code": "ar"},
                "components": [
                    {
                        "type": "body",
                        "parameters": [
                            {"type": "text", "text": title[:100]},
                            {"type": "text", "text": message[:500]},
                        ],
                    }
                ],
            },
        }
    else:
        # Free within open customer care window; may fail outside it without a template.
        payload = {
            "messaging_product": "whatsapp",
            "to": admin_number,
            "type": "text",
            "text": {"body": body_text},
        }

    response = requests.post(url, json=payload, headers=headers, timeout=20)
    if response.status_code >= 400:
        logger.warning("WhatsApp API error %s: %s", response.status_code, response.text)
        return False
    return True
