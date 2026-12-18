from django.contrib.auth import get_user_model
from django.db.models import Sum, Count
from django.db.models.functions import TruncMonth
from rest_framework import status, viewsets
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import SearchFilter, OrderingFilter
from drf_spectacular.utils import extend_schema
from datetime import date
from django.http import HttpResponse
import csv

from .models import Category, Transaction
from .serializers import (
    RegisterSerializer,
    UserSerializer,
    CategorySerializer,
    TransactionSerializer,
)
from .permissions import IsOwner
from .recurring import apply_recurring_budgets
from .pdf_report import generate_monthly_pdf

User = get_user_model()


# ---------- AUTH ----------
@extend_schema(request=RegisterSerializer, responses={201: UserSerializer})
@api_view(["POST"])
@permission_classes([AllowAny])
def register_view(request):
    serializer = RegisterSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    user = serializer.save()
    refresh = RefreshToken.for_user(user)
    return Response(
        {
            "user": UserSerializer(user, context={"request": request}).data,
            "access": str(refresh.access_token),
            "refresh": str(refresh),
        },
        status=status.HTTP_201_CREATED,
    )


@extend_schema(responses={200: UserSerializer})
@api_view(["GET", "PUT", "PATCH"])
@permission_classes([IsAuthenticated])
def me_view(request):
    if request.method in ["PUT", "PATCH"]:
        serializer = UserSerializer(
            request.user,
            data=request.data,
            partial=True,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)
    return Response(UserSerializer(request.user, context={"request": request}).data)


# ---------- CATEGORIES ----------
class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.none()
    serializer_class = CategorySerializer
    permission_classes = [IsAuthenticated, IsOwner]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ["type"]
    search_fields = ["name"]
    ordering_fields = ["name", "type"]
    ordering = ["name"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Category.objects.none()
        return Category.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


# ---------- TRANSACTIONS ----------
class TransactionViewSet(viewsets.ModelViewSet):
    queryset = Transaction.objects.none()
    serializer_class = TransactionSerializer
    permission_classes = [IsAuthenticated, IsOwner]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    search_fields = ["description", "reference_number", "category__name"]
    ordering_fields = ["date", "amount", "created_at"]
    ordering = ["-date", "-created_at"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Transaction.objects.none()
        qs = Transaction.objects.filter(user=self.request.user).select_related("category")
        params = self.request.query_params
        if params.get("type"):
            qs = qs.filter(type=params["type"])
        if params.get("category"):
            qs = qs.filter(category_id=params["category"])
        if params.get("date_from"):
            qs = qs.filter(date__gte=params["date_from"])
        if params.get("date_to"):
            qs = qs.filter(date__lte=params["date_to"])
        return qs

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


# ---------- RECURRING TRIGGER ----------
@extend_schema(responses={200: dict})
@api_view(["POST"])
@permission_classes([IsAuthenticated])
def trigger_recurring(request):
    applied = apply_recurring_budgets(request.user, force=True)
    return Response({
        "applied_count": len(applied),
        "message": f"Bajeti za mwezi zimewekwa kwa categories {len(applied)} (bila kuongeza matumizi).",
    })


# ---------- DASHBOARD ----------
@extend_schema(responses={200: dict})
@api_view(["GET"])
@permission_classes([IsAuthenticated])
def dashboard_summary(request):
    user = request.user
    apply_recurring_budgets(user)

    qs = Transaction.objects.filter(user=user)

    total_income = qs.filter(type="INCOME").aggregate(s=Sum("amount"))["s"] or 0
    total_expense = qs.filter(type="EXPENSE").aggregate(s=Sum("amount"))["s"] or 0
    balance = total_income - total_expense

    recent = qs.select_related("category").order_by("-date", "-created_at")[:5]
    recent_data = TransactionSerializer(recent, many=True).data

    monthly = (
        qs.annotate(month=TruncMonth("date"))
        .values("month", "type")
        .annotate(total=Sum("amount"))
        .order_by("month")
    )
    monthly_map = {}
    for row in monthly:
        m = row["month"].strftime("%Y-%m")
        monthly_map.setdefault(m, {"month": m, "income": 0, "expense": 0})
        if row["type"] == "INCOME":
            monthly_map[m]["income"] = float(row["total"])
        else:
            monthly_map[m]["expense"] = float(row["total"])
    monthly_breakdown = sorted(monthly_map.values(), key=lambda x: x["month"])

    by_cat = (
        qs.values("category__name", "type")
        .annotate(total=Sum("amount"))
        .order_by("-total")
    )
    category_breakdown = [
        {"category": row["category__name"], "type": row["type"], "total": float(row["total"])}
        for row in by_cat
    ]

    today = date.today()
    this_month_start = today.replace(day=1)
    if this_month_start.month == 1:
        last_month_start = this_month_start.replace(year=this_month_start.year - 1, month=12)
    else:
        last_month_start = this_month_start.replace(month=this_month_start.month - 1)
    last_month_end = this_month_start

    def month_totals(start, end):
        sub = qs.filter(date__gte=start, date__lt=end)
        inc = sub.filter(type="INCOME").aggregate(s=Sum("amount"))["s"] or 0
        exp = sub.filter(type="EXPENSE").aggregate(s=Sum("amount"))["s"] or 0
        return {
            "income": float(inc),
            "expense": float(exp),
            "balance": float(inc) - float(exp),
        }

    this_month = month_totals(this_month_start, today)
    last_month = month_totals(last_month_start, last_month_end)

    def pct_change(current, previous):
        if previous == 0:
            return 100.0 if current > 0 else 0.0
        return round(((current - previous) / abs(previous)) * 100, 1)

    month_comparison = {
        "this_month": this_month,
        "last_month": last_month,
        "change": {
            "income_pct": pct_change(this_month["income"], last_month["income"]),
            "expense_pct": pct_change(this_month["expense"], last_month["expense"]),
            "balance_pct": pct_change(this_month["balance"], last_month["balance"]),
        },
    }

    expense_categories = Category.objects.filter(
        user=user, type="EXPENSE", monthly_budget__isnull=False
    )
    budget_alerts = []
    for cat in expense_categories:
        spent = (
            qs.filter(
                category=cat,
                date__gte=this_month_start,
                date__lte=today,
            ).aggregate(s=Sum("amount"))["s"]
            or 0
        )
        budget = cat.monthly_budget or 0
        if budget > 0:
            pct = round((float(spent) / float(budget)) * 100, 1)
        else:
            pct = 0.0

        if pct > 100:
            alert_status = "over"
        elif pct >= 100:
            alert_status = "limit"
        elif pct >= 80:
            alert_status = "warning"
        else:
            alert_status = "ok"

        budget_alerts.append(
            {
                "category_id": cat.id,
                "category": cat.name,
                "budget": float(budget),
                "spent": float(spent),
                "remaining": float(budget) - float(spent),
                "percentage": pct,
                "status": alert_status,
            }
        )

    budget_alerts.sort(key=lambda x: x["percentage"], reverse=True)

    return Response(
        {
            "total_income": float(total_income),
            "total_expense": float(total_expense),
            "balance": float(balance),
            "recent_transactions": recent_data,
            "monthly_breakdown": monthly_breakdown,
            "category_breakdown": category_breakdown,
            "month_comparison": month_comparison,
            "budget_alerts": budget_alerts,
        }
    )


# ---------- REPORTS ----------
@extend_schema(responses={200: dict})
@api_view(["GET"])
@permission_classes([IsAuthenticated])
def monthly_report(request):
    user = request.user
    qs = Transaction.objects.filter(user=user)
    if request.query_params.get("year"):
        qs = qs.filter(date__year=request.query_params["year"])

    monthly = (
        qs.annotate(month=TruncMonth("date"))
        .values("month", "type")
        .annotate(total=Sum("amount"))
        .order_by("month")
    )
    result = {}
    for row in monthly:
        m = row["month"].strftime("%Y-%m")
        result.setdefault(m, {"month": m, "income": 0, "expense": 0})
        result[m][row["type"].lower()] = float(row["total"])
    return Response(sorted(result.values(), key=lambda x: x["month"]))


@extend_schema(responses={200: dict})
@api_view(["GET"])
@permission_classes([IsAuthenticated])
def category_report(request):
    user = request.user
    qs = Transaction.objects.filter(user=user)

    if request.query_params.get("year"):
        qs = qs.filter(date__year=request.query_params["year"])

    if request.query_params.get("type"):
        qs = qs.filter(type=request.query_params["type"].upper())

    rows = (
        qs.values("category__name", "category_id", "type")
        .annotate(total=Sum("amount"), count=Count("id"))
        .order_by("-total")
    )
    return Response(
        [
            {
                "category_id": r["category_id"],
                "category": r["category__name"],
                "type": r["type"],
                "total": float(r["total"]),
                "count": r["count"],
            }
            for r in rows
        ]
    )


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def monthly_report_pdf(request):
    """Download PDF ya mwezi (year, month, lang)."""
    year = int(request.query_params.get("year") or date.today().year)
    month = int(request.query_params.get("month") or date.today().month)
    lang = (request.query_params.get("lang") or "sw").lower()
    if lang not in ["sw", "en"]:
        lang = "sw"

    pdf_bytes = generate_monthly_pdf(request.user, year, month, lang=lang)
    response = HttpResponse(pdf_bytes, content_type="application/pdf")
    filename = f"TSH-Report-{year}-{month:02d}-{lang.upper()}.pdf"
    response["Content-Disposition"] = f'attachment; filename="{filename}"'
    return response


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def transactions_csv(request):
    """Export transactions to CSV (respects same filters as TransactionViewSet)."""
    qs = Transaction.objects.filter(user=request.user).select_related("category")

    params = request.query_params
    if params.get("type"):
        qs = qs.filter(type=params["type"])
    if params.get("category"):
        qs = qs.filter(category_id=params["category"])
    if params.get("date_from"):
        qs = qs.filter(date__gte=params["date_from"])
    if params.get("date_to"):
        qs = qs.filter(date__lte=params["date_to"])
    if params.get("search"):
        qs = qs.filter(
            description__icontains=params["search"]
        ) | qs.filter(reference_number__icontains=params["search"])

    qs = qs.order_by("-date", "-created_at")

    response = HttpResponse(content_type="text/csv")
    response["Content-Disposition"] = 'attachment; filename="transactions.csv"'

    writer = csv.writer(response)
    writer.writerow(["Date", "Type", "Category", "Amount (TSH)", "Payment Method", "Description", "Reference"])
    for t in qs:
        writer.writerow([
            t.date.strftime("%Y-%m-%d"),
            t.type,
            t.category.name,
            float(t.amount),
            t.payment_method,
            t.description or "",
            t.reference_number or "",
        ])
    return response