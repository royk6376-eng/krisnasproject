"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { MapPin, Plus, Radar, Search, Send, ThumbsUp, Trash2, TrendingUp, X } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import { addItem, deleteItem, fetchVoteMap, listItems, logActivity, toggleVote, type VoteInfo } from "@/lib/store";
import type { Item } from "@/lib/types";
import { Badge, Button, EmptyState, Notice, Spinner, cardCls, inputCls } from "@/components/ui";
import { cn, fmtDate } from "@/lib/utils";

const CATS = ["Service", "Food", "Product", "Education", "Health", "Transport", "Repair", "Other"];

export function NeedRadarModule() {
  const { t, p } = useI18n();
  const { user } = useAuth();
  const { toast } = useToast();
  const [items, setItems] = useState<Item[]>([]);
  const [votes, setVotes] = useState<Record<string, VoteInfo>>({});
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [loc, setLoc] = useState("");
  const [sort, setSort] = useState<"top" | "new">("top");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const data = await listItems("needradar");
    setItems(data);
    setVotes(await fetchVoteMap("needradar", user?.id));
    setLoading(false);
  }, [user?.id]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const voteCount = useCallback(
    (it: Item) => votes[it.id]?.count ?? Number(it.data?.votes || 0),
    [votes]
  );

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const place = loc.trim().toLowerCase();
    const list = items.filter((it) => {
      if (cat !== "all" && it.category !== cat) return false;
      if (place && !(it.location || "").toLowerCase().includes(place)) return false;
      if (needle) {
        const hay = `${it.title} ${it.description} ${it.category} ${it.location} ${it.owner_name}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
    return [...list].sort((a, b) => {
      if (sort === "top") return voteCount(b) - voteCount(a);
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }, [items, q, cat, loc, sort, voteCount]);

  const topCats = useMemo(() => {
    const map: Record<string, number> = {};
    for (const it of items) {
      const key = it.category || "Other";
      map[key] = (map[key] || 0) + 1 + voteCount(it);
    }
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
  }, [items, voteCount]);

  async function vote(it: Item) {
    if (!user) {
      toast(t("common_login_required"), "err");
      return;
    }
    try {
      await toggleVote(it, user.id);
      await refresh();
    } catch (e: any) {
      toast(e?.message || t("common_error"), "err");
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      toast(t("common_login_required"), "err");
      return;
    }
    if (!(form.title || "").trim()) {
      toast(p("Write what people need.", "মানুষের কী দরকার লিখুন।", "लोगों को क्या चाहिए लिखें।"), "err");
      return;
    }
    setBusy(true);
    try {
      await addItem(
        {
          module: "needradar",
          title: form.title.trim(),
          description: (form.description || "").trim(),
          category: form.category || "Other",
          location: (form.location || "").trim(),
          status: "open",
          data: { votes: 0, voters: [] },
        },
        { id: user.id, name: user.name }
      );
      logActivity(user.id, `NeedRadar need posted: ${form.title.trim()}`);
      setForm({});
      setShowForm(false);
      toast(p("Need posted!", "প্রয়োজন পোস্ট হয়েছে!", "ज़रूरत पोस्ट हो गई!"));
      await refresh();
    } catch (e: any) {
      toast(e?.message || t("common_error"), "err");
    } finally {
      setBusy(false);
    }
  }

  async function remove(it: Item) {
    if (!window.confirm(t("common_confirm_delete"))) return;
    if (user) logActivity(user.id, `NeedRadar need deleted: ${it.title}`);
    await deleteItem(it.id);
    await refresh();
  }

  return (
    <div className="space-y-5">
      <div className={cn(cardCls, "p-5")}>
        <div className="flex flex-wrap items-center gap-2 text-sm font-semibold">
          <TrendingUp className="h-4 w-4 text-cyan" />
          {p("What people nearby are asking for", "আশপাশের মানুষ কী চাইছে", "आस-पास के लोग क्या माँग रहे हैं")}
        </div>
        {loading ? (
          <div className="mt-3 flex items-center gap-2 text-xs text-muted"><Spinner /> {t("common_loading")}</div>
        ) : topCats.length === 0 ? (
          <p className="mt-2 text-xs text-muted">{p("No needs yet — post the first one.", "এখনো কোনো চাহিদা নেই — প্রথমটি পোস্ট করুন।", "अभी कोई ज़रूरत नहीं — पहली पोस्ट करें।")}</p>
        ) : (
          <div className="mt-3 space-y-2.5">
            {topCats.map(([name, score]) => (
              <div key={name}>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-slate-200">{name}</span>
                  <span className="text-muted">{score} {p("signals", "সংকেত", "संकेत")}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white/8">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cyan to-brand"
                    style={{ width: `${Math.min(100, Math.max(6, (score / (topCats[0][1] || 1)) * 100))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
        <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
          {p(
            "Signal = needs posted + votes in that category. It is a community demand signal, not market research.",
            "সংকেত = ওই ক্যাটাগরিতে পোস্ট ও ভোটের যোগফল। এটি কমিউনিটির চাহিদার সংকেত, বাজার গবেষণা নয়।",
            "संकेत = उस श्रेणी की पोस्ट और वोट का जोड़। यह समुदाय की माँग का संकेत है, बाज़ार शोध नहीं।"
          )}
        </p>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative min-w-[170px] flex-1 sm:max-w-[220px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} className={cn(inputCls, "pl-9")} placeholder={p("Search needs…", "চাহিদা খুঁজুন…", "ज़रूरतें खोजें…")} />
          </div>
          <select value={cat} onChange={(e) => setCat(e.target.value)} className={cn(inputCls, "w-auto max-w-[150px]")} aria-label={t("common_category")}>
            <option value="all">{t("common_all")}</option>
            {CATS.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <input value={loc} onChange={(e) => setLoc(e.target.value)} className={cn(inputCls, "w-auto max-w-[160px]")} placeholder={p("Location", "জায়গা", "स्थान")} />
          <select value={sort} onChange={(e) => setSort(e.target.value as "top" | "new")} className={cn(inputCls, "w-auto max-w-[150px]")} aria-label={p("Sort", "সাজান", "क्रम")}>
            <option value="top">{p("Most voted", "সবচেয়ে বেশি ভোট", "सर्वाधिक वोट")}</option>
            <option value="new">{p("Newest", "নতুন", "नए")}</option>
          </select>
        </div>
        {user ? (
          <Button onClick={() => setShowForm((v) => !v)} variant={showForm ? "ghost" : "primary"} className="shrink-0">
            {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {showForm ? t("common_cancel") : p("Post a need", "প্রয়োজন পোস্ট করুন", "ज़रूरत पोस्ट करें")}
          </Button>
        ) : (
          <Link href="/login/" className="text-xs font-semibold text-cyan hover:underline">
            {t("module_login_to_post")}
          </Link>
        )}
      </div>

      {showForm && user && (
        <form onSubmit={submit} className={cn(cardCls, "anim-fade-up grid gap-3 p-5 sm:grid-cols-2")}>
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-medium text-muted">{p("What is needed?", "কী দরকার?", "क्या चाहिए?")} *</label>
            <input className={inputCls} value={form.title || ""} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder={p("e.g. Affordable AC repair in Dum Dum", "যেমন: ডামডামে সাশ্রয়ী এসি মেরামত", "जैसे: दमदम में सस्ती AC मरम्मत")} required />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted">{t("common_category")}</label>
            <select className={inputCls} value={form.category || ""} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}>
              <option value="">{p("Select…", "বাছুন…", "चुनें…")}</option>
              {CATS.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted">{t("common_location")}</label>
            <input className={inputCls} value={form.location || ""} onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))} placeholder={p("Area, city", "এলাকা, শহর", "इलाक़ा, शहर")} />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-medium text-muted">{t("common_desc")}</label>
            <textarea className={cn(inputCls, "min-h-[76px]")} value={form.description || ""} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} placeholder={p("Explain the problem and what a good solution would look like.", "সমস্যাটি ও কেমন সমাধান চান তা লিখুন।", "समस्या और अच्छे समाधान का विवरण लिखें।")} />
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" disabled={busy}>{busy ? <Spinner /> : <Send className="h-4 w-4" />} {t("common_post")}</Button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="flex items-center gap-2 py-6 text-sm text-muted"><Spinner /> {t("common_loading")}</div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={Radar} title={t("module_no_items")} sub={items.length > 0 ? t("tools_empty") : undefined} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((it) => {
            const mine = Boolean(user && it.owner_id === user.id);
            const v = votes[it.id] || { count: Number(it.data?.votes || 0), mine: false };
            return (
              <article key={it.id} className={cn(cardCls, "anim-fade-up flex flex-col gap-3 p-5")}>
                <div className="flex flex-wrap items-center gap-1.5">
                  {it.category && <Badge tone="cyan">{it.category}</Badge>}
                  {v.count >= 10 && <Badge tone="amber"><TrendingUp className="h-3 w-3" /> {p("High demand", "বেশি চাহিদা", "ज़्यादा माँग")}</Badge>}
                  {mine && <Badge tone="slate">{t("module_you")}</Badge>}
                </div>
                <div>
                  <h3 className="text-base font-semibold leading-snug">{it.title}</h3>
                  {it.description && <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-muted">{it.description}</p>}
                </div>
                <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-400">
                  {it.location && <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" /> {it.location}</span>}
                  <span>{t("module_owner")}: {mine ? t("module_you") : it.owner_name}</span>
                  <span>{fmtDate(it.created_at)}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => vote(it)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition",
                      v.mine
                        ? "border-cyan-400/40 bg-cyan-400/10 text-cyan-200"
                        : "border-white/12 bg-white/[0.03] text-slate-200 hover:bg-white/[0.07]"
                    )}
                    title={!user ? t("common_login_required") : undefined}
                  >
                    <ThumbsUp className="h-3.5 w-3.5" /> {v.count} · {v.mine ? t("module_voted") : t("module_vote")}
                  </button>
                  {mine && (
                    <button onClick={() => remove(it)} className="ml-auto inline-flex items-center gap-1 rounded-lg border border-rose-500/25 bg-rose-500/10 px-2.5 py-1.5 text-xs text-rose-200 hover:bg-rose-500/20">
                      <Trash2 className="h-3.5 w-3.5" /> {t("common_delete")}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
      <Notice tone="info">
        {p(
          "NeedRadar shows community demand signals only. Before starting a business, talk to real customers and check local rules.",
          "নিডরাডার শুধু কমিউনিটির চাহিদার সংকেত দেখায়। ব্যবসা শুরুর আগে আসল গ্রাহকদের সঙ্গে কথা বলুন ও স্থানীয় নিয়ম জেনে নিন।",
          "नीडरडार केवल समुदाय की माँग का संकेत दिखाता है। व्यवसाय शुरू करने से पहले असली ग्राहकों से बात करें और स्थानीय नियम जानें।"
        )}
      </Notice>
    </div>
  );
}
