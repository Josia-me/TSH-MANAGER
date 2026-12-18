from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from . import views

router = DefaultRouter()
router.register("categories", views.CategoryViewSet, basename="category")
router.register("transactions", views.TransactionViewSet, basename="transaction")

urlpatterns = [
    path("auth/register/", views.register_view, name="register"),
    path("auth/login/", TokenObtainPairView.as_view(), name="login"),
    path("auth/refresh/", TokenRefreshView.as_view(), name="refresh"),
    path("auth/me/", views.me_view, name="me"),
    path("dashboard/summary/", views.dashboard_summary, name="dashboard-summary"),
    path("reports/monthly/", views.monthly_report, name="report-monthly"),
    path("reports/category/", views.category_report, name="report-category"),
    path("", include(router.urls)),
    path("recurring/trigger/", views.trigger_recurring, name="recurring-trigger"),
    path("reports/monthly/pdf/", views.monthly_report_pdf, name="report-monthly-pdf"),
    path("transactions/export/csv/", views.transactions_csv, name="transactions-csv"),
]