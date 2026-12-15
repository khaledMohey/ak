import logging
from datetime import timedelta

from django.conf import settings
from django.core.mail import send_mail
from django.utils import timezone

from apps.finance.models import PaymentInstallment
from apps.maintenance.models import MaintenanceContract
from apps.projects.models import Project
from apps.whatsapp.services import send_admin_whatsapp_alert

from .models import Notification

logger = logging.getLogger(__name__)


def _already_notified(kind, object_type, object_id, due_date):
    return Notification.objects.filter(
        kind=kind,
        related_object_type=object_type,
        related_object_id=object_id,
        due_date=due_date,
    ).exists()


def _deliver(notification: Notification):
    admin_email = settings.ADMIN_EMAIL or settings.EMAIL_HOST_USER
    if admin_email and settings.EMAIL_HOST_USER and settings.EMAIL_HOST_PASSWORD:
        try:
            send_mail(
                subject=notification.title,
                message=notification.message,
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[admin_email],
                fail_silently=False,
            )
            notification.email_sent = True
        except Exception:
            logger.exception("فشل إرسال إيميل التنبيه %s", notification.id)

    try:
        sent = send_admin_whatsapp_alert(notification.title, notification.message)
        if sent:
            notification.whatsapp_sent = True
    except Exception:
        logger.exception("فشل إرسال واتساب للتنبيه %s", notification.id)

    notification.save(update_fields=["email_sent", "whatsapp_sent"])


def create_and_deliver(**kwargs):
    notification = Notification.objects.create(**kwargs)
    _deliver(notification)
    return notification


def run_daily_alerts():
    today = timezone.localdate()
    created = []

    # Refresh statuses
    for contract in MaintenanceContract.objects.exclude(status=MaintenanceContract.Status.CANCELLED):
        old = contract.status
        contract.refresh_status()
        if contract.status != old:
            contract.save(update_fields=["status", "updated_at"])

    for payment in PaymentInstallment.objects.exclude(status=PaymentInstallment.Status.PAID):
        old = payment.status
        payment.refresh_status()
        if payment.status != old:
            payment.save(update_fields=["status", "updated_at"])

    def notify_once(kind, object_type, obj_id, due_date, client, title, message):
        if _already_notified(kind, object_type, obj_id, due_date):
            return
        created.append(
            create_and_deliver(
                kind=kind,
                title=title,
                message=message,
                client=client,
                related_object_type=object_type,
                related_object_id=obj_id,
                due_date=due_date,
            )
        )

    # Maintenance alerts
    contracts = (
        MaintenanceContract.objects.filter(end_date__lte=today + timedelta(days=7))
        .exclude(status=MaintenanceContract.Status.CANCELLED)
        .select_related("client")
    )
    for contract in contracts:
        expired = contract.end_date < today
        notify_once(
            Notification.Kind.MAINTENANCE_EXPIRED if expired else Notification.Kind.MAINTENANCE_EXPIRING,
            "maintenance",
            contract.id,
            contract.end_date,
            contract.client,
            f"عقد صيانة منتهي: {contract}" if expired else f"عقد صيانة ينتهي قريباً: {contract}",
            f"العميل: {contract.client.name}\n"
            f"من {contract.start_date} إلى {contract.end_date}\n"
            f"المبلغ: {contract.amount}",
        )

    # Payment alerts
    payments = (
        PaymentInstallment.objects.filter(due_date__lte=today + timedelta(days=3))
        .exclude(status=PaymentInstallment.Status.PAID)
        .select_related("client")
    )
    for payment in payments:
        overdue = payment.due_date < today
        notify_once(
            Notification.Kind.PAYMENT_OVERDUE if overdue else Notification.Kind.PAYMENT_DUE,
            "payment",
            payment.id,
            payment.due_date,
            payment.client,
            f"دفعة متأخرة: {payment}" if overdue else f"دفعة مستحقة قريباً: {payment}",
            f"العميل: {payment.client.name}\n"
            f"المبلغ: {payment.amount}\n"
            f"تاريخ الاستحقاق: {payment.due_date}",
        )

    # Server renewal payment alerts
    server_projects = (
        Project.objects.filter(server_payment_due_date__lte=today + timedelta(days=7))
        .select_related("client", "host_server")
        .prefetch_related("server_renewals")
    )
    for project in server_projects:
        overdue = project.server_payment_due_date < today
        last = project.last_server_renewal
        last_line = f"آخر دفعة: {last.amount} بتاريخ {last.paid_at}\n" if last else ""
        notify_once(
            Notification.Kind.SERVER_PAYMENT_OVERDUE if overdue else Notification.Kind.SERVER_PAYMENT_DUE,
            "server_payment",
            project.id,
            project.server_payment_due_date,
            project.client,
            f"تجديد سيرفر متأخر: {project}" if overdue else f"ميعاد تجديد سيرفر قريب: {project}",
            f"العميل: {project.client.name}\n"
            f"السيرفر: {project.host_server_label or '—'}\n"
            f"{last_line}"
            f"مدة الاشتراك: {project.get_server_billing_cycle_display()}\n"
            f"ميعاد الدفع القادم: {project.server_payment_due_date}",
        )

    return created
