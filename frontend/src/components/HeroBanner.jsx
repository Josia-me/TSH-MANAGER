// frontend/src/components/QuickActionCards.jsx
import { PlusCircle, UserCircle, FileBarChart2, Tags } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";

export default function QuickActionCards() {
  const navigate = useNavigate();
  const { t } = useLanguage();

  const cards = [
    {
      label: t("addTransaction") || "Add Transaction",
      icon: PlusCircle,
      onClick: () => navigate("/transactions"),
      color: "from-blue-600 to-blue-800",
    },
    {
      label: "My Profile",
      icon: UserCircle,
      onClick: () => navigate("/profile"),
      color: "from-indigo-600 to-blue-800",
    },
    {
      label: t("reports") || "Reports",
      icon: FileBarChart2,
      onClick: () => navigate("/reports"),
      color: "from-sky-600 to-blue-800",
    },
    {
      label: t("categories") || "Categories",
      icon: Tags,
      onClick: () => navigate("/categories"),
      color: "from-cyan-600 to-blue-800",
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((c) => {
        const Icon = c.icon;
        return (
          <button
            key={c.label}
            onClick={c.onClick}
            className="bg-white/95 dark:bg-slate-950 hover:bg-white dark:hover:bg-slate-900 rounded-xl p-5 flex flex-col items-center justify-center gap-3 shadow-lg border border-slate-200/60 dark:border-slate-800 hover:-translate-y-1 hover:shadow-2xl transition-all group"
          >
            <span
              className={`w-12 h-12 rounded-full bg-gradient-to-br ${c.color} text-white flex items-center justify-center shadow-md group-hover:scale-110 transition-transform`}
            >
              <Icon size={22} strokeWidth={2.2} />
            </span>
            <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
              {c.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}