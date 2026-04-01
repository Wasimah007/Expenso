"""
Management command to update category usage limits.

Usage examples:
  # Set ALL categories to ₹35,000:
  python manage.py update_limits --all 35000

  # Set a specific category:
  python manage.py update_limits --category "Office Supplies" --limit 35000

  # List current limits:
  python manage.py update_limits --list
"""

from django.core.management.base import BaseCommand
from expenso_app.models import ExpenseCategory


class Command(BaseCommand):
    help = "Update expense category usage limits"

    def add_arguments(self, parser):
        parser.add_argument("--all", type=int, metavar="AMOUNT",
                            help="Set all categories to this limit")
        parser.add_argument("--category", type=str, metavar="NAME",
                            help="Category name to update")
        parser.add_argument("--limit", type=int, metavar="AMOUNT",
                            help="Limit amount for --category")
        parser.add_argument("--list", action="store_true",
                            help="List current category limits")

    def handle(self, *args, **options):
        if options["list"]:
            cats = ExpenseCategory.objects.all().order_by("name")
            self.stdout.write(self.style.SUCCESS("\nCurrent Category Limits:"))
            self.stdout.write("-" * 40)
            for c in cats:
                self.stdout.write(f"  {c.name:<30} ₹{c.usage_limit:>10,.0f}")
            return

        if options["all"]:
            amount = options["all"]
            updated = ExpenseCategory.objects.update(usage_limit=amount)
            self.stdout.write(self.style.SUCCESS(
                f"✅ Updated {updated} categories to ₹{amount:,}"
            ))
            return

        if options["category"] and options["limit"]:
            name = options["category"]
            limit = options["limit"]
            try:
                cat = ExpenseCategory.objects.get(name__iexact=name)
                cat.usage_limit = limit
                cat.save()
                self.stdout.write(self.style.SUCCESS(
                    f"✅ Updated '{cat.name}' limit to ₹{limit:,}"
                ))
            except ExpenseCategory.DoesNotExist:
                self.stdout.write(self.style.ERROR(f"Category '{name}' not found"))
                cats = ExpenseCategory.objects.values_list("name", flat=True)
                self.stdout.write("Available: " + ", ".join(cats))
            return

        self.stdout.write(self.style.WARNING(
            "Usage:\n"
            "  python manage.py update_limits --list\n"
            "  python manage.py update_limits --all 35000\n"
            "  python manage.py update_limits --category 'Office Supplies' --limit 35000"
        ))
