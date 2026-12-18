// frontend/src/pages/Profile.jsx
import { useEffect, useState, useRef } from "react";
import toast from "react-hot-toast";
import {
  UserCircle,
  Mail,
  Phone,
  User,
  Save,
  ShieldCheck,
  Calendar,
  Tags,
  ArrowLeftRight,
  Camera,
} from "lucide-react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";

export default function Profile() {
  const { user, refreshUser } = useAuth();
  const { t } = useLanguage();

  const [form, setForm] = useState({
    full_name: user?.full_name || "",
    email: user?.email || "",
    phone: user?.phone || "",
  });
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [avatarFile, setAvatarFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef(null);

  const [stats, setStats] = useState({
    transactions: 0,
    categories: 0,
    memberSince: "—",
  });

  useEffect(() => {
    if (user) {
      setForm({
        full_name: user.full_name || "",
        email: user.email || "",
        phone: user.phone || "",
      });
    }
  }, [user]);

  useEffect(() => {
    Promise.all([
      api.get("/transactions/", { params: { page_size: 1 } }),
      api.get("/categories/", { params: { page_size: 1 } }),
    ])
      .then(([tx, cat]) => {
        setStats((prev) => ({
          ...prev,
          transactions: tx.data.count ?? tx.data.results?.length ?? 0,
          categories: cat.data.count ?? cat.data.results?.length ?? 0,
        }));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (user?.date_joined) {
      const d = new Date(user.date_joined);
      setStats((prev) => ({
        ...prev,
        memberSince: d.toLocaleDateString("en-GB", {
          year: "numeric",
          month: "short",
          day: "numeric",
        }),
      }));
    }
  }, [user]);

  const initials = (user?.full_name || user?.username || "U")
    .split(" ")
    .map((s) => s[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("full_name", form.full_name);
      fd.append("email", form.email);
      fd.append("phone", form.phone);
      if (avatarFile) {
        fd.append("avatar", avatarFile);
      }
      await api.patch("/auth/me/", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      await refreshUser();
      toast.success(t("profileUpdated") || "Profile updated!");
      setAvatarFile(null);
      setAvatarPreview(null); // Clear preview; avatar_url mpya itatumika
    } catch (err) {
      const d = err.response?.data;
      toast.error(d ? JSON.stringify(d) : "Update failed");
    } finally {
      setSaving(false);
    }
  };

  // 👇 Tumia avatar_url moja kwa moja
  const avatarSrc = avatarPreview || user?.avatar_url || null;

  return (
    <div className="space-y-6 animate-fadeIn max-w-4xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
          <UserCircle size={26} className="text-brand-900 dark:text-brand-400" />
          {t("profileTitle")}
        </h1>
        <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
          {t("profileSubtitle")}
        </p>
      </div>

      {/* Avatar + Info Card */}
      <div className="card-classic p-6 flex flex-col sm:flex-row items-center gap-6">
        <div className="relative group">
          {avatarSrc ? (
            <img
              src={avatarSrc}
              alt="Avatar"
              className="w-24 h-24 rounded-full object-cover shadow-lg border-4 border-white dark:border-slate-700"
            />
          ) : (
            <div className="w-24 h-24 rounded-full bg-brand-900 text-white flex items-center justify-center text-3xl font-extrabold shadow-lg">
              {initials}
            </div>
          )}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-brand-900 dark:text-brand-300 flex items-center justify-center shadow-md hover:scale-105 transition"
            title={t("changePhoto")}
          >
            <Camera size={15} />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={onFileChange}
            className="hidden"
          />
        </div>

        <div className="text-center sm:text-left">
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
            {user?.full_name || user?.username}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">@{user?.username}</p>
          <div className="flex flex-wrap justify-center sm:justify-start gap-3 mt-3 text-xs font-medium text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-700">
              <Mail size={13} /> {user?.email || "—"}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-700">
              <Phone size={13} /> {user?.phone || "—"}
            </span>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <div className="card-classic p-5 flex items-center gap-3">
          <span className="w-11 h-11 rounded-xl bg-brand-900 text-white flex items-center justify-center">
            <ArrowLeftRight size={18} />
          </span>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">{t("transactions")}</div>
            <div className="text-lg font-extrabold text-slate-900 dark:text-white">{stats.transactions}</div>
          </div>
        </div>

        <div className="card-classic p-5 flex items-center gap-3">
          <span className="w-11 h-11 rounded-xl bg-brand-900 text-white flex items-center justify-center">
            <Tags size={18} />
          </span>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">{t("categories")}</div>
            <div className="text-lg font-extrabold text-slate-900 dark:text-white">{stats.categories}</div>
          </div>
        </div>

        <div className="card-classic p-5 flex items-center gap-3 col-span-2 md:col-span-1">
          <span className="w-11 h-11 rounded-xl bg-brand-900 text-white flex items-center justify-center">
            <Calendar size={18} />
          </span>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">{t("memberSince")}</div>
            <div className="text-sm font-bold text-slate-900 dark:text-white">{stats.memberSince}</div>
          </div>
        </div>
      </div>

      {/* Edit Profile Form */}
      <div className="card-classic p-6">
        <h3 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
          <ShieldCheck size={18} className="text-brand-900 dark:text-brand-400" />
          {t("editProfile")}
        </h3>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                {t("fullName")}
              </label>
              <div className="relative">
                <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  name="full_name"
                  value={form.full_name}
                  onChange={onChange}
                  className="input-classic input-with-icon"
                  placeholder="Jina Kamili"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                {t("email")}
              </label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={onChange}
                  className="input-classic input-with-icon"
                  placeholder="jina@email.com"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                {t("phone")}
              </label>
              <div className="relative">
                <Phone size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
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

          <div className="flex justify-end">
            <button type="submit" disabled={saving} className="btn-primary flex items-center gap-2">
              <Save size={16} />
              {saving ? t("saving") : t("saveChanges")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}