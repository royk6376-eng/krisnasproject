"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  Bot,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import { useI18n, LANG_OPTIONS } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/lib/toast";
import type { Lang } from "@/lib/modules";

export function Nav() {
  const { t, lang, setLang } = useI18n();
  const { user, signOut, ready } = useAuth();
  const { toast } = useToast();
  const pathname = usePathname() || "/";
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");

  const links = [
    { href: "/", label: t("nav_home"), icon: Sparkles },
    { href: "/tools/", label: t("nav_tools"), icon: ShieldCheck },
    { href: "/assistant/", label: t("nav_assistant"), icon: Bot },
  ];

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href.replace(/\/$/, "")));

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    const query = q.trim();
    setOpen(false);
    router.push(query ? `/search/?q=${encodeURIComponent(query)}` : "/search/");
  }

  async function handleSignOut() {
    await signOut();
    setOpen(false);
    toast(t("nav_logout") + " ✓");
    router.push("/");
  }

  return (
    <header className="sticky top-0 z-50 border-b border-white/8 bg-[#080b14]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2.5" onClick={() => setOpen(false)}>
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand via-violet to-cyan shadow-lg shadow-brand/30">
            <Bot className="h-5 w-5 text-white" />
          </span>
          <span className="text-[17px] font-extrabold tracking-tight">
            Bengal<span className="grad-text">Assist</span>
          </span>
        </Link>

        <nav className="ml-4 hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                isActive(l.href) ? "bg-white/8 text-white" : "text-muted hover:bg-white/5 hover:text-ink"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <form onSubmit={submitSearch} className="relative ml-auto hidden max-w-xs flex-1 lg:block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t("search_placeholder")}
            aria-label={t("search_btn")}
            className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-2 pl-9 pr-3 text-sm text-ink placeholder:text-slate-500 outline-none transition focus:border-brand/60 focus:ring-2 focus:ring-brand/20"
          />
        </form>

        <div className="ml-auto flex items-center gap-2 lg:ml-0">
          <label className="sr-only" htmlFor="lang-select">
            {t("nav_language")}
          </label>
          <select
            id="lang-select"
            value={lang}
            onChange={(e) => setLang(e.target.value as Lang)}
            className="rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1.5 text-xs font-semibold text-ink outline-none transition focus:border-brand/60"
            aria-label={t("nav_language")}
          >
            {LANG_OPTIONS.map((l) => (
              <option key={l.code} value={l.code} className="bg-surface">
                {l.label}
              </option>
            ))}
          </select>

          {ready &&
            (user ? (
              <div className="hidden items-center gap-1.5 sm:flex">
                {user.role === "admin" && (
                  <Link
                    href="/admin/"
                    className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 bg-white/[0.04] text-violet transition hover:bg-white/8"
                    title={t("nav_admin")}
                  >
                    <LayoutDashboard className="h-4 w-4" />
                  </Link>
                )}
                <Link
                  href="/dashboard/"
                  className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-2 text-xs font-semibold text-ink transition hover:bg-white/8"
                  title={t("nav_dashboard")}
                >
                  <UserRound className="h-4 w-4 text-cyan" />
                  <span className="max-w-[90px] truncate">{user.name}</span>
                </Link>
                <button
                  onClick={handleSignOut}
                  className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 bg-white/[0.04] text-muted transition hover:bg-white/8 hover:text-rose-300"
                  title={t("nav_logout")}
                  aria-label={t("nav_logout")}
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <Link
                href="/login/"
                className="hidden items-center gap-1.5 rounded-lg bg-gradient-to-r from-brand to-violet px-3.5 py-2 text-xs font-semibold text-white shadow-lg shadow-brand/25 transition hover:brightness-110 sm:flex"
              >
                <LogIn className="h-4 w-4" />
                {t("nav_login")}
              </Link>
            ))}

          <button
            onClick={() => setOpen((v) => !v)}
            className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 bg-white/[0.04] text-ink md:hidden"
            aria-label="Menu"
            aria-expanded={open}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-white/8 bg-[#0b1120]/95 px-4 pb-5 pt-4 md:hidden">
          <form onSubmit={submitSearch} className="relative mb-3">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t("search_placeholder")}
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-2.5 pl-9 pr-3 text-sm text-ink placeholder:text-slate-500 outline-none focus:border-brand/60"
            />
          </form>
          <div className="flex flex-col gap-1">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium ${
                  isActive(l.href) ? "bg-white/8 text-white" : "text-muted"
                }`}
              >
                <l.icon className="h-4 w-4" />
                {l.label}
              </Link>
            ))}
            {user ? (
              <>
                <Link
                  href="/dashboard/"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-muted"
                >
                  <UserRound className="h-4 w-4" /> {t("nav_dashboard")}
                </Link>
                {user.role === "admin" && (
                  <Link
                    href="/admin/"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-muted"
                  >
                    <LayoutDashboard className="h-4 w-4" /> {t("nav_admin")}
                  </Link>
                )}
                <button
                  onClick={handleSignOut}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-rose-300"
                >
                  <LogOut className="h-4 w-4" /> {t("nav_logout")}
                </button>
              </>
            ) : (
              <Link
                href="/login/"
                onClick={() => setOpen(false)}
                className="mt-1 flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand to-violet px-3 py-2.5 text-sm font-semibold text-white"
              >
                <LogIn className="h-4 w-4" /> {t("nav_login")}
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
