import { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { createPortal } from "react-dom";
import toast from "react-hot-toast";
import {
  ArrowLeftRight,
  Plus,
  Pencil,
  Trash2,
  Inbox,
  ChevronLeft,
  ChevronRight,
  X,
  Search,
  Tags,
  Calendar,
  Filter,
  Download,
} from "lucide-react";
import api from "../api/axios";
import { formatTSH, parseAmountInput } from "../utils/format";
import { useLanguage } from "../context/LanguageContext";
import { TableSkeleton, EmptyState } from "../components/Loaders";

const PAYMENT_METHODS = ["CASH", "CARD", "BANK", "UPI", "OTHER"];

export default function Transactions() {
  const { t } = useLanguage();
  const [searchParams] = useSearchParams();
  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState({
    type: "",
    category: "",
    date_from: "",
    date_to: "",
    search: "",
  });
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);

  useEffect(() => {
    const q = searchParams.get("search");
    if (q) {
      setFilters((prev) => ({ ...prev, search: q }));
    }
  }, [searchParams]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page };
      Object.entries(filters).forEach(([k, v]) => {
        if (v) params[k] = v;
      });
      const [{ data: txData }, { data: catData }] = await Promise.all([
        api.get("/transactions/", { params }),
        api.get("/categories/", { params: { page_size: 100 } }),
      ]);
      setTransactions(txData.results || txData);
      setTotalCount(txData.count || (txData.results?.length ?? 0));
      setTotalPages(Math.ceil((txData.count || 0) / 10) || 1);
      setCategories(catData.results || catData);
    } catch {
      toast.error("Failed to load transactions");
    } finally {
      setLoading(false);
    }
  }, [page, filters]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const onFilterChange = (e) => {
    setPage(1);
    setFilters({ ...filters, [e.target.name]: e.target.value });
  };

  const setDatePreset = (preset) => {
    const today = new Date();
    const formatDate = (d) => d.toISOString().slice(0, 10);
    let from = "";
    let to = formatDate(today);

    if (preset === "this_month") {
      from = formatDate(new Date(today.getFullYear(), today.getMonth(), 1));
    } else if (preset === "last_month") {
      const firstLast = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      const lastLast = new Date(today.getFullYear(), today.getMonth(), 0);
      from = formatDate(firstLast);
      to = formatDate(lastLast);
    } else if (preset === "all") {
      from = "";
      to = "";
    }

    setPage(1);
    setFilters((prev) => ({ ...prev, date_from: from, date_to: to }));
  };

  const resetFilters = () => {
    setPage(1);
    setFilters({ type: "", category: "", date_from: "", date_to: "", search: "" });
  };

  const exportCSV = async () => {
    try {
      const params = {};
      Object.entries(filters).forEach(([k, v]) => {
        if (v) params[k] = v;
      });
      const res = await api.get("/transactions/export/csv/", {
        params,
        responseType: "blob",
      });
      const url = URL.createObjectURL(new Blob([res.data], { type: "text/csv" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = "transactions.csv";
      a.click();
      URL.revokeObjectURL(url);
      toast.success("CSV imepakuliwa!");
    } catch {
      toast.error("Imeshindwa kupakua CSV");
    }
  };

  const onDelete = async (id) => {
    if (!confirm(t("deleteConfirm"))) return;
    try {
      await api.delete(`/transactions/${id}/`);
      toast.success(t("deleted"));
      fetchData();
    } catch {
      toast.error(t("deleteFailed"));
    }
  };

  const openAdd = () => {
    setEditing(null);
    setShowModal(true);
  };

  const openEdit = (tx) => {
    setEditing(tx);
    setShowModal(true);
  };

  const startIndex = (page - 1) * 10 + 1;
  const endIndex = Math.min(page * 10, totalCount);

  return (
    <div className="space-y-5 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-dark-900 dark:text-white flex items-center gap-2">
            <ArrowLeftRight size={26} className="text-brand-900 dark:text-brand-400" />
            {t("transactionsTitle")}
          </h1>
          <p className="text-sm font-medium text-dark-700 dark:text-slate-300">
            {t("transactionsSubtitle")}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={exportCSV}
            className="btn-secondary flex items-center gap-2 text-xs"
          >
            <Download size={15} /> Export CSV
          </button>
          <button
            onClick={openAdd}
            className="btn-primary flex items-center justify-center gap-2"
          >
            <Plus size={16} strokeWidth={2.5} /> {t("addTransaction")}
          </button>
        </div>
      </div>

      {/* Filter Card */}
      <div className="card-classic p-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {/* Search */}
          <div>
            <label className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
              <Search size={13} className="text-brand-900 dark:text-brand-400" />
              {t("search")}
            </label>
            <input
              name="search"
              value={filters.search}
              onChange={onFilterChange}
              placeholder="Description / ref..."
              className="input-classic"
            />
          </div>

          {/* Type */}
          <div>
            <label className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
              <ArrowLeftRight size={13} className="text-brand-900 dark:text-brand-400" />
              {t("type")}
            </label>
            <select
              name="type"
              value={filters.type}
              onChange={onFilterChange}
              className="input-classic"
            >
              <option value="">{t("allTypes")}</option>
              <option value="INCOME">{t("income")}</option>
              <option value="EXPENSE">{t("expense")}</option>
            </select>
          </div>

          {/* Category */}
          <div>
            <label className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
              <Tags size={13} className="text-brand-900 dark:text-brand-400" />
              {t("category")}
            </label>
            <select
              name="category"
              value={filters.category}
              onChange={onFilterChange}
              className="input-classic"
            >
              <option value="">{t("allCategories")}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.type})
                </option>
              ))}
            </select>
          </div>

          {/* Date From */}
          <div>
            <label className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
              <Calendar size={13} className="text-brand-900 dark:text-brand-400" />
              {t("date")} (From)
            </label>
            <input
              type="date"
              name="date_from"
              value={filters.date_from}
              onChange={onFilterChange}
              className="input-classic"
            />
          </div>

          {/* Date To */}
          <div>
            <label className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
              <Calendar size={13} className="text-brand-900 dark:text-brand-400" />
              {t("date")} (To)
            </label>
            <input
              type="date"
              name="date_to"
              value={filters.date_to}
              onChange={onFilterChange}
              className="input-classic"
            />
          </div>
        </div>

        {/* Quick presets + Reset */}
        <div className="flex flex-wrap items-center gap-2 mt-4 pt-3 border-t border-slate-100 dark:border-slate-700">
          <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            <Filter size={12} className="text-brand-900 dark:text-brand-400" />
            {t("quickDate")}
          </span>
          {[
            { label: t("thisMonthPreset"), key: "this_month" },
            { label: t("lastMonthPreset"), key: "last_month" },
            { label: t("allTimePreset"), key: "all" },
          ].map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => setDatePreset(p.key)}
              className="px-3 py-1 text-xs font-semibold rounded-md bg-brand-50 dark:bg-slate-700 text-brand-900 dark:text-brand-200 hover:bg-brand-100 dark:hover:bg-slate-600 border border-brand-200 dark:border-slate-600 transition"
            >
              {p.label}
            </button>
          ))}
          <button
            type="button"
            onClick={resetFilters}
            className="ml-auto px-3 py-1 text-xs font-semibold rounded-md bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600 transition"
          >
            Reset
          </button>
        </div>
      </div>

      {/* Table / Skeleton / Empty State */}
      {loading ? (
        <TableSkeleton rows={6} cols={6} />
      ) : transactions.length === 0 ? (
        <div className="card-classic">
          <EmptyState
            icon={Inbox}
            title={t("noTransactions")}
            description={t("noTransactionsDesc")}
            action={
              <button onClick={openAdd} className="btn-primary flex items-center gap-2">
                <Plus size={16} strokeWidth={2.5} /> {t("addTransaction")}
              </button>
            }
          />
        </div>
      ) : (
        <div className="card-classic overflow-hidden">
          {/* Showing badge */}
          <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100 dark:border-slate-700">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-brand-900 text-white text-[11px] font-bold">
              Showing {startIndex}–{endIndex} of {totalCount}
            </span>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t("page")} {page} / {totalPages}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-brand-50 dark:bg-slate-800 border-b border-brand-100 dark:border-slate-700">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold text-brand-900 dark:text-brand-200">{t("date")}</th>
                  <th className="text-left px-4 py-3 font-semibold text-brand-900 dark:text-brand-200">{t("category")}</th>
                  <th className="text-left px-4 py-3 font-semibold text-brand-900 dark:text-brand-200">{t("description")}</th>
                  <th className="text-left px-4 py-3 font-semibold text-brand-900 dark:text-brand-200">{t("method")}</th>
                  <th className="text-right px-4 py-3 font-semibold text-brand-900 dark:text-brand-200">{t("amount")}</th>
                  <th className="text-right px-4 py-3 font-semibold text-brand-900 dark:text-brand-200">{t("actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                {transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-700/50 transition-colors">
                    <td className="px-4 py-3 text-dark-700 dark:text-slate-300 whitespace-nowrap">{tx.date}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-md text-xs font-semibold ${
                          tx.type === "INCOME"
                            ? "bg-brand-50 dark:bg-brand-900/40 text-brand-900 dark:text-brand-200 border border-brand-200 dark:border-brand-700"
                            : "bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800"
                        }`}
                      >
                        {tx.category_name}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-dark-700 dark:text-slate-300 max-w-xs truncate">{tx.description || "—"}</td>
                    <td className="px-4 py-3 text-dark-700 dark:text-slate-300 text-xs font-medium">{tx.payment_method}</td>
                    <td className={`px-4 py-3 text-right font-bold whitespace-nowrap ${
                      tx.type === "INCOME" ? "text-brand-900 dark:text-brand-300" : "text-red-600 dark:text-red-400"
                    }`}>
                      {tx.type === "INCOME" ? "+" : "-"} {formatTSH(tx.amount)}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-3">
                      <button
                        onClick={() => openEdit(tx)}
                        className="inline-flex items-center gap-1 text-brand-900 dark:text-brand-300 hover:underline text-xs font-semibold"
                      >
                        <Pencil size={12} /> {t("edit")}
                      </button>
                      <button
                        onClick={() => onDelete(tx.id)}
                        className="inline-flex items-center gap-1 text-red-600 dark:text-red-400 hover:underline text-xs font-semibold"
                      >
                        <Trash2 size={12} /> {t("delete")}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50">
              <button
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
                className="btn-secondary py-1.5 px-3 text-xs disabled:opacity-40 flex items-center gap-1"
              >
                <ChevronLeft size={14} /> {t("previous")}
              </button>
              <span className="text-xs font-medium text-dark-700 dark:text-slate-300">
                {t("page")} {page} {t("of")} {totalPages}
              </span>
              <button
                disabled={page === totalPages}
                onClick={() => setPage(page + 1)}
                className="btn-secondary py-1.5 px-3 text-xs disabled:opacity-40 flex items-center gap-1"
              >
                {t("next")} <ChevronRight size={14} />
              </button>
            </div>
          )}
        </div>
      )}

      {showModal && (
        <TransactionModal
          editing={editing}
          categories={categories}
          onClose={() => setShowModal(false)}
          onSaved={() => {
            setShowModal(false);
            fetchData();
          }}
        />
      )}
    </div>
  );
}

function TransactionModal({ editing, categories, onClose, onSaved }) {
  const { t } = useLanguage();
  const [form, setForm] = useState({
    type: editing?.type || "EXPENSE",
    category: editing?.category || "",
    amount: editing?.amount || "",
    payment_method: editing?.payment_method || "CASH",
    description: editing?.description || "",
    date: editing?.date || new Date().toISOString().slice(0, 10),
    reference_number: editing?.reference_number || "",
  });
  const [saving, setSaving] = useState(false);
  const filteredCats = categories.filter((c) => c.type === form.type);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!form.category) {
      toast.error(t("selectCategoryError"));
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        category: Number(form.category),
        amount: Number(parseAmountInput(form.amount)),
      };
      if (editing) {
        await api.put(`/transactions/${editing.id}/`, payload);
        toast.success(t("transactionUpdated"));
      } else {
        await api.post("/transactions/", payload);
        toast.success(t("transactionCreated"));
      }
      onSaved();
    } catch (err) {
      const d = err.response?.data;
      const msg = d ? Object.values(d)[0] : t("saveFailed");
      toast.error(Array.isArray(msg) ? msg[0] : String(msg));
    } finally {
      setSaving(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-backdropIn"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-800 rounded-2xl w-full max-w-lg shadow-2xl border border-slate-200 dark:border-slate-700 flex flex-col max-h-[85vh] overflow-hidden animate-modalIn"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shrink-0">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            {editing ? t("editTransaction") : t("addTransaction")}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-red-600 transition"
            aria-label="Close"
          >
            <X size={18} strokeWidth={2.5} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="px-6 py-4 space-y-3.5 overflow-y-auto flex-1">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-dark-700 dark:text-slate-300 mb-1.5">
                {t("type")}
              </label>
              <div className="flex gap-2">
                {["EXPENSE", "INCOME"].map((typeVal) => (
                  <button
                    key={typeVal}
                    type="button"
                    onClick={() => setForm({ ...form, type: typeVal, category: "" })}
                    className={`flex-1 py-2.5 rounded-lg text-sm font-bold border transition-all ${
                      form.type === typeVal
                        ? typeVal === "INCOME"
                          ? "bg-brand-900 text-white border-brand-900 shadow"
                          : "bg-red-600 text-white border-red-600 shadow"
                        : "bg-white dark:bg-slate-700 border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-600"
                    }`}
                  >
                    {typeVal === "INCOME" ? t("income") : t("expense")}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-dark-700 dark:text-slate-300 mb-1.5">
                  {t("category")}
                </label>
                <select
                  required
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="input-classic"
                >
                  <option value="">{t("selectCategory")}</option>
                  {filteredCats.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-dark-700 dark:text-slate-300 mb-1.5">
                  {t("paymentMethod")}
                </label>
                <select
                  value={form.payment_method}
                  onChange={(e) => setForm({ ...form, payment_method: e.target.value })}
                  className="input-classic"
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-dark-700 dark:text-slate-300 mb-1.5">
                  {t("amount")} (TSH)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  required
                  autoFocus
                  value={form.amount}
                  onChange={(e) =>
                    setForm({ ...form, amount: parseAmountInput(e.target.value) })
                  }
                  placeholder={t("amountPlaceholder")}
                  className="input-classic font-semibold"
                />
                {form.amount && (
                  <p className="text-[11px] text-brand-900 dark:text-brand-300 font-semibold mt-1">
                    {t("preview")}: {formatTSH(form.amount)}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-dark-700 dark:text-slate-300 mb-1.5">
                  {t("date")}
                </label>
                <input
                  type="date"
                  required
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className="input-classic"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-dark-700 dark:text-slate-300 mb-1.5">
                {t("description")} ({t("optional")})
              </label>
              <textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                rows={2}
                className="input-classic resize-none"
                placeholder={t("descriptionPlaceholder")}
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-dark-700 dark:text-slate-300 mb-1.5">
                {t("reference")} ({t("optional")})
              </label>
              <input
                type="text"
                value={form.reference_number}
                onChange={(e) => setForm({ ...form, reference_number: e.target.value })}
                className="input-classic"
                placeholder={t("referencePlaceholder")}
              />
            </div>
          </div>

          <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 flex gap-2.5 shrink-0">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">
              {t("cancel")}
            </button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">
              {saving ? t("saving") : t("save")}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}