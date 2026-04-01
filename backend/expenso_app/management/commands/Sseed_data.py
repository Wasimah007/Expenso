"""
Management command: seed initial categories and a demo manager + employee.
Usage: python manage.py seed_data
"""

from django.core.management.base import BaseCommand
from expenso_app.models import User, ExpenseCategory


CATEGORIES = [
    ("Office Supplies", 30000),
    ("Travel", 100000),
    ("Meals & Entertainment", 15000),
    ("Software & Subscriptions", 50000),
    ("Training & Education", 80000),
    ("Marketing", 200000),
    ("Equipment", 500000),
    ("Other", 10000),
]


class Command(BaseCommand):
    help = "Seed initial data: categories and demo users"

    def handle(self, *args, **options):
        # Categories
        for name, limit in CATEGORIES:
            obj, created = ExpenseCategory.objects.get_or_create(
                name=name, defaults={"usage_limit": limit}
            )
            self.stdout.write(f"{'Created' if created else 'Exists'}: {name}")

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
