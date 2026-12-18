import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, CartesianGrid,
} from "recharts";
import {
  Inbox, TrendingUp, AlertTriangle, CheckCircle2, AlertCircle, RefreshCw,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../api/axios";
import { formatTSH, formatShortTSH, getTrendMeta } from "../utils/format";
import { useLanguage } from "../context/LanguageContext";
import AnimatedNumber from "../components/AnimatedNumber";
import HeroBanner from "../components/HeroBanner";
import { CardSkeleton, ChartSkeleton, ListSkeleton, EmptyState } from "../components/Loaders";

const COLORS = ["#0f172a", "#003399", "#1242a0", "#5b7cbd", "#8099cc", "#c8d3e9", "#ef4444", "#f59e0b"];

export default function Dashboard() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const fetchSummary = () =>
    api.get("/dashboard/summary/").then(({ data }) => setData(data)).catch(() => {});

  useEffect(() => {
    fetchSummary().finally(() => setLoading(false));
  }, []);

  const handleGenerateRecurring = async () => {
    setGenerating(true);
    try {
      const { data: res } = await api.post("/recurring/trigger/");
      toast.success(res.message || t("recurringApplied"));
      await fetchSummary();
    } catch {
      toast.error(t("recurringFailed"));
    } finally {
      setGenerating(false);
    }
  };

  const handleHeroSearch = (val) => {
    if (val && val.trim().length >= 2) {
      navigate(`/transactions?search=${encodeURIComponent(val.trim())}`);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-fadeIn">
        <div className="skeleton h-64 w-full rounded-2xl" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <CardSkeleton /><CardSkeleton /><CardSkeleton />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <ChartSkeleton /><ChartSkeleton />
        </div>
        <ListSkeleton />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="card-classic p-6">
        <EmptyState icon={Inbox} title="Failed to load data" description="Please try again later." />
      </div>
    );
  }

  const expenseByCat = data.category_breakdown.filter((c) => c.type === "EXPENSE").map((c) => ({ name: c.category, value: c.total }));
  const mc = data.month_comparison || {};
  const budgetAlerts = data.budget_alerts || [];

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Hero Banner yenye Search + Quick Action Cards ndani */}
      <HeroBanner onSearch={handleHeroSearch} />

      {/* Kitufe cha Weka Bajeti kimewekwa kulia kabla ya Summary Cards */}
      <div className="flex justify-end">
        <button
          onClick={handleGenerateRecurring}
          disabled={generating}
          className="btn-primary flex items-center gap-2 text-xs"
        >
          <RefreshCw size={14} className={generating ? "animate-spin" : ""} />
          {generating ? t("applyingRecurring") : t("applyRecurring")}
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <SummaryCard label={t("totalIncome")} value={data.total_income} variant="income" trend={mc.change?.income_pct} trendType="income" subtitle={mc.this_month ? `${t("thisMonth")}: ${formatTSH(mc.this_month.income)}` : undefined} />
        <SummaryCard label={t("totalExpense")} value={data.total_expense} variant="expense" trend={mc.change?.expense_pct} trendType="expense" subtitle={mc.this_month ? `${t("thisMonth")}: ${formatTSH(mc.this_month.expense)}` : undefined} />
        <SummaryCard label={t("netBalance")} value={data.balance} variant={data.balance >= 0 ? "brand" : "expense"} trend={mc.change?.balance_pct} trendType="balance" subtitle={mc.this_month ? `${t("thisMonth")}: ${formatTSH(mc.this_month.balance)}` : undefined} />
      </div>

      {/* Budget Alerts */}
      {budgetAlerts.length > 0 && (
        <div className="card-classic p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <AlertTriangle size={18} className="text-amber-500" />
              {t("budgetAlerts")}
            </h2>
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
              {budgetAlerts.filter((b) => b.status !== "ok").length} {t("needingAttention")}
            </span>
          </div>
          <div className="space-y-4">
            {budgetAlerts.map((b) => <BudgetBar key={b.category_id} item={b} t={t} />)}
          </div>
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="card-classic p-6">
          <h2 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <TrendingUp size={18} className="text-brand-900 dark:text-brand-400" />
            {t("incomeVsExpense")}
          </h2>
          {data.monthly_breakdown.length === 0 ? (
            <EmptyState icon={Inbox} title={t("noDataForChart")} description={t("addTransactionsForChart")} />
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={data.monthly_breakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="#c8d3e9" />
                <XAxis dataKey="month" fontSize={12} stroke="#0f172a" />
                <YAxis fontSize={12} tickFormatter={formatShortTSH} stroke="#0f172a" />
                <Tooltip formatter={(v) => formatTSH(v)} />
                <Legend />
                <Bar dataKey="income" fill="#003399" name={t("income")} radius={[4, 4, 0, 0]} />
                <Bar dataKey="expense" fill="#ef4444" name={t("expense")} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="card-classic p-6">
          <h2 className="font-bold text-slate-900 dark:text-white mb-4">{t("expenseByCategory")}</h2>
          {expenseByCat.length === 0 ? (
            <EmptyState icon={Inbox} title={t("noExpenseYet")} description={t("addExpenseToSee")} />
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={expenseByCat} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} paddingAngle={2} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                  {expenseByCat.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v) => formatTSH(v)} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="card-classic p-6">
        <h2 className="font-bold text-slate-900 dark:text-white mb-4">{t("recentTransactions")}</h2>
        {data.recent_transactions.length === 0 ? (
          <EmptyState icon={Inbox} title={t("noTransactionsYet")} description={t("addFirstTransaction")} />
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-700">
            {data.recent_transactions.map((tx) => (
              <div key={tx.id} className="flex items-center justify-between py-3.5 hover:bg-brand-50/50 dark:hover:bg-slate-700/50 px-2 rounded-lg transition-colors">
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold ${tx.type === "INCOME" ? "bg-brand-900 text-white" : "bg-red-600 text-white"}`}>
                    {tx.type === "INCOME" ? "+" : "-"}
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">{tx.category_name}</div>
                    <div className="text-xs font-medium text-slate-600 dark:text-slate-300">{tx.date} · {tx.payment_method}</div>
                  </div>
                </div>
                <div className={`font-bold text-sm ${tx.type === "INCOME" ? "text-brand-900 dark:text-brand-400" : "text-red-700 dark:text-red-400"}`}>
                  {tx.type === "INCOME" ? "+" : "-"} {formatTSH(tx.amount)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function SummaryCard({ label, value, variant, trend, trendType, subtitle }) {
  const styles = {
    income: "bg-white dark:bg-slate-800 border-brand-900/20 dark:border-brand-400/30 text-brand-900 dark:text-brand-300",
    expense: "bg-white dark:bg-slate-800 border-red-500/30 dark:border-red-400/30 text-red-700 dark:text-red-400",
    brand: "bg-dark-900 dark:bg-slate-800 border-dark-900 dark:border-slate-700 text-white",
  };
  const trendMeta = trend !== undefined ? getTrendMeta(trend, trendType) : null;

  return (
    <div className={`rounded-2xl border p-5 shadow-classic transition-all duration-200 hover:-translate-y-1 ${styles[variant]}`}>
      <div className="flex items-center justify-between mb-2">
        <span className={`text-xs font-bold uppercase tracking-wider ${variant === "brand" ? "text-brand-300" : "text-slate-600 dark:text-slate-400"}`}>{label}</span>
      </div>
      <div className="text-2xl font-extrabold"><AnimatedNumber value={value} /></div>
      <div className="flex flex-wrap items-center gap-2 mt-3">
        {trendMeta && (
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold border ${trendMeta.colorClass}`}>
            <span>{trendMeta.arrow}</span><span>{trendMeta.label}</span>
            <span className="opacity-70 font-normal">vs last month</span>
          </span>
        )}
        {subtitle && <span className={`text-xs font-medium ${variant === "brand" ? "text-brand-200" : "text-slate-600 dark:text-slate-400"}`}>{subtitle}</span>}
      </div>
    </div>
  );
}

function BudgetBar({ item, t }) {
  const pct = Math.min(item.percentage, 100);
  const isOver = item.status === "over" || item.percentage > 100;
  const isLimit = item.status === "limit" || item.percentage === 100;
  const isWarning = item.status === "warning" || (item.percentage >= 80 && item.percentage < 100);

  const barColor = isOver || isLimit ? "bg-red-600" : isWarning ? "bg-amber-500" : "bg-emerald-500";
  const textColor = isOver || isLimit ? "text-red-600 dark:text-red-400" : isWarning ? "text-amber-600 dark:text-amber-400" : "text-emerald-700 dark:text-emerald-400";
  const badgeBg = isOver || isLimit ? "bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300 border-red-200 dark:border-red-700" : isWarning ? "bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-700" : "bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-700";
  const Icon = isOver || isLimit ? AlertCircle : isWarning ? AlertTriangle : CheckCircle2;

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <div className="flex items-center gap-2">
          <Icon size={15} className={textColor} />
          <span className="font-semibold text-sm text-slate-900 dark:text-white">{item.category}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-slate-700 dark:text-slate-300">{formatTSH(item.spent)} / {formatTSH(item.budget)}</span>
          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold border ${badgeBg}`}>{item.percentage.toFixed(1)}%</span>
        </div>
      </div>
      <div className="w-full h-2.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-700 ${barColor}`} style={{ width: `${pct}%` }} />
      </div>
      {isOver && <p className="text-xs font-semibold text-red-600 dark:text-red-400 mt-1">{t("overBudgetBy")} {formatTSH(Math.abs(item.remaining))}!</p>}
      {isLimit && !isOver && <p className="text-xs font-semibold text-red-600 dark:text-red-400 mt-1">{t("reachedLimit")}</p>}
      {isWarning && !isLimit && !isOver && <p className="text-xs font-medium text-amber-700 dark:text-amber-400 mt-1">{t("remainingOnly")} {formatTSH(item.remaining)}</p>}
      {!isWarning && !isLimit && !isOver && item.spent === 0 && <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">{t("notStartedBudget")}</p>}
    </div>
  );
}