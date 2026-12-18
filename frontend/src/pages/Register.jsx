import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Globe,
  Sun,
  Moon,
  User,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Wallet,
  UserPlus,
} from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { useTheme } from "../context/ThemeContext";

export default function Register() {
  const { register } = useAuth();
  const { lang, setLang, t } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    username: "",
    email: "",
    full_name: "",
    phone: "",
    password: "",
    password2: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await register(form);
      toast.success(t("registerSuccess"));
      navigate("/");
    } catch (err) {
      const d = err.response?.data;
      if (d && typeof d === "object") {
        const firstKey = Object.keys(d)[0];
        const msg = Array.isArray(d[firstKey]) ? d[firstKey][0] : d[firstKey];
        toast.error(msg || t("registerFailed"));
      } else toast.error(t("registerFailed"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-[#92a8d3] dark:bg-slate-950 transition-colors duration-300">
      {/* Left Panel - Visual (Desktop only) */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-gradient-to-br from-[#002266] via-[#003399] to-[#001133]">
        <div
          className="absolute inset-0 opacity-25 bg-cover bg-center"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1621416894569-0f39ed31d247?auto=format&fit=crop&w=1400&q=80')",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#001133]/95 via-[#003399]/70 to-transparent" />

        <div className="relative z-10 flex flex-col justify-between p-12 text-white w-full">
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center border border-white/20">
              <Wallet size={22} />
            </span>
            <div>
              <div className="text-lg font-extrabold tracking-tight">{t("appName")}</div>
              <div className="text-xs text-brand-200">{t("appSubtitle")}</div>
            </div>
          </div>

          <div className="space-y-6 max-w-md">
            <h2 className="text-4xl font-extrabold leading-tight">
              {t("heroRegisterTitle")}
            </h2>
            <p className="text-brand-100 text-sm leading-relaxed">
              {t("heroRegisterDesc")}
            </p>
          </div>

          <div className="text-xs text-brand-200">
            © {new Date().getFullYear()} {t("appName")} · {t("appSubtitle")}
          </div>
        </div>
      </div>

      {/* Right Panel - Form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 relative">
        {/* Top-right controls */}
        <div className="absolute top-4 right-4 flex items-center gap-2 z-10">
          <div className="flex items-center gap-1 bg-white/95 dark:bg-slate-800/95 backdrop-blur-sm rounded-xl p-1 shadow-md border border-dark-900/10 dark:border-slate-700">
            <Globe size={15} className="text-brand-900 dark:text-brand-400 ml-2 mr-1" />
            {["sw", "en"].map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLang(l)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                  lang === l
                    ? "bg-brand-900 dark:bg-brand-500 text-white dark:text-dark-900 shadow-sm"
                    : "text-dark-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
                }`}
              >
                {l === "sw" ? "SW" : "EN"}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            className="w-10 h-10 rounded-xl bg-white/95 dark:bg-slate-800/95 backdrop-blur-sm shadow-md border border-dark-900/10 dark:border-slate-700 flex items-center justify-center text-dark-900 dark:text-amber-300 hover:scale-105 transition"
            title={theme === "dark" ? t("lightMode") : t("darkMode")}
          >
            {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>

        <div className="w-full max-w-md bg-white/95 dark:bg-slate-800/95 backdrop-blur-md rounded-3xl shadow-2xl border border-dark-900/10 dark:border-slate-700 p-8 sm:p-10">
          <div className="text-center mb-6">
            <div className="w-16 h-16 bg-brand-900 dark:bg-brand-500 text-white dark:text-dark-900 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg">
              <UserPlus size={28} strokeWidth={2.2} />
            </div>
            <h1 className="text-2xl font-extrabold text-dark-900 dark:text-white tracking-tight">
              {t("registerTitle")}
            </h1>
            <p className="text-sm text-dark-700 dark:text-slate-300 mt-1">
              {t("registerSubtitle")}
            </p>
          </div>

          <form onSubmit={onSubmit} className="space-y-3">
            {/* Username */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-dark-700 dark:text-slate-300 mb-1">
                {t("username")}
              </label>
              <div className="relative">
                <User
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none z-10"
                />
                <input
                  type="text"
                  name="username"
                  required
                  value={form.username}
                  onChange={onChange}
                  className="input-classic input-with-icon"
                  placeholder="jina_lako"
                />
              </div>
            </div>

            {/* Email */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-dark-700 dark:text-slate-300 mb-1">
                {t("email")}
              </label>
              <div className="relative">
                <Mail
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none z-10"
                />
                <input
                  type="email"
                  name="email"
                  required
                  value={form.email}
                  onChange={onChange}
                  className="input-classic input-with-icon"
                  placeholder="jina@email.com"
                />
              </div>
            </div>

            {/* Full Name + Phone */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-dark-700 dark:text-slate-300 mb-1">
                  {t("fullName")}
                </label>
                <input
                  type="text"
                  name="full_name"
                  value={form.full_name}
                  onChange={onChange}
                  className="input-classic"
                  placeholder="Jina Kamili"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-dark-700 dark:text-slate-300 mb-1">
                  {t("phone")}
                </label>
                <div className="relative">
                  <Phone
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none z-10"
                  />
                  <input
                    type="text"
                    name="phone"
                    value={form.phone}
                    onChange={onChange}
                    className="input-classic input-with-icon"
                    placeholder="07XX..."
                  />
                </div>
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-dark-700 dark:text-slate-300 mb-1">
                {t("password")}
              </label>
              <div className="relative">
                <Lock
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none z-10"
                />
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  required
                  value={form.password}
                  onChange={onChange}
                  className="input-classic input-with-icon input-with-icon-right"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 z-10"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-dark-700 dark:text-slate-300 mb-1">
                {t("confirmPassword")}
              </label>
              <div className="relative">
                <Lock
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none z-10"
                />
                <input
                  type={showPassword ? "text" : "password"}
                  name="password2"
                  required
                  value={form.password2}
                  onChange={onChange}
                  className="input-classic input-with-icon input-with-icon-right"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full btn-primary py-3 text-sm font-bold flex items-center justify-center gap-2 mt-2"
            >
              {loading ? t("creating") : t("createAccount")}
              {!loading && <ArrowRight size={16} />}
            </button>
          </form>

          <p className="text-center text-sm text-dark-700 dark:text-slate-300 mt-5">
            {t("haveAccount")}{" "}
            <Link
              to="/login"
              className="text-brand-900 dark:text-brand-400 font-bold hover:underline"
            >
              {t("loginLink")}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}