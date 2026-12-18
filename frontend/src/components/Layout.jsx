import { useEffect, useState, useRef } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  ArrowLeftRight,
  Tags,
  BarChart3,
  LogOut,
  Wallet,
  Sun,
  Moon,
  Bell,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { useTheme } from "../context/ThemeContext";
import api from "../api/axios";
import { formatTSH } from "../utils/format";
import Sidebar from "./Sidebar";

export default function Layout() {
  const { user, logout } = useAuth();
  const { lang, setLang, t } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [scrolled, setScrolled] = useState(false);
  const [alerts, setAlerts] = useState([]);
  const [showBell, setShowBell] = useState(false);
  const bellRef = useRef(null);

  // Scroll fade
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Fetch alerts
  useEffect(() => {
    api
      .get("/dashboard/summary/")
      .then(({ data }) => {
        const list = (data.budget_alerts || []).filter(
          (b) => b.status === "warning" || b.status === "limit" || b.status === "over"
        );
        setAlerts(list);
      })
      .catch(() => {});
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (bellRef.current && !bellRef.current.contains(e.target)) {
        setShowBell(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const nav = [
    { to: "/", label: t("dashboard"), icon: LayoutDashboard },
    { to: "/transactions", label: t("transactions"), icon: ArrowLeftRight },
    { to: "/categories", label: t("categories"), icon: Tags },
    { to: "/reports", label: t("reports"), icon: BarChart3 },
  ];

  const initials = (user?.full_name || user?.username || "U")
    .split(" ")
    .map((s) => s[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen flex bg-transparent">
      {/* Floating Sidebar */}
      <Sidebar />

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0 md:pl-24">
        {/* Floating Top Bar */}
        <header
          className={`fixed top-4 left-4 right-4 md:left-28 md:right-6 z-40 backdrop-blur-md border border-slate-200/80 dark:border-slate-700/80 rounded-2xl transition-all duration-300 ease-out ${
            scrolled
              ? "bg-white/60 dark:bg-slate-900/55 opacity-80 shadow-md scale-[0.985] py-0"
              : "bg-white/90 dark:bg-slate-900/90 opacity-100 shadow-xl"
          }`}
        >
          <div
            className={`px-4 sm:px-6 flex items-center justify-between gap-4 transition-all duration-300 ${
              scrolled ? "h-14" : "h-16"
            }`}
          >
            {/* Brand */}
            <Link to="/" className="flex items-center gap-2.5 shrink-0">
              <span
                className={`rounded-xl bg-brand-900 text-white flex items-center justify-center shadow-sm transition-all duration-300 ${
                  scrolled ? "w-8 h-8" : "w-9 h-9"
                }`}
              >
                <Wallet size={scrolled ? 16 : 18} strokeWidth={2.4} />
              </span>
              <div className="leading-tight">
                <div className="text-sm font-extrabold text-brand-900 dark:text-white">
                  TSH MANAGER
                </div>
                <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400 hidden sm:block">
                  Cash Management System
                </div>
              </div>
            </Link>

            {/* Controls */}
            <div className="flex items-center gap-2.5 shrink-0 ml-auto">
              {/* Mobile Language */}
              <div className="md:hidden flex items-center bg-slate-100 dark:bg-slate-800 rounded-lg p-0.5">
                {["sw", "en"].map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => setLang(l)}
                    className={`px-2 py-1 rounded-md text-[10px] font-bold ${
                      lang === l
                        ? "bg-brand-900 text-white"
                        : "text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    {l.toUpperCase()}
                  </button>
                ))}
              </div>

              {/* Mobile Theme */}
              <button
                type="button"
                onClick={toggleTheme}
                className="md:hidden w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-amber-300 flex items-center justify-center"
              >
                {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
              </button>

              {/* Notification Bell + Dropdown */}
              <div className="relative" ref={bellRef}>
                <button
                  type="button"
                  onClick={() => setShowBell((s) => !s)}
                  title={t("budgetAlerts")}
                  className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-brand-50 dark:hover:bg-slate-700 flex items-center justify-center relative transition"
                >
                  <Bell size={17} />
                  {alerts.length > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center shadow">
                      {alerts.length > 9 ? "9+" : alerts.length}
                    </span>
                  )}
                </button>

                {showBell && (
                  <div className="absolute right-0 mt-3 w-96 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden animate-modalIn z-50">
                    {/* Header */}
                    <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <AlertTriangle size={16} className="text-amber-500 shrink-0" />
                        <span className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                          {t("budgetAlerts")}
                        </span>
                      </div>
                      {alerts.length > 0 && (
                        <span className="shrink-0 inline-flex items-center px-2 py-0.5 rounded-full bg-red-50 dark:bg-red-900/40 text-red-600 dark:text-red-300 text-[11px] font-bold border border-red-200 dark:border-red-800">
                          {alerts.length}
                        </span>
                      )}
                    </div>

                    {/* Body */}
                    {alerts.length === 0 ? (
                      <div className="p-8 text-center">
                        <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-3">
                          <CheckCircle2 size={24} />
                        </div>
                        <div className="text-sm font-bold text-slate-900 dark:text-white">
                          Hakuna tahadhari kwa sasa
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                          Bajeti zako zote ziko sawa mwezi huu.
                        </p>
                      </div>
                    ) : (
                      <div className="max-h-96 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-700">
                        {alerts.map((a) => {
                          const isOver = a.status === "over" || a.percentage > 100;
                          const isLimit = a.status === "limit" || a.percentage === 100;
                          const Icon = isOver || isLimit ? AlertCircle : AlertTriangle;
                          const pct = Math.min(a.percentage, 100);
                          const barColor =
                            isOver || isLimit ? "bg-red-600" : "bg-amber-500";
                          const textColor =
                            isOver || isLimit
                              ? "text-red-600 dark:text-red-400"
                              : "text-amber-600 dark:text-amber-400";

                          return (
                            <button
                              key={a.category_id}
                              onClick={() => {
                                setShowBell(false);
                                navigate("/categories");
                              }}
                              className="w-full text-left px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition block"
                            >
                              <div className="flex items-center justify-between gap-2 mb-1.5">
                                <div className="flex items-center gap-2 min-w-0">
                                  <Icon size={15} className={`${textColor} shrink-0`} />
                                  <span className="font-bold text-sm text-slate-900 dark:text-white truncate">
                                    {a.category}
                                  </span>
                                </div>
                                <span
                                  className={`shrink-0 text-[11px] font-bold px-2 py-0.5 rounded-full ${
                                    isOver || isLimit
                                      ? "bg-red-50 text-red-700 dark:bg-red-900/40 dark:text-red-300"
                                      : "bg-amber-50 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300"
                                  }`}
                                >
                                  {a.percentage.toFixed(1)}%
                                </span>
                              </div>
                              <div className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                                {formatTSH(a.spent)} / {formatTSH(a.budget)}
                              </div>
                              <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${barColor}`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Footer */}
                    {alerts.length > 0 && (
                      <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70">
                        <button
                          onClick={() => {
                            setShowBell(false);
                            navigate("/categories");
                          }}
                          className="w-full flex items-center justify-center gap-1.5 text-xs font-bold text-brand-900 dark:text-brand-400 hover:underline"
                        >
                          Tazama bajeti zote <ArrowRight size={13} />
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Profile */}
              <div className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800">
                <span className="w-8 h-8 rounded-full bg-brand-900 text-white text-[11px] font-bold flex items-center justify-center overflow-hidden shrink-0">
                  {user?.avatar_url ? (
                    <img
                      src={user.avatar_url}
                      alt="Avatar"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    initials
                  )}
                </span>
                <span className="hidden sm:inline text-xs font-semibold text-slate-700 dark:text-slate-200 max-w-[120px] truncate">
                  {user?.full_name || user?.username}
                </span>
              </div>

              {/* Logout */}
              <button
                onClick={logout}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs font-bold transition"
              >
                <LogOut size={14} />
                <span className="hidden sm:inline">{t("logout")}</span>
              </button>
            </div>
          </div>

          {/* Mobile Nav */}
          <nav className="md:hidden flex gap-1.5 px-4 pb-3 overflow-x-auto">
            {nav.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === "/"}
                className={({ isActive }) =>
                  `flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                    isActive
                      ? "bg-brand-900 text-white"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                  }`
                }
              >
                <Icon size={14} />
                {label}
              </NavLink>
            ))}
          </nav>
        </header>

        {/* Page Content */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 pt-24 pb-6 animate-fadeIn">
          <Outlet />
        </main>

        <footer className="text-center py-4 text-xs font-medium text-dark-900/70 dark:text-slate-400">
          © {new Date().getFullYear()} TSH MANAGER · Cash Management System
        </footer>
      </div>
    </div>
  );
}