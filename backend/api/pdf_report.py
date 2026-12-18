# backend/api/pdf_report.py
import io
from datetime import date
from django.db.models import Sum
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
)
from reportlab.graphics.shapes import Drawing
from reportlab.graphics.charts.piecharts import Pie
from reportlab.pdfgen import canvas

from .models import Transaction

BRAND_BLUE = colors.HexColor("#003399")
BRAND_BLUE_DARK = colors.HexColor("#001f66")
BRAND_BLUE_LIGHT = colors.HexColor("#edf0f8")
BRAND_GOLD = colors.HexColor("#d4a017")
BRAND_MUTED = colors.HexColor("#64748b")
RED = colors.HexColor("#ef4444")
GREEN = colors.HexColor("#10b981")
DARK = colors.HexColor("#0f172a")
BORDER = colors.HexColor("#cbd5e1")

PALETTE = [
    colors.HexColor("#003399"),
    colors.HexColor("#1242a0"),
    colors.HexColor("#2450a8"),
    colors.HexColor("#375faf"),
    colors.HexColor("#496db6"),
    colors.HexColor("#5b7cbd"),
    colors.HexColor("#6d8ac5"),
    colors.HexColor("#8099cc"),
]

TEXTS = {
    "sw": {
        "app": "TSH MANAGER",
        "subtitle": "Mfumo wa Usimamizi wa Fedha",
        "report_title": "Ripoti ya Fedha ya Mwezi",
        "period": "KIPINDI",
        "report_date": "TAREHE YA RIPOTI",
        "user": "MTUMIAJI",
        "email": "BARUA PEPE",
        "income_header": "MAPATO",
        "expense_header": "MATUMIZI",
        "balance_header": "SALIO",
        "expense_by_cat": "Matumizi kwa Kategoria",
        "income_by_cat": "Mapato kwa Kategoria",
        "all_tx": "Miamala Yote ya Mwezi",
        "category": "Kategoria",
        "amount": "Kiasi",
        "percent": "%",
        "date_col": "Tarehe",
        "type_col": "Aina",
        "desc_col": "Maelezo",
        "method_col": "Njia",
        "income_type": "Mapato",
        "expense_type": "Matumizi",
        "no_expense": "Hakuna matumizi katika kipindi hiki.",
        "no_income": "Hakuna mapato katika kipindi hiki.",
        "no_tx": "Hakuna miamala katika kipindi hiki.",
        "generated": "Ripoti imetengenezwa",
        "by": "na",
        "page": "Ukurasa",
        "of": "kati ya",
    },
    "en": {
        "app": "TSH MANAGER",
        "subtitle": "Cash Management System",
        "report_title": "Monthly Financial Report",
        "period": "PERIOD",
        "report_date": "REPORT DATE",
        "user": "USER",
        "email": "EMAIL",
        "income_header": "INCOME",
        "expense_header": "EXPENSE",
        "balance_header": "BALANCE",
        "expense_by_cat": "Expense by Category",
        "income_by_cat": "Income by Category",
        "all_tx": "All Transactions of the Month",
        "category": "Category",
        "amount": "Amount",
        "percent": "%",
        "date_col": "Date",
        "type_col": "Type",
        "desc_col": "Description",
        "method_col": "Method",
        "income_type": "Income",
        "expense_type": "Expense",
        "no_expense": "No expenses in this period.",
        "no_income": "No income in this period.",
        "no_tx": "No transactions in this period.",
        "generated": "Report generated",
        "by": "by",
        "page": "Page",
        "of": "of",
    },
}


def _pie_chart(category_data, total_expense):
    drawing = Drawing(200, 200)
    data = [(c["category"], c["total"]) for c in category_data if c["total"] > 0][:8]
    if not data:
        return drawing

    total = sum(v for _, v in data) or 1

    pie = Pie()
    pie.x = 55
    pie.y = 45
    pie.width = 110
    pie.height = 110
    pie.data = [v for _, v in data]
    pie.labels = [f"{n} {int(v / total * 100)}%" for n, v in data]
    pie.slices.strokeWidth = 1.2
    pie.slices.strokeColor = colors.white
    pie.slices.fontSize = 6.8
    pie.slices.fontName = "Helvetica-Bold"
    pie.slices.labelRadius = 1.25

    for i in range(len(data)):
        pie.slices[i].fillColor = PALETTE[i % len(PALETTE)]

    drawing.add(pie)
    return drawing


class NumberedCanvas(canvas.Canvas):
    _lang = "sw"

    def __init__(self, *args, **kwargs):
        kwargs.pop("lang", None)
        super().__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self._draw_footer(num_pages)
            super().showPage()
        super().save()

    def _draw_footer(self, num_pages):
        tx = TEXTS[self._lang]
        self.setStrokeColor(BORDER)
        self.setLineWidth(0.5)
        self.line(18 * mm, 14 * mm, A4[0] - 18 * mm, 14 * mm)
        self.setFont("Helvetica", 7)
        self.setFillColor(BRAND_MUTED)
        self.drawString(
            18 * mm, 10 * mm,
            f"© {date.today().year} {tx['app']} · {tx['generated']} {date.today().strftime('%d/%m/%Y')}",
        )
        self.drawRightString(
            A4[0] - 18 * mm, 10 * mm,
            f"{tx['page']} {self._pageNumber} {tx['of']} {num_pages}",
        )


def generate_monthly_pdf(user, year, month, lang="sw"):
    lang = lang if lang in TEXTS else "sw"
    tx = TEXTS[lang]

    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=A4,
        leftMargin=18 * mm,
        rightMargin=18 * mm,
        topMargin=20 * mm,
        bottomMargin=20 * mm,
        title=f"{tx['app']} - {tx['report_title']} {month:02d}/{year}",
        author=tx["app"],
    )

    styles = getSampleStyleSheet()
    meta_label = ParagraphStyle("ML", parent=styles["Normal"], fontSize=8,
                                textColor=BRAND_MUTED)
    meta_value = ParagraphStyle("MV", parent=styles["Normal"], fontSize=9.5,
                                textColor=DARK, fontName="Helvetica-Bold")
    h2 = ParagraphStyle("H2", parent=styles["Heading2"], fontSize=12.5,
                        textColor=BRAND_BLUE, spaceBefore=12, spaceAfter=6,
                        fontName="Helvetica-Bold")
    normal = ParagraphStyle("N", parent=styles["Normal"], fontSize=9,
                            textColor=DARK)

    story = []

    header_logo = Paragraph(
        "<b>TSH</b>",
        ParagraphStyle("Logo", parent=styles["Normal"], fontSize=16,
                       textColor=colors.white, alignment=1, fontName="Helvetica-Bold"),
    )
    header_title = Paragraph(
        f"{tx['app']}<br/><font size=8 color='#64748b'>{tx['subtitle']}</font>",
        ParagraphStyle("Title", parent=styles["Normal"], fontSize=18,
                       textColor=BRAND_BLUE, fontName="Helvetica-Bold"),
    )
    header_table = Table(
        [[header_logo, header_title]],
        colWidths=[18 * mm, 150 * mm],
        rowHeights=[16 * mm],
    )
    header_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (0, 0), BRAND_BLUE),
        ("BACKGROUND", (1, 0), (1, 0), BRAND_BLUE_LIGHT),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (1, 0), (1, 0), 8),
        ("BOX", (0, 0), (-1, -1), 0.6, BRAND_BLUE),
    ]))
    story.append(header_table)
    story.append(Spacer(1, 4))

    gold_line = Table([[""]], colWidths=[170 * mm], rowHeights=[1.2 * mm])
    gold_line.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, -1), BRAND_GOLD)]))
    story.append(gold_line)
    story.append(Spacer(1, 10))

    meta_data = [
        [
            Paragraph(f"<b>{tx['period']}</b>", meta_label),
            Paragraph(f"{month:02d}/{year}", meta_value),
            Paragraph(f"<b>{tx['report_date']}</b>", meta_label),
            Paragraph(date.today().strftime("%d/%m/%Y"), meta_value),
        ],
        [
            Paragraph(f"<b>{tx['user']}</b>", meta_label),
            Paragraph(f"{user.full_name or user.username}", meta_value),
            Paragraph(f"<b>{tx['email']}</b>", meta_label),
            Paragraph(f"{user.email or '—'}", meta_value),
        ],
    ]
    meta_table = Table(meta_data, colWidths=[30 * mm, 55 * mm, 35 * mm, 50 * mm])
    meta_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), BRAND_BLUE_LIGHT),
        ("BOX", (0, 0), (-1, -1), 0.4, BORDER),
        ("INNERGRID", (0, 0), (-1, -1), 0.25, colors.HexColor("#dbe2f0")),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
    ]))
    story.append(meta_table)
    story.append(Spacer(1, 14))

    qs = Transaction.objects.filter(
        user=user, date__year=year, date__month=month
    ).select_related("category").order_by("-date")

    total_income = qs.filter(type="INCOME").aggregate(s=Sum("amount"))["s"] or 0
    total_expense = qs.filter(type="EXPENSE").aggregate(s=Sum("amount"))["s"] or 0
    balance = total_income - total_expense

    def fmt(n):
        return f"TSH {float(n):,.0f}"

    summary_data = [
        [tx["income_header"], tx["expense_header"], tx["balance_header"]],
        [fmt(total_income), fmt(total_expense), fmt(balance)],
    ]
    summary_table = Table(summary_data, colWidths=[56 * mm, 56 * mm, 58 * mm])
    summary_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), BRAND_BLUE),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, 0), 8),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("FONTSIZE", (0, 1), (-1, 1), 13),
        ("FONTNAME", (0, 1), (-1, 1), "Helvetica-Bold"),
        ("TEXTCOLOR", (0, 1), (0, 1), BRAND_BLUE),
        ("TEXTCOLOR", (1, 1), (1, 1), RED),
        ("TEXTCOLOR", (2, 1), (2, 1), GREEN if balance >= 0 else RED),
        ("BACKGROUND", (0, 1), (-1, 1), BRAND_BLUE_LIGHT),
        ("BOX", (0, 0), (-1, -1), 0.6, BORDER),
        ("INNERGRID", (0, 0), (-1, -1), 0.5, BORDER),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 10),
    ]))
    story.append(summary_table)
    story.append(Spacer(1, 16))

    story.append(Paragraph(tx["expense_by_cat"], h2))

    exp_rows = (
        qs.filter(type="EXPENSE")
        .values("category__name", "category_id")
        .annotate(total=Sum("amount"))
        .order_by("-total")
    )
    exp_list = [
        {"category": r["category__name"], "total": float(r["total"])}
        for r in exp_rows
    ]

    if exp_list:
        pie = _pie_chart(exp_list, total_expense)

        table_data = [[tx["category"], tx["amount"], tx["percent"]]]
        total_exp_f = float(total_expense) if total_expense else 1
        for c in exp_list:
            pct = (c["total"] / total_exp_f) * 100
            table_data.append([c["category"], fmt(c["total"]), f"{pct:.1f}%"])

        cat_table = Table(table_data, colWidths=[55 * mm, 40 * mm, 20 * mm])
        cat_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), BRAND_BLUE),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
            ("ALIGN", (1, 1), (-1, -1), "RIGHT"),
            ("ALIGN", (2, 1), (2, -1), "RIGHT"),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, BRAND_BLUE_LIGHT]),
            ("BOX", (0, 0), (-1, -1), 0.5, BORDER),
            ("INNERGRID", (0, 0), (-1, -1), 0.25, colors.HexColor("#e2e8f0")),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ]))

        combo = Table([[pie, cat_table]], colWidths=[70 * mm, 115 * mm])
        combo.setStyle(TableStyle([
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("LEFTPADDING", (0, 0), (-1, -1), 0),
            ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ]))
        story.append(combo)
    else:
        story.append(Paragraph(tx["no_expense"], normal))

    story.append(Spacer(1, 16))

    story.append(Paragraph(tx["income_by_cat"], h2))
    inc_rows = (
        qs.filter(type="INCOME")
        .values("category__name")
        .annotate(total=Sum("amount"))
        .order_by("-total")
    )
    if inc_rows.exists():
        inc_data = [[tx["category"], tx["amount"]]]
        for r in inc_rows:
            inc_data.append([r["category__name"], fmt(r["total"])])
        inc_table = Table(inc_data, colWidths=[120 * mm, 50 * mm])
        inc_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), BRAND_BLUE),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 8.5),
            ("ALIGN", (1, 1), (-1, -1), "RIGHT"),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, BRAND_BLUE_LIGHT]),
            ("BOX", (0, 0), (-1, -1), 0.5, BORDER),
            ("INNERGRID", (0, 0), (-1, -1), 0.25, colors.HexColor("#e2e8f0")),
            ("TOPPADDING", (0, 0), (-1, -1), 6),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ]))
        story.append(inc_table)
    else:
        story.append(Paragraph(tx["no_income"], normal))

    story.append(Spacer(1, 16))

    story.append(Paragraph(tx["all_tx"], h2))

    if qs.exists():
        tx_data = [[tx["date_col"], tx["type_col"], tx["category"], tx["desc_col"], tx["method_col"], tx["amount"]]]
        for t in qs[:150]:
            sign = "+" if t.type == "INCOME" else "-"
            tx_data.append([
                t.date.strftime("%d/%m/%Y"),
                tx["income_type"] if t.type == "INCOME" else tx["expense_type"],
                t.category.name,
                (t.description or "—")[:32],
                t.payment_method,
                f"{sign} {fmt(t.amount)}",
            ])

        tx_table = Table(
            tx_data,
            colWidths=[20 * mm, 18 * mm, 28 * mm, 50 * mm, 20 * mm, 34 * mm],
            repeatRows=1,
        )
        style = [
            ("BACKGROUND", (0, 0), (-1, 0), BRAND_BLUE),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 7.2),
            ("ALIGN", (5, 1), (5, -1), "RIGHT"),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, BRAND_BLUE_LIGHT]),
            ("BOX", (0, 0), (-1, -1), 0.5, BORDER),
            ("INNERGRID", (0, 0), (-1, -1), 0.25, colors.HexColor("#e2e8f0")),
            ("TOPPADDING", (0, 0), (-1, -1), 4),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
        ]
        for i, t in enumerate(qs[:150], start=1):
            color = BRAND_BLUE if t.type == "INCOME" else RED
            style.append(("TEXTCOLOR", (5, i), (5, i), color))
        tx_table.setStyle(TableStyle(style))
        story.append(tx_table)
    else:
        story.append(Paragraph(tx["no_tx"], normal))

    NumberedCanvas._lang = lang
    doc.build(story, canvasmaker=NumberedCanvas)
    buf.seek(0)
    return buf.getvalue()