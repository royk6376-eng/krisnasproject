"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  BadgeCheck,
  Bell,
  Bookmark,
  BookmarkX,
  CalendarDays,
  ChevronRight,
  Clock3,
  ExternalLink,
  FileText,
  LayoutDashboard,
  LogIn,
  Mail,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserRound,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import {
  deleteItem,
  listActivity,
  listBookmarks,
  listItems,
  listNotifications,
  markNotificationsRead,
  toggleBookmark,
} from "@/lib/store";
import { MODULE_BY_SLUG, type Lang } from "@/lib/modules";
import type { ActivityEntry, Bookmark as BookmarkT, Item, Notification } from "@/lib/types";
import {
  Badge,
  Button,
  EmptyState,
  Notice,
  PageHero,
  Spinner,
  btnGhost,
  btnPrimary,
  cardCls,
  inputCls,
} from "@/components/ui";
import { cn, fmtDate, timeAgo } from "@/lib/utils";

type Tab = "overview" | "items" | "bookmarks" | "notifications" | "activity" | "profile";

function statusTone(s: string): "slate" | "blue" | "green" | "amber" | "rose" {
  if (s === "open") return "blue";
  if (s === "resolved" || s === "approved") return "green";
  if (s === "pending" || s === "in_progress") return "amber";
  if (s === "rejected") return "rose";
  return "slate";
}

export default function DashboardPage() {
  const { t, p, lang } = useI18n();
  const { user, ready, updateProfile } = useAuth();
  const { toast } = useToast();

  const [tab, setTab] = useState<Tab>("overview");
  const [items, setItems] = useState<Item[]>([]);
  const [bookmarks, setBookmarks] = useState<BookmarkT[]>([]);
  const [notes, setNotes] = useState<Notification[]>([]);
  const [activity, setActivity] = useState<ActivityEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileErr, setProfileErr] = useState("");

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [all, marks, ns] = await Promise.all([listItems(), listBookmarks(user.id), listNotifications(user.id)]);
      setItems(all.filter((i) => i.owner_id === user.id));
      setBookmarks(marks);
      setNotes(ns);
      setActivity(listActivity(user.id));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (ready && user) load();
    if (ready && !user) setLoading(false);
  }, [ready, user, load]);

  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setBio(user.bio || "");
    }
  }, [user]);

  const unread = useMemo(() => notes.filter((n) => !n.read).length, [notes]);
  const usedModules = useMemo(() => Array.from(new Set(items.map((i) => i.module))), [items]);

  async function removeItem(it: Item) {
    if (!window.confirm(t("common_confirm_delete"))) return;
    setBusy(it.id);
    try {
      await deleteItem(it.id);
      setItems((prev) => prev.filter((x) => x.id !== it.id));
      toast(t("common_delete") + " ✓");
    } catch (e: any) {
      toast(e?.message || t("common_error"), "err");
    } finally {
      setBusy(null);
    }
  }

  async function removeBookmark(b: BookmarkT) {
    if (!user) return;
    await toggleBookmark(user.id, b.path, b.label);
    setBookmarks((prev) => prev.filter((x) => x.path !== b.path));
  }

  async function markAllRead() {
    if (!user) return;
    await markNotificationsRead(user.id);
    setNotes((prev) => prev.map((n) => ({ ...n, read: true })));
    toast(t("dash_mark_read") + " ✓");
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileErr("");
    if (!name.trim()) {
      setProfileErr(p("Name cannot be empty.", "নাম খালি রাখা যাবে না।", "नाम खाली नहीं हो सकता।"));
      return;
    }
    setSavingProfile(true);
    try {
      const res = await updateProfile({ name: name.trim(), bio: bio.trim() });
      if (res.error) {
        setProfileErr(res.error);
        return;
      }
      toast(t("dash_saved_ok"));
    } catch (err: any) {
      setProfileErr(err?.message || t("common_error"));
    } finally {
      setSavingProfile(false);
    }
  }

  /* ------------------------------- gate states ------------------------------ */
  if (!ready) {
    return (
      <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-20 text-sm text-muted sm:px-6">
        <Spinner /> {t("common_loading")}
      </div>
    );
  }

  if (!user) {
    return (
      <div>
        <PageHero
          eyebrow={t("nav_dashboard")}
          icon={LayoutDashboard}
          title={t("login_required_title")}
          sub={t("auth_signin_sub")}
        />
        <div className="mx-auto max-w-xl px-4 py-10 sm:px-6">
          <div className={cn(cardCls, "p-6 text-center")}>
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand/15 text-cyan">
              <LogIn className="h-7 w-7" />
            </span>
            <p className="mt-4 text-sm leading-relaxed text-muted">
              {p(
                "Sign in to see your posts, bookmarks, notifications and profile in one place.",
                "আপনার পোস্ট, বুকমার্ক, নোটিফিকেশন ও প্রোফাইল এক জায়গায় দেখতে সাইন ইন করুন।",
                "अपनी पोस्ट, बुकमार्क, सूचनाएँ और प्रोफ़ाइल एक जगह देखने के लिए साइन इन करें।"
              )}
            </p>
            <div className="mt-5 flex flex-col justify-center gap-2.5 sm:flex-row">
              <Link href="/login/?redirect=%2Fdashboard%2F" className={btnPrimary}>
                <LogIn className="h-4 w-4" /> {t("nav_login")}
              </Link>
              <Link href="/tools/" className={btnGhost}>
                {t("nav_tools")}
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const L: Lang = lang;

  const tabs: Array<{ id: Tab; label: string; icon: typeof LayoutDashboard; count?: number }> = [
    { id: "overview", label: t("dash_overview"), icon: LayoutDashboard },
    { id: "items", label: t("dash_myitems"), icon: FileText, count: items.length },
    { id: "bookmarks", label: t("dash_saved"), icon: Bookmark, count: bookmarks.length },
    { id: "notifications", label: t("dash_notes"), icon: Bell, count: unread },
    { id: "activity", label: t("dash_activity"), icon: Activity },
    { id: "profile", label: t("dash_profile"), icon: UserRound },
  ];

  return (
    <div>
      <PageHero eyebrow={t("nav_dashboard")} icon={LayoutDashboard} title={t("dash_title")} sub={t("dash_hi") + ", " + user.name}>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={user.role === "admin" ? "violet" : "slate"}>
            {t("dash_role")}: {user.role === "admin" ? p("Admin", "অ্যাডমিন", "एडमिन") : p("Member", "সদস্য", "सदस्य")}
          </Badge>
          {user.verified ? (
            <Badge tone="green"><BadgeCheck className="h-3 w-3" /> {t("dash_verified")}</Badge>
          ) : (
            <Badge tone="slate">{t("dash_verified")}: {p("No", "না", "नहीं")}</Badge>
          )}
          <Link href="/tools/" className="inline-flex items-center gap-1 text-xs font-semibold text-cyan hover:underline">
            {t("cta_explore")} <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </PageHero>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {/* tabs */}
        <div className="mb-6 flex flex-wrap gap-2">
          {tabs.map((x) => (
            <button
              key={x.id}
              onClick={() => setTab(x.id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition",
                tab === x.id
                  ? "border-brand/50 bg-brand/15 text-white"
                  : "border-white/10 bg-white/[0.03] text-muted hover:text-ink"
              )}
            >
              <x.icon className="h-3.5 w-3.5" /> {x.label}
              {x.count !== undefined && x.count > 0 && (
                <span className={cn("rounded-full px-1.5 py-0.5 text-[10px]", tab === x.id ? "bg-white/15 text-white" : "bg-white/8 text-slate-300")}>
                  {x.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex items-center gap-2 py-8 text-sm text-muted"><Spinner /> {t("common_loading")}</div>
        ) : (
          <>
            {/* ------------------------------- OVERVIEW ------------------------------ */}
            {tab === "overview" && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                  {[
                    { label: t("dash_total"), value: items.length, icon: FileText, tint: "text-cyan", go: "items" as Tab },
                    { label: t("dash_modules_used"), value: usedModules.length, icon: Sparkles, tint: "text-violet-300", go: "items" as Tab },
                    { label: t("dash_saved"), value: bookmarks.length, icon: Bookmark, tint: "text-emerald-300", go: "bookmarks" as Tab },
                    { label: t("dash_notes"), value: unread > 0 ? unread : notes.length, icon: Bell, tint: "text-amber-300", go: "notifications" as Tab },
                  ].map((s) => (
                    <button key={s.label} onClick={() => setTab(s.go)} className={cn(cardCls, "p-4 text-left transition hover:border-brand/40")}>
                      <s.icon className={cn("h-4 w-4", s.tint)} />
                      <p className="mt-2 text-2xl font-extrabold leading-none text-ink">{s.value}</p>
                      <p className="mt-1 text-[11px] text-muted">
                        {s.label}
                        {s.go === "notifications" && unread > 0 ? ` (${unread} ${p("unread", "অপঠিত", "अपठित")})` : ""}
                      </p>
                    </button>
                  ))}
                </div>

                <div className="grid gap-5 lg:grid-cols-2">
                  <section className={cn(cardCls, "p-5")}>
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-sm font-bold">{t("dash_myitems")}</h2>
                      <button onClick={() => setTab("items")} className="text-xs font-semibold text-cyan hover:underline">{t("common_view")}</button>
                    </div>
                    {items.length === 0 ? (
                      <div className="mt-3 rounded-xl border border-dashed border-white/12 p-4 text-xs leading-relaxed text-muted">
                        {t("dash_no_items")}
                        <div className="mt-3">
                          <Link href="/tools/" className={cn(btnGhost, "px-3 py-1.5 text-xs")}>{t("cta_explore")}</Link>
                        </div>
                      </div>
                    ) : (
                      <ul className="mt-3 space-y-2">
                        {items.slice(0, 5).map((it) => {
                          const mod = MODULE_BY_SLUG[it.module];
                          return (
                            <li key={it.id} className="flex items-center gap-2 rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2">
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm text-slate-200">{it.title}</p>
                                <p className="text-[11px] text-slate-500">{mod ? mod.name[L] : it.module} · {timeAgo(it.created_at)}</p>
                              </div>
                              {mod && (
                                <Link href={`/tools/${mod.slug}/`} className="text-slate-400 hover:text-cyan" aria-label={t("common_open")}>
                                  <ExternalLink className="h-3.5 w-3.5" />
                                </Link>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </section>

                  <section className={cn(cardCls, "p-5")}>
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="flex items-center gap-2 text-sm font-bold">
                        <Bell className="h-4 w-4 text-amber-300" /> {t("dash_notes")}
                      </h2>
                      {unread > 0 && (
                        <button onClick={markAllRead} className="text-xs font-semibold text-cyan hover:underline">{t("dash_mark_read")}</button>
                      )}
                    </div>
                    {notes.length === 0 ? (
                      <p className="mt-3 text-xs text-muted">{t("dash_no_notes")}</p>
                    ) : (
                      <ul className="mt-3 space-y-2">
                        {notes.slice(0, 4).map((n) => (
                          <li key={n.id} className={cn("rounded-xl border px-3 py-2", n.read ? "border-white/8 bg-white/[0.02]" : "border-amber-400/20 bg-amber-500/[0.06]")}>
                            <div className="flex items-center gap-2">
                              <p className="flex-1 text-xs font-semibold text-slate-100">{n.title}</p>
                              <span className="text-[10px] text-slate-500">{timeAgo(n.created_at)}</span>
                            </div>
                            <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{n.body}</p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>

                  <section className={cn(cardCls, "p-5")}>
                    <h2 className="flex items-center gap-2 text-sm font-bold"><Bookmark className="h-4 w-4 text-cyan" /> {t("dash_saved")}</h2>
                    {bookmarks.length === 0 ? (
                      <p className="mt-3 text-xs text-muted">{t("dash_no_saved")}</p>
                    ) : (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {bookmarks.slice(0, 8).map((b) => (
                          <Link key={b.path} href={b.path} className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[11px] text-slate-300 transition hover:border-brand/40 hover:text-white">
                            {b.label}
                          </Link>
                        ))}
                      </div>
                    )}
                  </section>

                  <section className={cn(cardCls, "p-5")}>
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="flex items-center gap-2 text-sm font-bold"><Clock3 className="h-4 w-4 text-violet-300" /> {t("dash_activity")}</h2>
                      <button onClick={() => setTab("activity")} className="text-xs font-semibold text-cyan hover:underline">{t("common_view")}</button>
                    </div>
                    {activity.length === 0 ? (
                      <p className="mt-3 text-xs text-muted">{t("dash_no_activity")}</p>
                    ) : (
                      <ul className="mt-3 space-y-1.5">
                        {activity.slice(0, 6).map((a, i) => (
                          <li key={i} className="flex items-start gap-2 text-xs">
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
                            <span className="flex-1 text-slate-300">{a.text}</span>
                            <span className="shrink-0 text-[10px] text-slate-500">{timeAgo(a.created_at)}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                </div>

                {user.role === "admin" && (
                  <Notice tone="info" className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4" /> {t("admin_sub")}</span>
                    <Link href="/admin/" className="font-semibold underline">{t("nav_admin")}</Link>
                  </Notice>
                )}
              </div>
            )}

            {/* ------------------------------ MY ITEMS ------------------------------ */}
            {tab === "items" && (
              <div className="space-y-4">
                {items.length === 0 ? (
                  <EmptyState
                    icon={FileText}
                    title={t("dash_no_items")}
                    sub={p("Open any module and create an entry — it will show up here.", "যেকোনো মডিউল খুলে একটি এন্ট্রি বানান — সেটি এখানে দেখা যাবে।", "कोई भी मॉड्यूल खोलकर एंट्री बनाएँ — वह यहाँ दिखेगी।")}
                  />
                ) : (
                  <div className="grid gap-4 md:grid-cols-2">
                    {items.map((it) => {
                      const mod = MODULE_BY_SLUG[it.module];
                      return (
                        <article key={it.id} className={cn(cardCls, "p-4")}>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {mod ? <Badge tone="cyan">{mod.name[L]}</Badge> : <Badge tone="slate">{it.module}</Badge>}
                            <Badge tone={statusTone(it.status)}>{it.status.replace(/_/g, " ")}</Badge>
                            <span className="ml-auto text-[11px] text-slate-500">{fmtDate(it.created_at, lang)}</span>
                          </div>
                          <h3 className="mt-2 text-sm font-semibold leading-snug">{it.title}</h3>
                          {it.description && <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-muted">{it.description}</p>}
                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            {mod && (
                              <Link href={`/tools/${mod.slug}/`} className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-xs text-slate-200 hover:bg-white/[0.07]">
                                <ExternalLink className="h-3 w-3" /> {p("Open module", "মডিউল খুলুন", "मॉड्यूल खोलें")}
                              </Link>
                            )}
                            <button
                              onClick={() => removeItem(it)}
                              disabled={busy === it.id}
                              className="ml-auto inline-flex items-center gap-1 rounded-lg border border-rose-500/25 bg-rose-500/10 px-2.5 py-1.5 text-xs text-rose-200 hover:bg-rose-500/20 disabled:opacity-50"
                            >
                              {busy === it.id ? <Spinner /> : <Trash2 className="h-3 w-3" />} {t("common_delete")}
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ------------------------------ BOOKMARKS ----------------------------- */}
            {tab === "bookmarks" && (
              <div className="space-y-3">
                {bookmarks.length === 0 ? (
                  <EmptyState icon={Bookmark} title={t("dash_no_saved")} />
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {bookmarks.map((b) => (
                      <div key={b.path} className={cn(cardCls, "flex items-center gap-3 p-4")}>
                        <Bookmark className="h-4 w-4 shrink-0 text-cyan" />
                        <div className="min-w-0 flex-1">
                          <Link href={b.path} className="block truncate text-sm font-semibold text-slate-100 hover:text-white hover:underline">
                            {b.label}
                          </Link>
                          <p className="text-[11px] text-slate-500">{b.path} · {fmtDate(b.created_at, lang)}</p>
                        </div>
                        <button onClick={() => removeBookmark(b)} className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-white/10 text-slate-400 hover:border-rose-400/30 hover:text-rose-300" aria-label={t("common_delete")}>
                          <BookmarkX className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ---------------------------- NOTIFICATIONS --------------------------- */}
            {tab === "notifications" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs text-muted">
                    {unread > 0 ? `${unread} ${p("unread", "অপঠিত", "अपठित")}` : p("All caught up.", "সব পড়া হয়েছে।", "सब पढ़ लिया।")}
                  </p>
                  {unread > 0 && (
                    <Button size="sm" variant="ghost" onClick={markAllRead}>{t("dash_mark_read")}</Button>
                  )}
                </div>
                {notes.length === 0 ? (
                  <EmptyState icon={Bell} title={t("dash_no_notes")} />
                ) : (
                  <ul className="space-y-2.5">
                    {notes.map((n) => (
                      <li key={n.id} className={cn(cardCls, "p-4", !n.read && "border-amber-400/25 bg-amber-500/[0.05]")}>
                        <div className="flex items-start gap-3">
                          <Bell className={cn("mt-0.5 h-4 w-4 shrink-0", n.read ? "text-slate-500" : "text-amber-300")} />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-slate-100">{n.title}</p>
                            <p className="mt-1 text-xs leading-relaxed text-muted">{n.body}</p>
                            <p className="mt-1.5 text-[11px] text-slate-500">{timeAgo(n.created_at)} · {fmtDate(n.created_at, lang)}</p>
                          </div>
                          {!n.read && <Badge tone="amber">{p("New", "নতুন", "नया")}</Badge>}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {/* ------------------------------ ACTIVITY ------------------------------ */}
            {tab === "activity" && (
              <div>
                {activity.length === 0 ? (
                  <EmptyState icon={Activity} title={t("dash_no_activity")} />
                ) : (
                  <ol className={cn(cardCls, "relative space-y-0 p-5")}>
                    {activity.map((a, i) => (
                      <li key={i} className="relative flex gap-3 pb-4 last:pb-0">
                        <span className="relative flex flex-col items-center">
                          <span className="mt-1.5 h-2 w-2 rounded-full bg-cyan" />
                          {i < activity.length - 1 && <span className="mt-1 w-px flex-1 bg-white/10" />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm text-slate-200">{a.text}</p>
                          <p className="mt-0.5 text-[11px] text-slate-500">{timeAgo(a.created_at)}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            )}

            {/* ------------------------------ PROFILE ------------------------------- */}
            {tab === "profile" && (
              <div className="grid gap-5 lg:grid-cols-[1fr_minmax(0,380px)]">
                <form onSubmit={saveProfile} className={cn(cardCls, "space-y-4 p-5")}>
                  <h2 className="flex items-center gap-2 text-sm font-bold"><UserRound className="h-4 w-4 text-cyan" /> {t("dash_profile")}</h2>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-muted" htmlFor="pname">{t("common_name")}</label>
                    <input id="pname" className={inputCls} value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-muted" htmlFor="pbio">
                      {p("Short bio (optional)", "ছোট পরিচয় (ঐচ্ছিক)", "छोटा परिचय (वैकल्पिक)")}
                    </label>
                    <textarea id="pbio" className={cn(inputCls, "min-h-[96px]")} value={bio} onChange={(e) => setBio(e.target.value)} maxLength={240} placeholder={p("Tell the community a little about you.", "কমিউনিটিকে নিজের সম্পর্কে একটু বলুন।", "समुदाय को अपने बारे में थोड़ा बताएँ।")} />
                    <p className="mt-1 text-right text-[10px] text-slate-500">{bio.length}/240</p>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-muted">{t("common_email")}</label>
                    <input className={cn(inputCls, "cursor-not-allowed opacity-60")} value={user.email} readOnly disabled />
                  </div>
                  {profileErr && <p className="rounded-xl border border-rose-400/25 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-100">{profileErr}</p>}
                  <Button type="submit" disabled={savingProfile}>
                    {savingProfile ? <Spinner /> : <Save className="h-4 w-4" />} {t("dash_save_profile")}
                  </Button>
                </form>

                <div className="space-y-4">
                  <div className={cn(cardCls, "p-5")}>
                    <div className="flex items-center gap-3">
                      <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-brand to-violet text-xl font-extrabold text-white">
                        {(user.name || "U").slice(0, 1).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 truncate text-base font-bold">
                          {user.name}
                          {user.verified && <BadgeCheck className="h-4 w-4 shrink-0 text-emerald-400" />}
                        </p>
                        <p className="truncate text-xs text-muted">{user.email}</p>
                      </div>
                    </div>
                    <dl className="mt-4 space-y-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <dt className="flex items-center gap-1.5 text-slate-400"><ShieldCheck className="h-3.5 w-3.5" /> {t("dash_role")}</dt>
                        <dd><Badge tone={user.role === "admin" ? "violet" : "slate"}>{user.role === "admin" ? p("Admin", "অ্যাডমিন", "एडमिन") : p("Member", "সদস্য", "सदस्य")}</Badge></dd>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <dt className="flex items-center gap-1.5 text-slate-400"><BadgeCheck className="h-3.5 w-3.5" /> {t("dash_verified")}</dt>
                        <dd>{user.verified ? <Badge tone="green">{p("Yes", "হ্যাঁ", "हाँ")}</Badge> : <Badge tone="slate">{p("No", "না", "नहीं")}</Badge>}</dd>
                      </div>
                      {user.created_at && (
                        <div className="flex items-center justify-between gap-2">
                          <dt className="flex items-center gap-1.5 text-slate-400"><CalendarDays className="h-3.5 w-3.5" /> {p("Joined", "যোগদান", "शामिल")}</dt>
                          <dd className="text-slate-300">{fmtDate(user.created_at, lang)}</dd>
                        </div>
                      )}
                      <div className="flex items-center justify-between gap-2">
                        <dt className="flex items-center gap-1.5 text-slate-400"><Mail className="h-3.5 w-3.5" /> {p("Storage", "স্টোরেজ", "स्टोरेज")}</dt>
                        <dd className="text-slate-300">{p("Browser (demo)", "ব্রাউজার (ডেমো)", "ब्राउज़र (डेमो)")}</dd>
                      </div>
                    </dl>
                  </div>
                  <Notice tone="info">
                    {p(
                      "Want a verification badge? Open Proofly and submit a request. Badges are platform checks only — never a government or legal certificate.",
                      "যাচাই ব্যাজ চান? প্রুফলি খুলে অনুরোধ জমা দিন। ব্যাজ শুধু প্ল্যাটফর্মের যাচাই — কখনো সরকারি বা আইনি সার্টিফিকেট নয়।",
                      "सत्यापन बैज चाहिए? प्रूफली खोलकर अनुरोध भेजें। बैज केवल प्लेटफ़ॉर्म जाँच है — कभी सरकारी या कानूनी प्रमाणपत्र नहीं।"
                    )}
                    <div className="mt-2">
                      <Link href="/tools/proofly/" className="font-semibold underline">{p("Go to Proofly", "প্রুফলিতে যান", "प्रूफली पर जाएँ")} →</Link>
                    </div>
                  </Notice>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
