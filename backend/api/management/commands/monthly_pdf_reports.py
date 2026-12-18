# backend/api/management/commands/monthly_pdf_reports.py
from datetime import date, timedelta
import os

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand

from api.pdf_report import generate_monthly_pdf

User = get_user_model()


class Command(BaseCommand):
    help = "Generate monthly PDF reports for users (default: previous month)."

    def add_arguments(self, parser):
        parser.add_argument(
            "--lang",
            choices=["sw", "en", "both"],
            default="both",
            help="Language ya PDF: sw, en, au both (default: both).",
        )
        parser.add_argument(
            "--user",
            default=None,
            help="Username ya mtumiaji mmoja tu (default: watumiaji wote).",
        )
        parser.add_argument(
            "--year",
            type=int,
            default=None,
            help="Mwaka maalum (default: mwaka wa mwezi uliopita).",
        )
        parser.add_argument(
            "--month",
            type=int,
            default=None,
            help="Mwezi maalum 1-12 (default: mwezi uliopita).",
        )
        parser.add_argument(
            "--out",
            default="media/monthly_reports",
            help="Folda ya kuhifadhi PDFs (default: media/monthly_reports).",
        )

    def handle(self, *args, **options):
        today = date.today()

        if options["year"] and options["month"]:
            year, month = options["year"], options["month"]
        else:
            first = today.replace(day=1)
            prev_month_last = first - timedelta(days=1)
            year, month = prev_month_last.year, prev_month_last.month

        lang_opt = options["lang"]
        langs = ["sw", "en"] if lang_opt == "both" else [lang_opt]

        out_dir = options["out"]
        os.makedirs(out_dir, exist_ok=True)

        if options["user"]:
            users = User.objects.filter(username=options["user"])
            if not users.exists():
                self.stdout.write(self.style.ERROR(
                    f"Mtumiaji '{options['user']}' haipo."
                ))
                return
        else:
            users = User.objects.all()

        total = 0
        for user in users:
            for lang in langs:
                try:
                    pdf = generate_monthly_pdf(user, year, month, lang=lang)
                    fname = f"{out_dir}/{user.username}-{year}-{month:02d}-{lang.upper()}.pdf"
                    with open(fname, "wb") as f:
                        f.write(pdf)
                    total += 1
                    self.stdout.write(self.style.SUCCESS(f"✓ Generated {fname}"))
                except Exception as e:
                    self.stdout.write(self.style.ERROR(
                        f"✗ Failed for {user.username} ({lang}): {e}"
                    ))

        self.stdout.write(self.style.SUCCESS(
            f"\nRipoti {total} zimetengenezwa kwa {year}-{month:02d} (folda: {out_dir})"
        ))