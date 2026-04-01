"""
Management command: seed initial categories and a demo manager + employee.
Usage: python manage.py seed_data
"""

from django.core.management.base import BaseCommand
from expenso_app.models import User, ExpenseCategory


# Default usage limit for all categories (change this value to update limits)
DEFAULT_USAGE_LIMIT = 35000

CATEGORIES = [
    ("Office Supplies", DEFAULT_USAGE_LIMIT),
    ("Travel", DEFAULT_USAGE_LIMIT),
    ("Meals & Entertainment", DEFAULT_USAGE_LIMIT),
    ("Software & Subscriptions", DEFAULT_USAGE_LIMIT),
    ("Training & Education", DEFAULT_USAGE_LIMIT),
    ("Marketing", DEFAULT_USAGE_LIMIT),
    ("Equipment", DEFAULT_USAGE_LIMIT),
    ("Other", DEFAULT_USAGE_LIMIT),
]


class Command(BaseCommand):
    help = "Seed initial data: categories and demo users"

    def handle(self, *args, **options):
        # Categories - update limits if already exist
        for name, limit in CATEGORIES:
            obj, created = ExpenseCategory.objects.get_or_create(
                name=name, defaults={"usage_limit": limit}
            )
            if not created:
                obj.usage_limit = limit
                obj.save()
            self.stdout.write(f"{'Created' if created else 'Updated'}: {name} (limit: ₹{limit:,})")

        # Demo manager
        manager, created = User.objects.get_or_create(
            email="waseem.a@kiits.in",
            defaults={
                "full_name": "Waseem Ahmad Reegoo",
                "role": "manager",
                "department": "Engineering",
            },
        )
        if created:
            manager.set_password("Manager@123")
            manager.save()
            self.stdout.write(self.style.SUCCESS("Created manager: waseem.a@kiits.in / Manager@123"))
        else:
            self.stdout.write("Manager already exists")

        # Demo employee
        employee, created = User.objects.get_or_create(
            email="employee@kiits.in",
            defaults={
                "full_name": "Demo Employee",
                "role": "employee",
                "department": "Engineering",
                "manager": manager,
            },
        )
        if created:
            employee.set_password("Employee@123")
            employee.save()
            self.stdout.write(self.style.SUCCESS("Created employee: employee@kiits.in / Employee@123"))
        else:
            self.stdout.write("Employee already exists")

        # Demo finance user
        finance, created = User.objects.get_or_create(
            email="finance@kiits.in",
            defaults={
                "full_name": "Finance Dept",
                "role": "finance",
                "department": "Finance",
            },
        )
        if created:
            finance.set_password("Finance@123")
            finance.save()
            self.stdout.write(self.style.SUCCESS("Created finance: finance@kiits.in / Finance@123"))

        self.stdout.write(self.style.SUCCESS("\n✅ Seed complete!"))
