from django.core.management.base import BaseCommand

from apps.notifications.services import run_daily_alerts


class Command(BaseCommand):
    help = "فحص عقود الصيانة والدفعات وإنشاء التنبيهات وإرسالها"

    def handle(self, *args, **options):
        created = run_daily_alerts()
        self.stdout.write(self.style.SUCCESS(f"Created {len(created)} notifications"))
