import { useEffect, useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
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
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { useTheme } from "../context/ThemeContext";
import Sidebar from "./Sidebar";

export default function Layout() {
  const { user, logout } = useAuth();
  const { lang, setLang, t } = useLanguage();
  const { theme, toggleTheme } = useTheme();

  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll(); // kagua state ya mwanzo
    return () => window.removeEventListener("scroll", onScroll);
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
        {/* Floating Top Bar with Scroll Fade */}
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

            {/* Controls (kulia) */}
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

              {/* Notification Bell */}
              <button
                type="button"
                title={t("budgetAlerts")}
                className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-brand-50 dark:hover:bg-slate-700 flex items-center justify-center relative transition"
              >
                <Bell size={17} />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500" />
              </button>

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