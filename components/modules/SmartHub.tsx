"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  Bookmark,
  BookmarkX,
  Bot,
  Clock3,
  Compass,
  HelpCircle,
  LayoutDashboard,
  Search,
  Sparkles,
  UserRound,
} from "lucide-react";
import { MODULES, type Lang } from "@/lib/modules";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import {
  listActivity,
  listBookmarks,
  listItems,
  listNotifications,
  markNotificationsRead,
  toggleBookmark,
} from "@/lib/store";
import type { ActivityEntry, Bookmark as BookmarkT, Item, Notification } from "@/lib/types";
import { Badge, Button, EmptyState, Notice, Spinner, cardCls, inputCls } from "@/components/ui";
import { cn, timeAgo } from "@/lib/utils";

export function SmartHubModule() {
  const { t, p, lang } = useI18n();
  const { user, ready } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [bookmarks, setBookmarks] = useState<BookmarkT[]>([]);
  const [notes, setNotes] = useState<Notification[]>([]);
  const [activity, setActivity] = useState<ActivityEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    const [all, marks, ns] = await Promise.all([listItems(), listBookmarks(user.id), listNotifications(user.id)]);
    setItems(all);
    setBookmarks(marks);
    setNotes(ns);
    setActivity(listActivity(user.id));
    setLoading(false);
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const myItems = useMemo(() => (user ? items.filter((i) => i.owner_id === user.id) : []), [items, user]);
  const usedModules = useMemo(() => Array.from(new Set(myItems.map((i) => i.module))), [myItems]);
  const bookmarkedSlugs = useMemo(
    () => bookmarks.map((b) => b.path.split("/").filter(Boolean).pop() || ""),
    [bookmarks]
  );
  const recommended = useMemo(() => {
    const rank = new Map<string, number>();
    for (const m of MODULES) rank.set(m.slug, 0);
    for (const slug of usedModules) rank.set(slug, (rank.get(slug) || 0) + 2);
    for (const slug of bookmarkedSlugs) rank.set(slug, (rank.get(slug) || 0) + 1);
    // Prefer modules the user has not used yet, AI + finance + utility first for new users
    const order = ["scamlens", "billbachao", "formrakshak", "dreammap", "clonecraft", "timecapsule", "linefree", "proofly", "refundradar", "parallelme", "needradar"];
    return [...MODULES]
      .sort((a, b) => {
        const ua = usedModules.includes(a.slug) ? 1 : 0;
        const ub = usedModules.includes(b.slug) ? 1 : 0;
        if (ua !== ub) return ua - ub;
        return order.indexOf(a.slug) - order.indexOf(b.slug);
      })
      .slice(0, 4);
  }, [usedModules, bookmarkedSlugs]);
  const unread = notes.filter((n) => !n.read).length;

  function search(e: React.FormEvent) {
    e.preventDefault();
    const query = q.trim();
    router.push(query ? `/search/?q=${encodeURIComponent(query)}` : "/search/");
  }

  async function openBookmark(b: BookmarkT) {
    router.push(b.path);
  }

  async function removeBookmark(b: BookmarkT) {
    if (!user) return;
    await toggleBookmark(user.id, b.path, b.label);
    setBookmarks((prev) => prev.filter((x) => x.path !== b.path));
  }

  async function markRead() {
    if (!user) return;
    await markNotificationsRead(user.id);
    setNotes((prev) => prev.map((n) => ({ ...n, read: true })));
    toast(t("dash_mark_read"));
  }

  return (
    <div className="space-y-6">
      {/* global search */}
      <form onSubmit={search} className={cn(cardCls, "flex flex-col gap-3 p-5 sm:flex-row sm:items-center")}>
        <div className="flex items-center gap-2 text-sm font-semibold sm:w-52">
          <Search className="h-4 w-4 text-cyan" /> {p("Global search", "গ্লোবাল সার্চ", "ग्लोबल खोज")}
        </div>
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} className={cn(inputCls, "pl-9")} placeholder={t("search_placeholder")} />
        </div>
        <Button type="submit" className="shrink-0">{t("search_btn")}</Button>
      </form>

      {!user ? (
        <>
          <Notice tone="info">{t("dash_no_items")}</Notice>
          <div className="grid gap-4 md:grid-cols-3">
            <Link href="/login/" className={cn(cardCls, "p-5 transition hover:border-brand/40")}>
              <UserRound className="h-5 w-5 text-cyan" />
              <h3 className="mt-2 text-sm font-semibold">{t("nav_login")} / {t("nav_register")}</h3>
              <p className="mt-1 text-xs leading-relaxed text-muted">{t("auth_signup_sub")}</p>
            </Link>
            <Link href="/assistant/" className={cn(cardCls, "p-5 transition hover:border-brand/40")}>
              <Bot className="h-5 w-5 text-violet-300" />
              <h3 className="mt-2 text-sm font-semibold">{t("nav_assistant")}</h3>
              <p className="mt-1 text-xs leading-relaxed text-muted">{t("assistant_sub")}</p>
            </Link>
            <Link href="/tools/" className={cn(cardCls, "p-5 transition hover:border-brand/40")}>
              <Compass className="h-5 w-5 text-emerald-300" />
              <h3 className="mt-2 text-sm font-semibold">{t("nav_tools")}</h3>
              <p className="mt-1 text-xs leading-relaxed text-muted">{t("tools_sub")}</p>
            </Link>
          </div>
        </>
      ) : loading || !ready ? (
        <div className="flex items-center gap-2 py-6 text-sm text-muted"><Spinner /> {t("common_loading")}</div>
      ) : (
        <>
          {/* stats */}
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              { label: t("dash_total"), value: myItems.length, icon: LayoutDashboard, href: "/dashboard/" },
              { label: t("dash_modules_used"), value: usedModules.length, icon: Sparkles, href: "/dashboard/" },
              { label: t("dash_saved"), value: bookmarks.length, icon: Bookmark, href: "/dashboard/" },
              { label: t("dash_notes"), value: unread > 0 ? `${unread} ${p("new", "নতুন", "नए")}` : notes.length, icon: Bell, href: "/dashboard/" },
            ].map((s) => (
              <Link key={s.label} href={s.href} className={cn(cardCls, "p-4 transition hover:border-brand/40")}>
                <s.icon className="h-4 w-4 text-slate-400" />
                <p className="mt-2 text-2xl font-extrabold leading-none text-ink">{s.value}</p>
                <p className="mt-1 text-[11px] text-muted">{s.label}</p>
              </Link>
            ))}
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            {/* bookmarks */}
            <section className={cn(cardCls, "p-5")}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-sm font-semibold"><Bookmark className="h-4 w-4 text-cyan" /> {t("dash_saved")}</h2>
                <span className="text-xs text-muted">{bookmarks.length}</span>
              </div>
              {bookmarks.length === 0 ? (
                <p className="mt-3 text-xs text-muted">{t("dash_no_saved")}</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {bookmarks.slice(0, 6).map((b) => (
                    <li key={b.path} className="flex items-center gap-2 rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2">
                      <button onClick={() => openBookmark(b)} className="flex-1 truncate text-left text-sm text-slate-200 hover:text-white">
                        {b.label}
                      </button>
                      <span className="hidden text-[10px] text-slate-500 sm:inline">{timeAgo(b.created_at)}</span>
                      <button onClick={() => removeBookmark(b)} className="text-slate-500 hover:text-rose-300" aria-label="Remove bookmark">
                        <BookmarkX className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* notifications */}
            <section className={cn(cardCls, "p-5")}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-sm font-semibold">
                  <Bell className="h-4 w-4 text-amber-300" /> {t("dash_notes")}
                  {unread > 0 && <Badge tone="amber">{unread} {p("unread", "অপঠিত", "अपठित")}</Badge>}
                </h2>
                {notes.some((n) => !n.read) && (
                  <button onClick={markRead} className="text-xs font-medium text-cyan hover:underline">{t("dash_mark_read")}</button>
                )}
              </div>
              {notes.length === 0 ? (
                <p className="mt-3 text-xs text-muted">{t("dash_no_notes")}</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {notes.slice(0, 5).map((n) => (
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

            {/* activity */}
            <section className={cn(cardCls, "p-5")}>
              <h2 className="flex items-center gap-2 text-sm font-semibold"><Clock3 className="h-4 w-4 text-violet-300" /> {t("dash_activity")}</h2>
              {activity.length === 0 ? (
                <p className="mt-3 text-xs text-muted">{t("dash_no_activity")}</p>
              ) : (
                <ul className="mt-3 space-y-1.5">
                  {activity.slice(0, 8).map((a, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
                      <span className="flex-1 text-slate-300">{a.text}</span>
                      <span className="shrink-0 text-[10px] text-slate-500">{timeAgo(a.created_at)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* recommendations */}
            <section className={cn(cardCls, "p-5")}>
              <h2 className="flex items-center gap-2 text-sm font-semibold"><Sparkles className="h-4 w-4 text-cyan" /> {p("Try next", "পরের ধাপে দেখুন", "आगे आज़माएँ")}</h2>
              <p className="mt-1 text-[11px] text-muted">{p("Based on the modules you have used and bookmarked.", "আপনি যে মডিউল ব্যবহার ও বুকমার্ক করেছেন তার ভিত্তিতে।", "आपके इस्तेमाल और बुकमार्क किए मॉड्यूल के आधार पर।")}</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {recommended.map((m) => {
                  const Icon = m.icon;
                  return (
                    <Link key={m.slug} href={`/tools/${m.slug}/`} className="flex items-center gap-2 rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2 text-xs text-slate-200 transition hover:border-brand/40 hover:bg-white/[0.05]">
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg" style={{ backgroundColor: `${m.accent}1f` }}>
                        <Icon className="h-3.5 w-3.5" style={{ color: m.accent }} />
                      </span>
                      <span className="truncate">{m.name[lang as Lang]}</span>
                    </Link>
                  );
                })}
              </div>
            </section>
          </div>

          {/* quick links */}
          <section>
            <h2 className="mb-3 text-sm font-semibold">{p("Quick open", "তাড়াতাড়ি খুলুন", "जल्दी खोलें")}</h2>
            <div className="flex flex-wrap gap-2">
              {MODULES.filter((m) => m.slug !== "smartservices").map((m) => (
                <Link key={m.slug} href={`/tools/${m.slug}/`} className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[11px] text-slate-300 transition hover:border-brand/40 hover:text-white">
                  {m.name[lang as Lang]}
                </Link>
              ))}
            </div>
          </section>
        </>
      )}

      {/* help centre */}
      <section className={cn(cardCls, "p-5")}>
        <h2 className="flex items-center gap-2 text-sm font-semibold"><HelpCircle className="h-4 w-4 text-emerald-300" /> {t("footer_help")}</h2>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {[
            { href: "/about/", label: p("About BengalAssist & FAQ", "বেঙ্গলঅ্যাসিস্ট ও সাধারণ প্রশ্ন", "बेंगलअसिस्ट और सामान्य सवाल") },
            { href: "/assistant/", label: p("Ask the AI assistant", "এআই সহায়ককে জিজ্ঞাসা করুন", "एआई सहायक से पूछें") },
            { href: "/privacy/", label: t("footer_privacy") },
            { href: "/terms/", label: t("footer_terms") },
            { href: "/contact/", label: t("footer_contact") },
            { href: "/dashboard/", label: t("dash_title") },
          ].map((l) => (
            <Link key={l.href} href={l.href} className="rounded-xl border border-white/8 bg-white/[0.02] px-3.5 py-2.5 text-xs text-slate-200 transition hover:border-brand/40 hover:text-white">
              {l.label}
            </Link>
          ))}
        </div>
      </section>

      <Notice tone="info">{t("ai_disclaimer")}</Notice>
    </div>
  );
}
