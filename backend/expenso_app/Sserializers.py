from rest_framework import serializers
from .models import User, Expense, ExpenseCategory, ExpenseApproval, Dispute


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "email", "full_name", "role", "department",
                  "email_notifications", "push_notifications"]
        read_only_fields = ["id"]


class ExpenseCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = ExpenseCategory
        fields = ["id", "name", "usage_limit"]


class ExpenseApprovalSerializer(serializers.ModelSerializer):
    approver_name = serializers.CharField(source="approver.full_name", read_only=True)

    class Meta:
        model = ExpenseApproval
        fields = ["id", "stage", "approved", "comment", "timestamp", "approver_name"]


class ExpenseSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)
    employee_name = serializers.CharField(source="user.full_name", read_only=True)
    employee_email = serializers.CharField(source="user.email", read_only=True)
    approvals_count = serializers.IntegerField(read_only=True)
    approvals = ExpenseApprovalSerializer(many=True, read_only=True)
    usage_limit = serializers.DecimalField(source="category.usage_limit", max_digits=12, decimal_places=2, read_only=True)
    receipt_url = serializers.SerializerMethodField()

    class Meta:
        model = Expense
        fields = [
            "id", "name", "category", "category_name", "claim_amount", "currency",
            "amount_inr", "start_date", "end_date", "description", "receipt_url",
            "no_receipt", "status", "submission_date", "employee_name",
            "employee_email", "approvals_count", "approvals", "usage_limit",
        ]
        read_only_fields = ["id", "submission_date", "status"]

    def get_receipt_url(self, obj):
        if obj.receipt:
            request = self.context.get("request")
            return request.build_absolute_uri(obj.receipt.url) if request else obj.receipt.url
        return None

    def create(self, validated_data):
        validated_data["user"] = self.context["request"].user
        return super().create(validated_data)


class ExpenseCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Expense
        fields = [
            "name", "category", "claim_amount", "currency",
            "amount_inr", "start_date", "end_date", "description",
            "receipt", "no_receipt",
        ]

    def validate_name(self, value):
        if len(value) > 50:
            raise serializers.ValidationError("Max 50 characters")
        return value

    def validate_description(self, value):
        if len(value) > 200:
            raise serializers.ValidationError("Max 200 characters")
        return value

    def validate(self, data):
        if not data.get("no_receipt") and not data.get("receipt"):
            raise serializers.ValidationError({"receipt": "Upload a receipt or check 'Don't have receipt'"})
        return data

    def create(self, validated_data):
        validated_data["user"] = self.context["request"].user
        return super().create(validated_data)


class DisputeSerializer(serializers.ModelSerializer):
    expense_name = serializers.CharField(source="expense.name", read_only=True)
    category = serializers.CharField(source="expense.category.name", read_only=True)
    amount = serializers.DecimalField(source="expense.amount_inr", max_digits=12, decimal_places=2, read_only=True)
    rejected_by_name = serializers.CharField(source="rejected_by.full_name", read_only=True)

    class Meta:
        model = Dispute
        fields = [
            "id", "expense_name", "dispute_type", "category", "raised_on",
            "amount", "rejected_by_name", "rejection_reason", "status",
        ]


class StatsSerializer(serializers.Serializer):
    pending = serializers.IntegerField()
    paid = serializers.IntegerField()
    rejected = serializers.IntegerField()
    commonCategory = serializers.CharField()
    avgApprovalDays = serializers.FloatField()
    policyCompliance = serializers.IntegerField()


class TeamMemberSerializer(serializers.Serializer):
    id = serializers.UUIDField()
    employee_name = serializers.CharField()
    employee_email = serializers.EmailField()
    submission_date = serializers.DateTimeField()
    total_amount = serializers.DecimalField(max_digits=12, decimal_places=2)
    expense_name = serializers.CharField()
    current_status = serializers.CharField()
