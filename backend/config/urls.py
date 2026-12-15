from django.contrib import admin
from django.urls import include, path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView

from apps.accounts.views import CompanySettingsView, LoginView, MeView
from apps.clients.views import ClientViewSet
from apps.finance.views import (
    ExpenseViewSet,
    PaymentInstallmentViewSet,
    VaultSummaryView,
    VaultTransactionViewSet,
)
from apps.maintenance.views import MaintenanceContractViewSet
from apps.notifications.views import (
    CronAlertsView,
    DashboardView,
    NotificationViewSet,
    RunAlertsView,
)
from apps.projects.views import ProjectViewSet, ServerRenewalViewSet, ServerViewSet
from apps.whatsapp.views import WhatsAppContactViewSet, WhatsAppWebhookView

router = DefaultRouter()
router.register("clients", ClientViewSet)
router.register("projects", ProjectViewSet)
router.register("servers", ServerViewSet)
router.register("server-renewals", ServerRenewalViewSet)
router.register("maintenance", MaintenanceContractViewSet)
router.register("payments", PaymentInstallmentViewSet)
router.register("expenses", ExpenseViewSet)
router.register("vault", VaultTransactionViewSet, basename="vault")
router.register("notifications", NotificationViewSet)
router.register("whatsapp/contacts", WhatsAppContactViewSet, basename="whatsapp-contacts")

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/auth/login/", LoginView.as_view(), name="login"),
    path("api/auth/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("api/auth/me/", MeView.as_view(), name="me"),
    path("api/settings/company/", CompanySettingsView.as_view(), name="company-settings"),
    path("api/dashboard/", DashboardView.as_view(), name="dashboard"),
    path("api/vault/summary/", VaultSummaryView.as_view(), name="vault-summary"),
    path("api/alerts/run/", RunAlertsView.as_view(), name="run-alerts"),
    path("api/cron/alerts/", CronAlertsView.as_view(), name="cron-alerts"),
    path("api/whatsapp/webhook/", WhatsAppWebhookView.as_view(), name="whatsapp-webhook"),
    path("api/", include(router.urls)),
]
