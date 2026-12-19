import { useEffect, useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  CartesianGrid, Legend,
} from "recharts";
import { BarChart3, Inbox, Download } from "lucide-react";
import toast from "react-hot-toast";
import api from "../api/axios";
import { formatTSH, formatShortTSH } from "../utils/format";
import { useLanguage } from "../context/LanguageContext";
import { useTheme } from "../context/ThemeContext";
import { CardSkeleton, ChartSkeleton, TableSkeleton, EmptyState } from "../components/Loaders";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export default function Reports() {
  const { t, lang } = useLanguage();
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const [monthly, setMonthly] = useState([]);
  const [categories, setCategories] = useState([]);
  const [type, setType] = useState("EXPENSE");
  const [year, setYear] = useState(new Date().getFullYear());
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [downloading, setDownloading] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api.get("/reports/monthly/", { params: { year } }),
      api.get("/reports/category/", { params: { type, year } }),
    ])
      .then(([m, c]) => {
        setMonthly(m.data);
        setCategories(c.data);
      })
      .catch(() => toast.error(t("reportsLoadFailed")))
      .finally(() => setLoading(false));
  }, [type, year, t]);

  const downloadPDF = async () => {
    setDownloading(true);
    try {
      const res = await api.get("/reports/monthly/pdf/", {
        params: { year, month, lang },
        responseType: "blob",
      });
      const url = URL.createObjectURL(new Blob([res.data], { type: "application/pdf" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `TSH-Report-${year}-${String(month).padStart(2, "0")}-${lang.toUpperCase()}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(lang === "sw" ? "PDF imepakuliwa!" : "PDF downloaded!");
    } catch {
      toast.error(lang === "sw" ? "Imeshindwa kupakua PDF" : "Failed to download PDF");
    } finally {
      setDownloading(false);
    }
  };

  const totalIncome = monthly.reduce((sum, m) => sum + (m.income || 0), 0);
  const totalExpense = monthly.reduce((sum, m) => sum + (m.expense || 0), 0);

  if (loading) {
    return (
      <div className="space-y-6 animate-fadeIn">
        <div className="skeleton h-8 w-56" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
        <ChartSkeleton />
        <TableSkeleton rows={4} cols={3} />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <BarChart3 size={26} className="text-brand-900 dark:text-brand-400" />
            {t("reportsTitle")}
          </h1>
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            {t("reportsSubtitle")}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="input-classic sm:w-28 font-semibold"
          >
            {[2024, 2025, 2026, 2027].map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>

          <select
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            className="input-classic sm:w-36 font-semibold"
          >
            {MONTHS.map((m, i) => (
              <option key={i} value={i + 1}>{m}</option>
            ))}
          </select>

          <button
            onClick={downloadPDF}
            disabled={downloading}
            className="btn-primary flex items-center gap-2 text-xs"
          >
            <Download size={15} />
            {downloading ? "Inatengeneza..." : "Download PDF"}
          </button>
        </div>
      </div>

      {/* Yearly Totals Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card-classic p-4 border-l-4 border-l-brand-900 dark:border-l-brand-400 transition-transform hover:-translate-y-0.5">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
            {t("yearlyIncome")} ({year})
          </div>
          <div className="text-xl font-extrabold text-brand-900 dark:text-brand-300 mt-1">
            {formatTSH(totalIncome)}
          </div>
        </div>
        <div className="card-classic p-4 border-l-4 border-l-red-500 transition-transform hover:-translate-y-0.5">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
            {t("yearlyExpense")} ({year})
          </div>
          <div className="text-xl font-extrabold text-red-600 dark:text-red-400 mt-1">
            {formatTSH(totalExpense)}
          </div>
        </div>
        <div className="card-classic p-4 border-l-4 border-l-slate-900 dark:border-l-slate-400 transition-transform hover:-translate-y-0.5">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
            {t("netSavings")} ({year})
          </div>
          <div
            className={`text-xl font-extrabold mt-1 ${
              totalIncome - totalExpense >= 0
                ? "text-brand-900 dark:text-brand-300"
                : "text-red-600 dark:text-red-400"
            }`}
          >
            {formatTSH(totalIncome - totalExpense)}
          </div>
        </div>
      </div>

      {/* Monthly Chart */}
      <div className="card-classic p-6">
        <h2 className="font-bold text-slate-900 dark:text-white mb-4">
          {t("monthlyBreakdown")} ({year})
        </h2>
        {monthly.length === 0 ? (
          <EmptyState
            icon={Inbox}
            title={`${t("noDataForYear")} ${year}`}
            description={t("chooseAnotherYear")}
          />
        ) : (
          <div className="w-full h-[320px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthly} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={isDark ? "#334155" : "#cbd5e1"}
                />
                <XAxis
                  dataKey="month"
                  fontSize={12}
                  tick={{ fill: isDark ? "#cbd5e1" : "#0f172a" }}
                  axisLine={{ stroke: isDark ? "#475569" : "#cbd5e1" }}
                  tickLine={{ stroke: isDark ? "#475569" : "#cbd5e1" }}
                />
                <YAxis
                  fontSize={12}
                  tickFormatter={formatShortTSH}
                  tick={{ fill: isDark ? "#cbd5e1" : "#0f172a" }}
                  axisLine={{ stroke: isDark ? "#475569" : "#cbd5e1" }}
                  tickLine={{ stroke: isDark ? "#475569" : "#cbd5e1" }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDark ? "#1e293b" : "#ffffff",
                    borderColor: isDark ? "#475569" : "#cbd5e1",
                    borderRadius: "0.75rem",
                    color: isDark ? "#f8fafc" : "#0f172a",
                    fontWeight: 600,
                    boxShadow: "0 8px 20px rgba(0,0,0,0.25)",
                  }}
                  labelStyle={{ color: isDark ? "#94a3b8" : "#64748b" }}
                  formatter={(v) => formatTSH(v)}
                />
                <Legend
                  wrapperStyle={{ color: isDark ? "#e2e8f0" : "#0f172a", fontSize: 12 }}
                />
                <Bar dataKey="income" fill="#003399" name={t("income")} radius={[4, 4, 0, 0]} />
                <Bar dataKey="expense" fill="#ef4444" name={t("expense")} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* By Category Table */}
      <div className="card-classic p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <h2 className="font-bold text-slate-900 dark:text-white">
            {t("breakdownByCategory")} ({year})
          </h2>
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-600 bg-slate-100 dark:bg-slate-700 p-1">
            {["EXPENSE", "INCOME"].map((tab) => (
              <button
                key={tab}
                onClick={() => setType(tab)}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition ${
                  type === tab
                    ? tab === "INCOME"
                      ? "bg-brand-900 dark:bg-brand-500 text-white dark:text-dark-900 shadow-sm"
                      : "bg-red-600 text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                {tab === "INCOME" ? t("income") : t("expense")}
              </button>
            ))}
          </div>
        </div>

        {categories.length === 0 ? (
          <EmptyState
            icon={Inbox}
            title={`${t("noCategoryData")} (${year})`}
            description={t("addTransactionsToSee")}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-brand-50 dark:bg-slate-800 border-b border-brand-100 dark:border-slate-700">
                <tr>
                  <th className="text-left px-4 py-2.5 font-semibold text-brand-900 dark:text-brand-200">
                    {t("category")}
                  </th>
                  <th className="text-right px-4 py-2.5 font-semibold text-brand-900 dark:text-brand-200">
                    {t("total")}
                  </th>
                  <th className="text-right px-4 py-2.5 font-semibold text-brand-900 dark:text-brand-200">
                    {t("count")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                {categories.map((c) => (
                  <tr key={c.category_id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                      {c.category}
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-bold ${
                        c.type === "INCOME"
                          ? "text-brand-900 dark:text-brand-300"
                          : "text-red-600 dark:text-red-400"
                      }`}
                    >
                      {formatTSH(c.total)}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-700 dark:text-slate-300 font-medium">
                      {c.count}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}