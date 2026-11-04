from apps.finance.models import VaultTransaction

from .models import ServerRenewal


def add_renewal_to_vault(renewal: ServerRenewal):
    project = renewal.project
    return VaultTransaction.objects.create(
        type=VaultTransaction.Type.INCOME,
        amount=renewal.amount,
        category="اشتراك سيرفر",
        description=f"اشتراك سيرفر — {project.title} ({project.client.name})",
        occurred_at=renewal.paid_at,
        server_renewal=renewal,
    )


def sync_last_payment(project, paid_at, amount, add_to_vault=False):
    """Create or correct the latest server payment from the project form."""
    if paid_at is None or amount is None:
        return
    last = project.server_renewals.order_by("-paid_at", "-id").first()
    if last:
        if last.paid_at == paid_at and last.amount == amount:
            return
        last.paid_at = paid_at
        last.amount = amount
        last.save(update_fields=["paid_at", "amount"])
        last.vault_entries.update(amount=amount, occurred_at=paid_at)
        return

    renewal = ServerRenewal.objects.create(
        project=project,
        paid_at=paid_at,
        amount=amount,
        duration=project.server_billing_cycle,
        next_payment_date=project.server_payment_due_date,
    )
    if add_to_vault:
        add_renewal_to_vault(renewal)
