"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  Check,
  Database,
  LayoutDashboard,
  LogIn,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import { deleteItem, listItems, listProfiles } from "@/lib/store";
import { moderateVerification } from "@/lib/moderation";
import { MODULES, MODULE_BY_SLUG, type Lang } from "@/lib/modules";
import type { Item, ProfileRow } from "@/lib/types";
import {
  Badge,
  Button,
  EmptyState,
  Notice,
  PageHero,
  Spinner,
  btnPrimary,
  cardCls,
  inputCls,
} from "@/components/ui";
import { cn, fmtDate, timeAgo } from "@/lib/utils";

type Tab = "overview" | "moderation" | "items" | "users";

export default function AdminPage() {
  const { t, p, lang } = useI18n();
  const { user, ready, refreshUser } = useAuth();
  const { toast } = useToast();

  const [tab, setTab] = useState<Tab>("overview");
  const [items, setItems] = useState<Item[]>([]);
  const [profiles, setProfiles] = useState<ProfileRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [acting, setActing] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  const isAdmin = user?.role === "admin";
  const L: Lang = lang;

  const load = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [all, profs] = await Promise.all([listItems(), listProfiles()]);
      setItems(all);
      setProfiles(profs);
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (ready) load();
    if (ready && !isAdmin) setLoading(false);
  }, [ready, isAdmin, load]);

  const pending = useMemo(
    () => items.filter((i) => i.module === "proofly" && i.status === "pending"),
    [items]
  );

  const filteredItems = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return items;
    return items.filter((it) =>
      `${it.title} ${it.description} ${it.owner_name} ${it.module} ${it.category} ${it.status}`
        .toLowerCase()
        .includes(needle)
    );
  }, [items, q]);

  const stats = useMemo(() => {
    const byModule: Record<string, number> = {};
    for (const it of items) byModule[it.module] = (byModule[it.module] || 0) + 1;
    const top = Object.entries(byModule).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const verified = profiles.filter((pr) => pr.verified).length;
    const admins = profiles.filter((pr) => pr.role === "admin").length;
    const last7 = items.filter((it) => Date.now() - new Date(it.created_at).getTime() <= 7 * 86400000).length;
    return { byModule, top, verified, admins, last7 };
  }, [items, profiles]);

  async function decide(it: Item, approve: boolean) {
    if (!isAdmin || acting) return;
    setActing(it.id);
    try {
      await moderateVerification(it, approve);
      await load();
      await refreshUser();
      toast(approve ? t("admin_approve") + " ✓" : t("admin_reject") + " ✓");
    } catch (e: any) {
      toast(e?.message || t("common_error"), "err");
    } finally {
      setActing(null);
    }
  }

  async function remove(it: Item) {
    if (!window.confirm(t("admin_delete_confirm"))) return;
    setDeleting(it.id);
    try {
      await deleteItem(it.id);
      setItems((prev) => prev.filter((x) => x.id !== it.id));
      toast(t("common_delete") + " ✓");
    } catch (e: any) {
      toast(e?.message || t("common_error"), "err");
    } finally {
      setDeleting(null);
    }
  }

  /* --------------------------------- gates -------------------------------- */
  if (!ready) {
    return (
      <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-20 text-sm text-muted sm:px-6">
        <Spinner /> {t("common_loading")}
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div>
        <PageHero eyebrow={t("nav_admin")} icon={ShieldCheck} title={t("admin_title")} sub={t("admin_sub")} />
        <div className="mx-auto max-w-xl px-4 py-10 sm:px-6">
          <div className={cn(cardCls, "p-6 text-center")}>
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-rose-500/10 text-rose-300">
              <ShieldCheck className="h-7 w-7" />
            </span>
            <p className="mt-4 text-sm font-semibold text-slate-100">{t("admin_access_denied")}</p>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              {p(
                "Admin access is given to the project owner's account and to emails listed in NEXT_PUBLIC_ADMIN_EMAILS. In demo mode, the first registered account (or the demo account) is admin.",
                "অ্যাডমিন অ্যাক্সেস প্রকল্পের মালিকের অ্যাকাউন্ট ও NEXT_PUBLIC_ADMIN_EMAILS-এ থাকা ইমেইল পায়। ডেমো মোডে প্রথম নিবন্ধিত অ্যাকাউন্ট (বা ডেমো অ্যাকাউন্ট) অ্যাডমিন।",
                "एडमिन एक्सेस प्रोजेक्ट मालिक के खाते और NEXT_PUBLIC_ADMIN_EMAILS में दिए ईमेल को मिलता है। डेमो मोड में पहला पंजीकृत खाता (या डेमो खाता) एडमिन होता है।"
              )}
            </p>
            <div className="mt-5">
              {user ? (
                <Link href="/dashboard/" className={btnPrimary}><LayoutDashboard className="h-4 w-4" /> {t("nav_dashboard")}</Link>
              ) : (
                <Link href="/login/?redirect=%2Fadmin%2F" className={btnPrimary}><LogIn className="h-4 w-4" /> {t("nav_login")}</Link>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const tabs: Array<{ id: Tab; label: string; icon: typeof LayoutDashboard; count?: number }> = [
    { id: "overview", label: p("Overview", "সারসংক্ষেপ", "अवलोकन"), icon: LayoutDashboard },
    { id: "moderation", label: t("admin_moderation"), icon: ShieldCheck, count: pending.length },
    { id: "items", label: t("admin_items"), icon: Database, count: items.length },
    { id: "users", label: t("admin_users"), icon: Users, count: profiles.length },
  ];

  return (
    <div>
      <PageHero eyebrow={t("nav_admin")} icon={ShieldCheck} title={t("admin_title")} sub={t("admin_sub")}>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Badge tone="violet"><ShieldCheck className="h-3 w-3" /> {user?.name}</Badge>
          <Badge tone={pending.length ? "amber" : "slate"}>{pending.length} {t("admin_pending")}</Badge>
          <Link href="/dashboard/" className="font-semibold text-cyan hover:underline">{t("nav_dashboard")} →</Link>
        </div>
      </PageHero>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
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
                    { label: t("admin_items"), value: items.length, icon: Database },
                    { label: t("admin_users"), value: profiles.length, icon: Users },
                    { label: t("admin_pending"), value: pending.length, icon: ShieldCheck },
                    { label: p("Last 7 days", "গত ৭ দিন", "पिछले 7 दिन"), value: stats.last7, icon: LayoutDashboard },
                  ].map((s) => (
                    <div key={s.label} className={cn(cardCls, "p-4")}>
                      <s.icon className="h-4 w-4 text-slate-400" />
                      <p className="mt-2 text-2xl font-extrabold leading-none text-ink">{s.value}</p>
                      <p className="mt-1 text-[11px] text-muted">{s.label}</p>
                    </div>
                  ))}
                </div>

                <div className="grid gap-5 lg:grid-cols-2">
                  <section className={cn(cardCls, "p-5")}>
                    <h2 className="text-sm font-bold">{p("Entries by module", "মডিউল অনুযায়ী এন্ট্রি", "मॉड्यूल के अनुसार एंट्री")}</h2>
                    {stats.top.length === 0 ? (
                      <p className="mt-3 text-xs text-muted">{t("dash_no_activity")}</p>
                    ) : (
                      <div className="mt-3 space-y-2.5">
                        {stats.top.map(([slug, count]) => {
                          const mod = MODULE_BY_SLUG[slug];
                          return (
                            <div key={slug}>
                              <div className="mb-1 flex justify-between text-xs">
                                <Link href={mod ? `/tools/${mod.slug}/` : "/tools/"} className="text-slate-200 hover:underline">
                                  {mod ? mod.name[L] : slug}
                                </Link>
                                <span className="text-muted">{count}</span>
                              </div>
                              <div className="h-2 overflow-hidden rounded-full bg-white/8">
                                <div
                                  className="h-full rounded-full bg-gradient-to-r from-brand to-cyan"
                                  style={{ width: `${Math.max(6, (count / (stats.top[0][1] || 1)) * 100)}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                    <p className="mt-3 text-[11px] text-slate-500">
                      {p("Modules with entries:", "যেসব মডিউলে এন্ট্রি আছে:", "जिन मॉड्यूल में एंट्री हैं:")} {Object.keys(stats.byModule).length} / {MODULES.length}
                    </p>
                  </section>

                  <section className={cn(cardCls, "p-5")}>
                    <h2 className="text-sm font-bold">{p("Community at a glance", "কমিউনিটি এক নজরে", "समुदाय एक नज़र में")}</h2>
                    <dl className="mt-3 space-y-2.5 text-xs">
                      <div className="flex justify-between gap-2"><dt className="text-slate-400">{p("Verified profiles", "যাচাইকৃত প্রোফাইল", "सत्यापित प्रोफ़ाइल")}</dt><dd className="font-semibold text-emerald-300">{stats.verified}</dd></div>
                      <div className="flex justify-between gap-2"><dt className="text-slate-400">{p("Admin accounts", "অ্যাডমিন অ্যাকাউন্ট", "एडमिन खाते")}</dt><dd className="font-semibold text-violet-300">{stats.admins}</dd></div>
                      <div className="flex justify-between gap-2"><dt className="text-slate-400">{p("Open verification requests", "খোলা যাচাই অনুরোধ", "खुले सत्यापन अनुरोध")}</dt><dd className="font-semibold text-amber-300">{pending.length}</dd></div>
                    </dl>
                    <div className="mt-4">
                      <Button size="sm" variant="ghost" onClick={() => setTab("moderation")}>
                        <ShieldCheck className="h-3.5 w-3.5" /> {t("admin_moderation")}
                      </Button>
                    </div>
                    <Notice tone="info" className="mt-4">
                      {p(
                        "Moderation rules: verify only that the request is complete and any public link matches the name. Never approve based on ID numbers, and delete anything that leaks personal or financial data.",
                        "পর্যালোচনার নিয়ম: শুধু দেখুন অনুরোধ সম্পূর্ণ কি না ও প্রকাশ্য লিংক নামের সঙ্গে মেলে কি না। আইডি নম্বরের ভিত্তিতে অনুমোদন করবেন না, এবং ব্যক্তিগত বা আর্থিক তথ্য ফাঁস করা কিছু থাকলে মুছে দিন।",
                        "समीक्षा नियम: केवल देखें कि अनुरोध पूरा है और सार्वजनिक लिंक नाम से मेल खाता है। आईडी नंबर के आधार पर स्वीकृति न दें, और निजी या वित्तीय डेटा उजागर करने वाली चीज़ें हटा दें।"
                      )}
                    </Notice>
                  </section>
                </div>
              </div>
            )}

            {/* ------------------------------ MODERATION ----------------------------- */}
            {tab === "moderation" && (
              <div className="space-y-4">
                {pending.length === 0 ? (
                  <EmptyState icon={ShieldCheck} title={t("admin_no_pending")} />
                ) : (
                  <div className="grid gap-4 md:grid-cols-2">
                    {pending.map((it) => (
                      <article key={it.id} className={cn(cardCls, "p-4")}>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge tone="amber">{p("Verification", "যাচাই", "सत्यापन")}</Badge>
                          <Badge tone="slate">{String(it.data?.kind || "profile")}</Badge>
                          <span className="text-[11px] text-slate-400">{it.owner_name} · {timeAgo(it.created_at)}</span>
                        </div>
                        <h3 className="mt-2 text-sm font-semibold">{it.title}</h3>
                        <p className="mt-1 text-xs leading-relaxed text-muted">{it.description}</p>
                        {it.data?.link && (
                          <p className="mt-1 break-all text-[11px] text-cyan-300/80">{String(it.data.link)}</p>
                        )}
                        <div className="mt-3 flex flex-wrap gap-2">
                          <Button size="sm" onClick={() => decide(it, true)} disabled={acting === it.id}>
                            {acting === it.id ? <Spinner /> : <Check className="h-3.5 w-3.5" />} {t("admin_approve")}
                          </Button>
                          <Button size="sm" variant="danger" onClick={() => decide(it, false)} disabled={acting === it.id}>
                            <X className="h-3.5 w-3.5" /> {t("admin_reject")}
                          </Button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* -------------------------------- ITEMS ------------------------------- */}
            {tab === "items" && (
              <div className="space-y-4">
                <div className="relative max-w-md">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <input
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    className={cn(inputCls, "pl-9")}
                    placeholder={t("admin_search")}
                    aria-label={t("admin_search")}
                  />
                </div>
                {filteredItems.length === 0 ? (
                  <EmptyState icon={Database} title={t("admin_items")} sub={t("tools_empty")} />
                ) : (
                  <div className="overflow-x-auto rounded-2xl border border-white/10 bg-card/70">
                    <table className="w-full min-w-[720px] text-left text-xs">
                      <thead className="border-b border-white/8 text-[11px] uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="px-4 py-3 font-semibold">{t("common_title")}</th>
                          <th className="px-4 py-3 font-semibold">{p("Module", "মডিউল", "मॉड्यूल")}</th>
                          <th className="px-4 py-3 font-semibold">{t("module_owner")}</th>
                          <th className="px-4 py-3 font-semibold">{t("common_status")}</th>
                          <th className="px-4 py-3 font-semibold">{t("common_date")}</th>
                          <th className="px-4 py-3 text-right font-semibold">{t("admin_items")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredItems.map((it) => {
                          const mod = MODULE_BY_SLUG[it.module];
                          return (
                            <tr key={it.id} className="border-b border-white/5 last:border-0 hover:bg-white/[0.02]">
                              <td className="max-w-[260px] px-4 py-3">
                                <p className="truncate font-medium text-slate-100">{it.title}</p>
                                {it.description && <p className="mt-0.5 truncate text-[11px] text-slate-500">{it.description}</p>}
                              </td>
                              <td className="px-4 py-3 text-slate-300">{mod ? mod.name[L] : it.module}</td>
                              <td className="px-4 py-3 text-slate-300">{it.owner_name}</td>
                              <td className="px-4 py-3"><Badge tone="slate">{it.status.replace(/_/g, " ")}</Badge></td>
                              <td className="whitespace-nowrap px-4 py-3 text-slate-400">{fmtDate(it.created_at, lang)}</td>
                              <td className="px-4 py-3 text-right">
                                <button
                                  onClick={() => remove(it)}
                                  disabled={deleting === it.id}
                                  className="inline-flex items-center gap-1 rounded-lg border border-rose-500/25 bg-rose-500/10 px-2.5 py-1.5 text-[11px] text-rose-200 hover:bg-rose-500/20 disabled:opacity-50"
                                >
                                  {deleting === it.id ? <Spinner /> : <Trash2 className="h-3 w-3" />} {t("common_delete")}
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* -------------------------------- USERS ------------------------------- */}
            {tab === "users" && (
              <div className="space-y-3">
                <p className="text-xs text-muted">{t("admin_users_note")}</p>
                {profiles.length === 0 ? (
                  <EmptyState icon={Users} title={t("admin_users")} sub={t("admin_users_note")} />
                ) : (
                  <div className="overflow-x-auto rounded-2xl border border-white/10 bg-card/70">
                    <table className="w-full min-w-[620px] text-left text-xs">
                      <thead className="border-b border-white/8 text-[11px] uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="px-4 py-3 font-semibold">{t("common_name")}</th>
                          <th className="px-4 py-3 font-semibold">{t("dash_role")}</th>
                          <th className="px-4 py-3 font-semibold">{t("dash_verified")}</th>
                          <th className="px-4 py-3 font-semibold">{p("Bio", "পরিচয়", "परिचय")}</th>
                          <th className="px-4 py-3 font-semibold">{p("Joined", "যোগদান", "शामिल")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {profiles.map((pr) => (
                          <tr key={pr.id} className="border-b border-white/5 last:border-0 hover:bg-white/[0.02]">
                            <td className="px-4 py-3">
                              <p className="flex items-center gap-1.5 font-medium text-slate-100">
                                {pr.display_name || "—"}
                                {pr.id === user?.id && <Badge tone="violet">{t("module_you")}</Badge>}
                              </p>
                              <p className="mt-0.5 font-mono text-[10px] text-slate-500">{pr.id}</p>
                            </td>
                            <td className="px-4 py-3">
                              <Badge tone={pr.role === "admin" ? "violet" : "slate"}>
                                {pr.role === "admin" ? p("Admin", "অ্যাডমিন", "एडमिन") : p("Member", "সদস্য", "सदस्य")}
                              </Badge>
                            </td>
                            <td className="px-4 py-3">
                              {pr.verified ? (
                                <Badge tone="green"><BadgeCheck className="h-3 w-3" /> {p("Verified", "যাচাইকৃত", "सत्यापित")}</Badge>
                              ) : (
                                <span className="text-slate-500">—</span>
                              )}
                            </td>
                            <td className="max-w-[240px] px-4 py-3 text-slate-400">
                              <p className="truncate">{pr.bio || "—"}</p>
                            </td>
                            <td className="whitespace-nowrap px-4 py-3 text-slate-400">
                              {pr.created_at ? fmtDate(pr.created_at, lang) : "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
