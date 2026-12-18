from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from django.db import transaction
from decimal import Decimal
import random
from datetime import date, timedelta
from api.models import Category, Transaction
from api.serializers import DEFAULT_CATEGORIES

User = get_user_model()


class Command(BaseCommand):
    help = "Seed demo user with sample categories and transactions."

    def add_arguments(self, parser):
        parser.add_argument("--reset", action="store_true", help="Delete existing demo user first.")

    def handle(self, *args, **options):
        username = "demo"
        password = "demo1234"

        with transaction.atomic():
            if options["reset"]:
                demo_user = User.objects.filter(username=username).first()
                if demo_user:
                    Transaction.objects.filter(user=demo_user).delete()
                    Category.objects.filter(user=demo_user).delete()
                    demo_user.delete()

            user, created = User.objects.get_or_create(
                username=username,
                defaults={
                    "email": "demo@example.com",
                    "full_name": "Demo User",
                    "phone": "1234567890",
                },
            )
            if created:
                user.set_password(password)
                user.save()
                Category.objects.bulk_create(
                    [Category(user=user, name=n, type=t)
                     for t, names in DEFAULT_CATEGORIES.items()
                     for n in names]
                )
                self.stdout.write(self.style.SUCCESS(f"Created demo user: {username} / {password}"))
            else:
                self.stdout.write(self.style.WARNING("Demo user already exists. Use --reset to recreate."))

            if Transaction.objects.filter(user=user).exists() and not options["reset"]:
                self.stdout.write(self.style.WARNING("Transactions already exist. Skipping sample data."))
                return

            income_cats = list(Category.objects.filter(user=user, type="INCOME"))
            expense_cats = list(Category.objects.filter(user=user, type="EXPENSE"))
            methods = ["CASH", "CARD", "BANK", "UPI"]

            today = date.today()
            txs = []
            for _ in range(60):
                d = today - timedelta(days=random.randint(0, 180))
                if random.random() < 0.35:
                    cat = random.choice(income_cats)
                    # Pesa za TSH (milioni/laki)
                    amt = Decimal(random.choice([500000, 1000000, 1500000, 2000000, 3000000]))
                else:
                    cat = random.choice(expense_cats)
                    # Pesa za TSH (maelfu/laki)
                    amt = Decimal(random.choice([5000, 10000, 25000, 50000, 100000, 200000, 500000]))
                txs.append(Transaction(
                    user=user,
                    category=cat,
                    type=cat.type,
                    amount=amt,
                    payment_method=random.choice(methods),
                    description=f"Sample {cat.name.lower()}",
                    date=d,
                    reference_number=f"REF{random.randint(10000, 99999)}",
                ))
            Transaction.objects.bulk_create(txs)
            self.stdout.write(self.style.SUCCESS(f"Seeded {len(txs)} transactions."))