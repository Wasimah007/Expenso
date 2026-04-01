from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView
from . import views

router = DefaultRouter()
router.register(r"expenses", views.ExpenseViewSet, basename="expense")
router.register(r"approvals", views.ApprovalsViewSet, basename="approval")
router.register(r"disputes", views.DisputeViewSet, basename="dispute")

urlpatterns = [
    # Auth
    path("auth/register/", views.register_view, name="register"),
    path("auth/login/", views.login_view, name="login"),
    path("auth/token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("auth/azure/login/", views.azure_login, name="azure_login"),
    path("auth/azure/callback/", views.azure_callback, name="azure_callback"),

    # Profile
    path("profile/", views.ProfileView.as_view(), name="profile"),

    # Categories
    path("categories/", views.categories_view, name="categories"),

    # Team
    path("team/", views.team_view, name="team"),

    # ViewSets
    path("", include(router.urls)),
]
