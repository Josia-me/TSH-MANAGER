from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from api.recurring import generate_recurring_for_user

User = get_user_model()

class Command(BaseCommand):
    help = "Generate recurring budget transactions for users (runs on/after the 23rd)."

    def handle(self, *args, **options):
        total = 0
        for user in User.objects.all():
            created = generate_recurring_for_user(user, force=False)
            total += len(created)
            if created:
                self.stdout.write(
                    self.style.SUCCESS(f"{user.username}: created {len(created)} transactions")
                )
        self.stdout.write(self.style.SUCCESS(f"Total created: {total}"))