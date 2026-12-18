// frontend/src/components/Sidebar.jsx
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  ArrowLeftRight,
  Tags,
  BarChart3,
  Sun,
  Moon,
  Globe,
} from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import { useTheme } from "../context/ThemeContext";

export default function Sidebar() {
  const { lang, setLang, t } = useLanguage();
  const { theme, toggleTheme } = useTheme();

  const nav = [
    { to: "/", label: t("dashboard"), icon: LayoutDashboard },
    { to: "/transactions", label: t("transactions"), icon: ArrowLeftRight },
    { to: "/categories", label: t("categories"), icon: Tags },
    { to: "/reports", label: t("reports"), icon: BarChart3 },
  ];

  return (
    <aside className="hidden md:flex flex-col items-center w-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/80 dark:border-slate-700/80 rounded-3xl shadow-xl py-5 px-2 fixed left-4 top-1/2 -translate-y-1/2 z-40 max-h-[85vh] overflow-y-auto">
      {/* Navigation Icons */}
      <nav className="flex flex-col items-center gap-3 flex-1">
        {nav.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            title={label}
            className={({ isActive }) =>
              `w-12 h-12 rounded-full flex items-center justify-center transition-all duration-200 ${
                isActive
                  ? "bg-brand-900 text-white shadow-lg scale-105"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-brand-50 dark:hover:bg-slate-700 hover:text-brand-900 dark:hover:text-white shadow-sm"
              }`
            }
          >
            <Icon size={20} strokeWidth={2} />
          </NavLink>
        ))}
      </nav>

      {/* Bottom Controls: Language Switch + Theme Switch */}
      <div className="flex flex-col items-center gap-3 pt-4 mt-2 border-t border-slate-200 dark:border-slate-700 w-full">
        {/* Language Switch */}
        <button
          type="button"
          onClick={() => setLang(lang === "sw" ? "en" : "sw")}
          title={lang === "sw" ? "Switch to English" : "Badili kwenda Kiswahili"}
          className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-brand-50 dark:hover:bg-slate-700 flex flex-col items-center justify-center transition shadow-sm"
        >
          <Globe size={15} strokeWidth={2} />
          <span className="text-[9px] font-extrabold tracking-wide mt-0.5">
            {lang.toUpperCase()}
          </span>
        </button>

        {/* Theme Switch */}
        <button
          type="button"
          onClick={toggleTheme}
          title={theme === "dark" ? t("lightMode") : t("darkMode")}
          className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-amber-300 hover:bg-brand-50 dark:hover:bg-slate-700 flex items-center justify-center transition shadow-sm"
        >
          {theme === "dark" ? (
            <Sun size={19} strokeWidth={2} />
          ) : (
            <Moon size={19} strokeWidth={2} />
          )}
        </button>
      </div>
    </aside>
  );
}