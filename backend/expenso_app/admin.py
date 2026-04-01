from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import User, Expense, ExpenseCategory, ExpenseApproval, Dispute


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ["email", "full_name", "role", "department", "is_active", "date_joined"]
    list_filter = ["role", "is_active", "is_staff"]
    search_fields = ["email", "full_name"]
    ordering = ["-date_joined"]
    fieldsets = (
        (None, {"fields": ("email", "password")}),
        ("Personal Info", {"fields": ("full_name", "role", "department", "manager", "azure_oid")}),
        ("Notifications", {"fields": ("email_notifications", "push_notifications")}),
        ("Permissions", {"fields": ("is_active", "is_staff", "is_superuser", "groups", "user_permissions")}),
        ("Dates", {"fields": ("date_joined", "last_login")}),
    )
    add_fieldsets = (
        (None, {
            "classes": ("wide",),
            "fields": ("email", "full_name", "role", "password1", "password2"),
        }),
    )


@admin.register(ExpenseCategory)
class ExpenseCategoryAdmin(admin.ModelAdmin):
    list_display = ["name", "usage_limit", "is_active"]
    list_filter = ["is_active"]
    search_fields = ["name"]


class ExpenseApprovalInline(admin.TabularInline):
    model = ExpenseApproval
    extra = 0
    readonly_fields = ["timestamp"]


@admin.register(Expense)
class ExpenseAdmin(admin.ModelAdmin):
    list_display = ["name", "user", "category", "amount_inr", "currency", "status", "submission_date"]
    list_filter = ["status", "category", "currency"]
    search_fields = ["name", "user__email", "user__full_name"]
    ordering = ["-submission_date"]
    readonly_fields = ["submission_date", "updated_at"]
    inlines = [ExpenseApprovalInline]
    date_hierarchy = "submission_date"


@admin.register(Dispute)
class DisputeAdmin(admin.ModelAdmin):
    list_display = ["expense", "raised_by", "dispute_type", "status", "raised_on"]
    list_filter = ["status", "dispute_type"]
    search_fields = ["expense__name", "raised_by__email"]
    ordering = ["-raised_on"]
    readonly_fields = ["raised_on"]
