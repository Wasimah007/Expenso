from django.db.models import Sum, Avg, Count, Q
from django.utils import timezone
from datetime import timedelta
from rest_framework import viewsets, status, generics
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
import requests as http_requests
from django.conf import settings

from .models import User, Expense, ExpenseCategory, Dispute
from .serializers import (
    ExpenseCategorySerializer,
    UserSerializer, ExpenseSerializer, ExpenseCreateSerializer,
    DisputeSerializer, StatsSerializer, TeamMemberSerializer,
)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def categories_view(request):
    """Return all active expense categories."""
    cats = ExpenseCategory.objects.filter(is_active=True).order_by("name")
    return Response(ExpenseCategorySerializer(cats, many=True).data)


def get_time_filter_date(time_filter):
    now = timezone.now()
    mapping = {
        "12 months": now - timedelta(days=365),
        "30 days": now - timedelta(days=30),
        "7 days": now - timedelta(days=7),
        "24 hours": now - timedelta(hours=24),
    }
    return mapping.get(time_filter, now - timedelta(days=365))


# ──────────────────────────────
# Auth Views
# ──────────────────────────────

@api_view(["POST"])
@permission_classes([AllowAny])
def register_view(request):
    email = request.data.get("email", "").strip().lower()
    password = request.data.get("password", "")
    full_name = request.data.get("full_name", "").strip()
    role = request.data.get("role", "employee")
    department = request.data.get("department", "")
    manager_email = request.data.get("manager_email", "").strip().lower()

    # Validation
    if not email or not password or not full_name:
        return Response({"detail": "email, password and full_name are required"}, status=400)

    if User.objects.filter(email=email).exists():
        return Response({"email": ["A user with this email already exists."]}, status=400)

    if len(password) < 8:
        return Response({"detail": "Password must be at least 8 characters"}, status=400)

    # Resolve manager
    manager = None
    if manager_email:
        try:
            manager = User.objects.get(email=manager_email)
        except User.DoesNotExist:
            pass  # silently skip if manager not found

    user = User.objects.create_user(
        email=email,
        password=password,
        full_name=full_name,
        role=role,
        department=department,
        manager=manager,
    )

    refresh = RefreshToken.for_user(user)
    return Response({
        "access": str(refresh.access_token),
        "refresh": str(refresh),
        "user": UserSerializer(user).data,
    }, status=status.HTTP_201_CREATED)


@api_view(["POST"])
@permission_classes([AllowAny])
def login_view(request):
    from django.contrib.auth import authenticate
    email = request.data.get("email")
    password = request.data.get("password")
    user = authenticate(request, username=email, password=password)
    if not user:
        return Response({"detail": "Invalid credentials"}, status=status.HTTP_401_UNAUTHORIZED)
    refresh = RefreshToken.for_user(user)
    return Response({
        "access": str(refresh.access_token),
        "refresh": str(refresh),
        "user": UserSerializer(user).data,
    })


@api_view(["GET"])
@permission_classes([AllowAny])
def azure_login(request):
    """Redirect to Azure AD OAuth2 authorization endpoint."""
    params = {
        "client_id": settings.AZURE_AD_CLIENT_ID,
        "response_type": "code",
        "redirect_uri": settings.AZURE_AD_REDIRECT_URI,
        "response_mode": "query",
        "scope": "openid profile email User.Read",
        "state": "random_state",
    }
    auth_url = f"https://login.microsoftonline.com/{settings.AZURE_AD_TENANT_ID}/oauth2/v2.0/authorize"
    query = "&".join(f"{k}={v}" for k, v in params.items())
    from django.shortcuts import redirect
    return redirect(f"{auth_url}?{query}")


@api_view(["GET"])
@permission_classes([AllowAny])
def azure_callback(request):
    """Handle Azure AD OAuth2 callback and issue JWT."""
    code = request.GET.get("code")
    if not code:
        return Response({"detail": "No code provided"}, status=400)

    # Exchange code for tokens
    token_url = f"https://login.microsoftonline.com/{settings.AZURE_AD_TENANT_ID}/oauth2/v2.0/token"
    data = {
        "client_id": settings.AZURE_AD_CLIENT_ID,
        "client_secret": settings.AZURE_AD_CLIENT_SECRET,
        "code": code,
        "redirect_uri": settings.AZURE_AD_REDIRECT_URI,
        "grant_type": "authorization_code",
    }
    token_res = http_requests.post(token_url, data=data)
    if not token_res.ok:
        return Response({"detail": "Azure token exchange failed"}, status=400)

    tokens = token_res.json()
    access_token = tokens.get("access_token")

    # Fetch user info from Microsoft Graph
    graph_res = http_requests.get(
        "https://graph.microsoft.com/v1.0/me",
        headers={"Authorization": f"Bearer {access_token}"}
    )
    if not graph_res.ok:
        return Response({"detail": "Failed to fetch user from Graph API"}, status=400)

    ms_user = graph_res.json()
    email = ms_user.get("mail") or ms_user.get("userPrincipalName")
    full_name = ms_user.get("displayName", email)
    azure_oid = ms_user.get("id")

    # Get or create local user
    user, created = User.objects.get_or_create(
        azure_oid=azure_oid,
        defaults={"email": email, "full_name": full_name, "azure_oid": azure_oid}
    )
    if not created and user.email != email:
        user.email = email
        user.save()

    refresh = RefreshToken.for_user(user)
    frontend_url = settings.FRONTEND_URL
    return Response({"access": str(refresh.access_token), "refresh": str(refresh), "user": UserSerializer(user).data})


# ──────────────────────────────
# Profile
# ──────────────────────────────

class ProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user


# ──────────────────────────────
# Expenses
# ──────────────────────────────

class ExpenseViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]

    def get_serializer_class(self):
        if self.action == "create":
            return ExpenseCreateSerializer
        return ExpenseSerializer

    def get_queryset(self):
        user = self.request.user
        qs = Expense.objects.filter(user=user).select_related("category", "user").prefetch_related("approvals")

        time_filter = self.request.query_params.get("time_filter", "12 months")
        since = get_time_filter_date(time_filter)
        qs = qs.filter(submission_date__gte=since)

        status_filter = self.request.query_params.get("status")
        if status_filter:
            qs = qs.filter(status=status_filter)

        return qs

    @action(detail=False, methods=["get"])
    def stats(self, request):
        try:
            user = request.user
            expenses = Expense.objects.filter(user=user)

            pending = expenses.filter(status="pending").count()
            paid = expenses.filter(status="paid").count()
            rejected = expenses.filter(status="rejected").count()

            common_cat = (
                expenses.exclude(category=None)
                .values("category__name")
                .annotate(total=Count("id"))
                .order_by("-total")
                .first()
            )
            common_category = common_cat["category__name"] if common_cat else "—"

            avg_days = 0.0
            approved = expenses.filter(status__in=["paid", "approved_finance", "approved_manager"])
            if approved.exists():
                total_days = sum(
                    (e.updated_at - e.submission_date).days
                    for e in approved
                )
                avg_days = round(total_days / approved.count(), 1)

            # Policy compliance: expenses within category usage limit
            total = expenses.count()
            within_policy = 0
            if total > 0:
                for exp in expenses.select_related("category"):
                    limit = exp.category.usage_limit if exp.category else None
                    if limit is None or exp.amount_inr <= limit:
                        within_policy += 1
            policy_compliance = round((within_policy / total) * 100) if total > 0 else 100

            return Response({
                "pending": pending, "paid": paid, "rejected": rejected,
                "commonCategory": common_category,
                "avgApprovalDays": avg_days,
                "policyCompliance": policy_compliance,
            })
        except Exception as e:
            return Response({
                "pending": 0, "paid": 0, "rejected": 0,
                "commonCategory": "—", "avgApprovalDays": 0, "policyCompliance": 100,
            })

    @action(detail=False, methods=["get"])
    def chart(self, request):
        """Monthly spending trend."""
        user = request.user
        time_filter = request.query_params.get("time_filter", "12 months")
        since = get_time_filter_date(time_filter)

        from django.db.models.functions import TruncMonth
        data = (
            Expense.objects.filter(user=user, submission_date__gte=since)
            .annotate(month=TruncMonth("submission_date"))
            .values("month")
            .annotate(value=Sum("amount_inr"))
            .order_by("month")
        )
        return Response([{"month": d["month"].strftime("%b %Y"), "value": float(d["value"] or 0)} for d in data])


# ──────────────────────────────
# Approvals (Manager View)
# ──────────────────────────────

class ApprovalsViewSet(viewsets.ViewSet):
    permission_classes = [IsAuthenticated]

    def list(self, request):
        """Get all team expense requests for manager (includes own expenses for testing)."""
        user = request.user
        time_filter = request.query_params.get("time_filter", "12 months")
        since = get_time_filter_date(time_filter)

        team_ids = list(User.objects.filter(manager=user).values_list("id", flat=True))
        # Also include manager own expenses if they have no team yet (for demo/testing)
        all_ids = team_ids if team_ids else [user.id]
        qs = Expense.objects.filter(user_id__in=all_ids, submission_date__gte=since).select_related("user", "category")

        serializer = ExpenseSerializer(qs, many=True, context={"request": request})
        return Response(serializer.data)

    @action(detail=False, methods=["get"], url_path="stats")
    def stats(self, request):
        user = request.user
        team_ids = list(User.objects.filter(manager=user).values_list("id", flat=True))
        all_ids = team_ids if team_ids else [user.id]
        expenses = Expense.objects.filter(user_id__in=all_ids)
        return Response({
            "allClaims": expenses.count(),
            "paidClaims": expenses.filter(status="paid").count(),
            "pendingClaims": expenses.filter(status="pending").count(),
            "rejectedClaims": expenses.filter(status="rejected").count(),
            "teamMembers": len(team_ids),
        })

    @action(detail=True, methods=["post"])
    def approve(self, request, pk=None):
        expense = Expense.objects.get(pk=pk)
        if expense.user.manager != request.user:
            return Response({"detail": "Not authorized"}, status=403)
        expense.status = "approved_manager"
        expense.save()
        from .models import ExpenseApproval
        ExpenseApproval.objects.update_or_create(
            expense=expense, stage="manager",
            defaults={"approver": request.user, "approved": True, "comment": request.data.get("comment", "")},
        )
        return Response({"status": "approved"})

    @action(detail=True, methods=["post"])
    def reject(self, request, pk=None):
        expense = Expense.objects.get(pk=pk)
        if expense.user.manager != request.user:
            return Response({"detail": "Not authorized"}, status=403)
        expense.status = "rejected"
        expense.save()
        from .models import ExpenseApproval
        ExpenseApproval.objects.update_or_create(
            expense=expense, stage="manager",
            defaults={"approver": request.user, "approved": False, "comment": request.data.get("reason", "")},
        )
        return Response({"status": "rejected"})


# ──────────────────────────────
# My Team
# ──────────────────────────────

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def team_view(request):
    user = request.user
    search = request.query_params.get("search", "")
    team_qs = User.objects.filter(manager=user)
    if search:
        team_qs = team_qs.filter(Q(full_name__icontains=search) | Q(email__icontains=search))

    result = []
    for member in team_qs:
        latest_expense = member.expenses.first()
        if latest_expense:
            result.append({
                "id": str(member.id),
                "employee_name": member.full_name,
                "employee_email": member.email,
                "submission_date": latest_expense.submission_date,
                "total_amount": float(latest_expense.amount_inr),
                "expense_name": latest_expense.name,
                "current_status": latest_expense.get_status_display(),
            })

    return Response(result)


# ──────────────────────────────
# Disputes
# ──────────────────────────────

class DisputeViewSet(viewsets.ModelViewSet):
    serializer_class = DisputeSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        qs = Dispute.objects.filter(raised_by=user).select_related("expense", "expense__category", "rejected_by")
        time_filter = self.request.query_params.get("time_filter", "12 months")
        since = get_time_filter_date(time_filter)
        qs = qs.filter(raised_on__gte=since)
        status_filter = self.request.query_params.get("status")
        if status_filter:
            qs = qs.filter(status=status_filter)
        type_filter = self.request.query_params.get("type")
        if type_filter:
            qs = qs.filter(dispute_type=type_filter)
        return qs
