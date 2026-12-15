from decimal import Decimal

from django.db.models import Sum
from django.utils import timezone

from apps.finance.models import PaymentInstallment
from apps.projects.models import ServerRenewal


ZERO = Decimal("0")


def _sum(qs, field="amount"):
    return qs.aggregate(total=Sum(field))["total"] or ZERO


def client_balances(client):
    projects = list(client.projects.all())
    contracts = list(client.maintenance_contracts.all())

    projects_total = sum((p.total_amount for p in projects), ZERO)
    projects_paid = sum((p.paid_amount for p in projects), ZERO)
    projects_remaining = sum((p.remaining_amount for p in projects), ZERO)

    maintenance_total = sum((c.amount for c in contracts), ZERO)
    maintenance_paid = sum((c.paid_amount for c in contracts), ZERO)
    maintenance_remaining = sum((c.remaining_amount for c in contracts), ZERO)

    unpaid = client.payments.exclude(status=PaymentInstallment.Status.PAID)
    unpaid_amount = _sum(unpaid)
    overdue_amount = _sum(unpaid.filter(status=PaymentInstallment.Status.OVERDUE))

    collected_installments = _sum(client.payments.filter(status=PaymentInstallment.Status.PAID))
    server_collected = _sum(
        ServerRenewal.objects.filter(project__client=client)
    )
    total_collected = collected_installments + server_collected

    # What you still need to collect from the client (projects + maintenance)
    amount_due = projects_remaining + maintenance_remaining

    return {
        "projects_count": len(projects),
        "projects_total": projects_total,
        "projects_paid": projects_paid,
        "projects_remaining": projects_remaining,
        "maintenance_total": maintenance_total,
        "maintenance_paid": maintenance_paid,
        "maintenance_remaining": maintenance_remaining,
        "unpaid_installments": unpaid_amount,
        "overdue_installments": overdue_amount,
        "collected_installments": collected_installments,
        "server_collected": server_collected,
        "total_collected": total_collected,
        "amount_due": amount_due,
    }


def build_ledger(client):
    entries = []

    for payment in client.payments.select_related("project", "maintenance_contract").all():
        related = ""
        if payment.project_id:
            related = payment.project.title
        elif payment.maintenance_contract_id:
            related = str(payment.maintenance_contract)

        if payment.status == PaymentInstallment.Status.PAID:
            entries.append(
                {
                    "date": payment.paid_at or payment.due_date,
                    "kind": "payment_in",
                    "direction": "credit",
                    "title": payment.title or "دفعة محصّلة",
                    "related": related,
                    "amount": payment.amount,
                    "status": "paid",
                    "ref_type": "payment",
                    "ref_id": payment.id,
                }
            )
        else:
            entries.append(
                {
                    "date": payment.due_date,
                    "kind": "payment_due",
                    "direction": "debit",
                    "title": payment.title or "دفعة مستحقة",
                    "related": related,
                    "amount": payment.amount,
                    "status": payment.status,
                    "ref_type": "payment",
                    "ref_id": payment.id,
                }
            )

    for renewal in ServerRenewal.objects.filter(project__client=client).select_related("project"):
        entries.append(
            {
                "date": renewal.paid_at,
                "kind": "server",
                "direction": "credit",
                "title": "اشتراك سيرفر",
                "related": renewal.project.title,
                "amount": renewal.amount,
                "status": "paid",
                "ref_type": "server_renewal",
                "ref_id": renewal.id,
            }
        )

    entries.sort(key=lambda e: (e["date"] or timezone.localdate(), e["direction"] == "credit", e["ref_id"]))
    for entry in entries:
        entry["amount"] = str(entry["amount"])
        entry["date"] = entry["date"].isoformat() if entry["date"] else None
    return entries


def build_statement(client):
    balances = client_balances(client)
    unpaid = list(
        client.payments.exclude(status=PaymentInstallment.Status.PAID)
        .select_related("project", "maintenance_contract")
        .order_by("due_date")
    )
    return {
        "client": {
            "id": client.id,
            "name": client.name,
            "phone": client.phone,
            "email": client.email,
        },
        "summary": {k: str(v) if isinstance(v, Decimal) else v for k, v in balances.items()},
        "open_installments": [
            {
                "id": p.id,
                "title": p.title or f"دفعة {p.amount}",
                "amount": str(p.amount),
                "due_date": p.due_date.isoformat(),
                "status": p.status,
                "project": p.project_id,
                "project_title": p.project.title if p.project_id else None,
                "maintenance_contract": p.maintenance_contract_id,
            }
            for p in unpaid
        ],
        "projects": [
            {
                "id": p.id,
                "title": p.title,
                "total_amount": str(p.total_amount),
                "paid_amount": str(p.paid_amount),
                "remaining_amount": str(p.remaining_amount),
                "status": p.status,
            }
            for p in client.projects.all()
        ],
        "ledger": build_ledger(client),
    }


def collect_from_client(client, *, amount, paid_at=None, project=None, maintenance_contract=None, title="", notes=""):
    paid_at = paid_at or timezone.localdate()
    payment = PaymentInstallment.objects.create(
        client=client,
        project=project,
        maintenance_contract=maintenance_contract,
        title=title or "تحصيل من العميل",
        amount=amount,
        due_date=paid_at,
        notes=notes,
    )
    payment.mark_paid(paid_at)
    return payment
