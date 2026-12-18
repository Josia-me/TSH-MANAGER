// frontend/src/pages/Categories.jsx
import { useEffect, useState, useCallback } from "react";
import toast from "react-hot-toast";
import { Tags, Plus, Pencil, Trash2, Inbox, Wallet } from "lucide-react";
import api from "../api/axios";
import { formatTSH, parseAmountInput } from "../utils/format";
import { useLanguage } from "../context/LanguageContext";
import { ListSkeleton, EmptyState } from "../components/Loaders";

export default function Categories() {
  const { t } = useLanguage();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name: "", type: "EXPENSE", monthly_budget: "" });
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/categories/", { params: { page_size: 100 } });
      setCategories(data.results || data);
    } catch {
      toast.error(t("failedLoadCategories"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        type: form.type,
        monthly_budget:
          form.type === "EXPENSE" && form.monthly_budget
            ? Number(parseAmountInput(form.monthly_budget))
            : null,
      };
      if (editing) {
        await api.put(`/categories/${editing.id}/`, payload);
        toast.success(t("updated"));
      } else {
        await api.post("/categories/", payload);
        toast.success(t("created"));
      }
      setForm({ name: "", type: "EXPENSE", monthly_budget: "" });
      setEditing(null);
      fetchData();
    } catch (err) {
      const d = err.response?.data;
      toast.error(d ? JSON.stringify(d) : t("saveFailed"));
    } finally {
      setSaving(false);
    }
  };

  const onEdit = (c) => {
    setEditing(c);
    setForm({
      name: c.name,
      type: c.type,
      monthly_budget: c.monthly_budget || "",
    });
  };
  const onCancel = () => {
    setEditing(null);
    setForm({ name: "", type: "EXPENSE", monthly_budget: "" });
  };
  const onDelete = async (id) => {
    if (!confirm(t("deleteCategoryConfirm"))) return;
    try {
      await api.delete(`/categories/${id}/`);
      toast.success(t("deleted"));
      fetchData();
    } catch {
      toast.error(t("cannotDeleteCategory"));
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-dark-900 dark:text-white flex items-center gap-2">
          <Tags size={26} className="text-brand-900 dark:text-brand-400" />
          {t("categoriesTitle")}
        </h1>
        <p className="text-sm font-medium text-dark-700 dark:text-slate-300">
          {t("categoriesSubtitle")}
        </p>
      </div>

      <div className="card-classic p-4">
        <form onSubmit={onSubmit} className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder={t("categoryNamePlaceholder")}
              className="input-classic md:col-span-4"
            />
            <select
              value={form.type}
              onChange={(e) =>
                setForm({
                  ...form,
                  type: e.target.value,
                  monthly_budget: e.target.value === "INCOME" ? "" : form.monthly_budget,
                })
              }
              className="input-classic md:col-span-3"
            >
              <option value="EXPENSE">{t("expense")}</option>
              <option value="INCOME">{t("income")}</option>
            </select>
            <input
              type="text"
              inputMode="decimal"
              value={form.monthly_budget}
              onChange={(e) =>
                setForm({ ...form, monthly_budget: parseAmountInput(e.target.value) })
              }
              placeholder={
                form.type === "EXPENSE"
                  ? t("monthlyBudgetPlaceholder")
                  : t("naForIncome")
              }
              disabled={form.type === "INCOME"}
              className="input-classic md:col-span-3 disabled:opacity-50 disabled:bg-slate-100 dark:disabled:bg-slate-700"
            />
            <button
              type="submit"
              disabled={saving}
              className="btn-primary md:col-span-2 flex items-center justify-center gap-2"
            >
              <Plus size={16} strokeWidth={2.5} />
              {editing ? t("update") : t("addCategory")}
            </button>
          </div>
          {editing && (
            <div className="flex justify-end">
              <button type="button" onClick={onCancel} className="btn-secondary text-xs">
                {t("cancelEdit")}
              </button>
            </div>
          )}
        </form>
      </div>

      {loading ? (
        <ListSkeleton rows={5} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {["INCOME", "EXPENSE"].map((type) => {
            const list = categories.filter((c) => c.type === type);
            const titleKey =
              type === "INCOME" ? "noIncomeCategories" : "noExpenseCategories";
            return (
              <div key={type} className="card-classic p-5">
                <h2
                  className={`font-extrabold mb-3 uppercase tracking-wide text-sm ${
                    type === "INCOME"
                      ? "text-brand-900 dark:text-brand-300"
                      : "text-red-600 dark:text-red-400"
                  }`}
                >
                  {type === "INCOME" ? t("income") : t("expense")} ({list.length})
                </h2>
                {list.length === 0 ? (
                  <EmptyState
                    icon={Inbox}
                    title={t(titleKey)}
                    description={t("addCategoryAbove")}
                  />
                ) : (
                  <div className="space-y-2">
                    {list.map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-700/60 border border-slate-100 dark:border-slate-600 hover:bg-white dark:hover:bg-slate-700 transition-colors"
                      >
                        <div>
                          <span className="text-sm font-semibold text-dark-900 dark:text-white">
                            {c.name}
                          </span>
                          {c.monthly_budget && (
                            <div className="flex items-center gap-1 text-[11px] font-medium text-dark-700 dark:text-slate-300 mt-0.5">
                              <Wallet size={11} />
                              {t("budgetPerMonth")}: {formatTSH(c.monthly_budget)}
                              {t("perMonth")}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => onEdit(c)}
                            className="inline-flex items-center gap-1 text-brand-900 dark:text-brand-300 hover:underline text-xs font-semibold"
                          >
                            <Pencil size={12} /> {t("edit")}
                          </button>
                          <button
                            onClick={() => onDelete(c.id)}
                            className="inline-flex items-center gap-1 text-red-600 dark:text-red-400 hover:underline text-xs font-semibold"
                          >
                            <Trash2 size={12} /> {t("delete")}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}