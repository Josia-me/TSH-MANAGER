# backend/api/recurring.py
from datetime import date
from .models import Category


def apply_recurring_budgets(user, force=False, target_date=None):
    """
    Inaweka/inasasisha bajeti ya mwezi kutoka kwa categories zenye monthly_budget.
    HAIUNDI Transaction ya matumizi (spent).
    Inaruhusiwa kuanzia tarehe 23 ya mwezi (au mapema kama force=True).
    """
    today = target_date or date.today()
    if not force and today.day < 23:
        return []

    budget_cats = Category.objects.filter(
        user=user,
        type="EXPENSE",
        monthly_budget__isnull=False,
        monthly_budget__gt=0,
    )

    applied = []
    for cat in budget_cats:
        applied.append(cat)

    return applied