from django.db import models
from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.utils import timezone
import uuid


class UserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra):
        if not email:
            raise ValueError("Email is required")
        email = self.normalize_email(email)
        user = self.model(email=email, **extra)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password, **extra):
        extra.setdefault("is_staff", True)
        extra.setdefault("is_superuser", True)
        extra.setdefault("role", "admin")
        return self.create_user(email, password, **extra)


class User(AbstractBaseUser, PermissionsMixin):
    ROLE_CHOICES = [("employee", "Employee"), ("manager", "Manager"), ("finance", "Finance"), ("admin", "Admin")]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email = models.EmailField(unique=True)
    full_name = models.CharField(max_length=150)
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default="employee")
    department = models.CharField(max_length=100, blank=True)
    manager = models.ForeignKey("self", null=True, blank=True, on_delete=models.SET_NULL, related_name="team_members")
    azure_oid = models.CharField(max_length=100, blank=True, null=True, unique=True)  # Azure AD Object ID
    email_notifications = models.BooleanField(default=True)
    push_notifications = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    date_joined = models.DateTimeField(default=timezone.now)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["full_name"]
    objects = UserManager()

    class Meta:
        db_table = "users"

    def __str__(self):
        return f"{self.full_name} <{self.email}>"


class ExpenseCategory(models.Model):
    name = models.CharField(max_length=100, unique=True)
    usage_limit = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = "expense_categories"

    def __str__(self):
        return self.name


class Expense(models.Model):
    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("approved_manager", "Approved by Manager"),
        ("approved_finance", "Approved by Finance"),
        ("paid", "Paid"),
        ("rejected", "Rejected"),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="expenses")
    name = models.CharField(max_length=50)
    category = models.ForeignKey(ExpenseCategory, on_delete=models.SET_NULL, null=True, related_name="expenses")
    claim_amount = models.DecimalField(max_digits=12, decimal_places=2)
    currency = models.CharField(max_length=10, default="INR")
    amount_inr = models.DecimalField(max_digits=12, decimal_places=2)
    start_date = models.DateField()
    end_date = models.DateField(null=True, blank=True)
    description = models.TextField(max_length=200)
    receipt = models.FileField(upload_to="receipts/%Y/%m/", null=True, blank=True)
    no_receipt = models.BooleanField(default=False)
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default="pending")
    submission_date = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    usage_limit = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)

    class Meta:
        db_table = "expenses"
        ordering = ["-submission_date"]

    def __str__(self):
        return f"{self.name} - {self.user.full_name}"

    @property
    def approvals_count(self):
        return self.approvals.filter(approved=True).count()


class ExpenseApproval(models.Model):
    STAGE_CHOICES = [("manager", "Manager"), ("finance", "Finance Dept"), ("payment", "Payment Release")]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    expense = models.ForeignKey(Expense, on_delete=models.CASCADE, related_name="approvals")
    approver = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name="approvals_given")
    stage = models.CharField(max_length=20, choices=STAGE_CHOICES)
    approved = models.BooleanField(null=True)  # None = pending, True = approved, False = rejected
    comment = models.TextField(blank=True)
    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "expense_approvals"
        unique_together = ("expense", "stage")


class Dispute(models.Model):
    STATUS_CHOICES = [("pending", "Pending"), ("resolved", "Resolved"), ("closed", "Closed")]
    TYPE_CHOICES = [("amount", "Amount"), ("category", "Category"), ("policy", "Policy"), ("other", "Other")]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    expense = models.ForeignKey(Expense, on_delete=models.CASCADE, related_name="disputes")
    raised_by = models.ForeignKey(User, on_delete=models.CASCADE, related_name="disputes_raised")
    rejected_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name="disputes_triggered", blank=True)
    dispute_type = models.CharField(max_length=20, choices=TYPE_CHOICES)
    rejection_reason = models.TextField(blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending")
    raised_on = models.DateTimeField(auto_now_add=True)
    resolved_on = models.DateTimeField(null=True, blank=True)
    resolution_notes = models.TextField(blank=True)

    class Meta:
        db_table = "disputes"
        ordering = ["-raised_on"]
