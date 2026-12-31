"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Bot, FileText, Layers, MapPin, Search, X } from "lucide-react";
import { CATEGORIES, MODULES, MODULE_BY_SLUG, type Lang } from "@/lib/modules";
import { listItems } from "@/lib/store";
import { useI18n } from "@/lib/i18n";
import type { Item } from "@/lib/types";
import { Badge, EmptyState, PageHero, Spinner, cardCls, inputCls } from "@/components/ui";
import { cn, fmtDate } from "@/lib/utils";

type Scope = "all" | "modules" | "posts";

function matches(hay: string, needle: string): boolean {
  return hay.toLowerCase().includes(needle);
}

export default function SearchPage() {
  const { t, p, lang } = useI18n();
  const router = useRouter();
  const L: Lang = lang;

  const [q, setQ] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [scope, setScope] = useState<Scope>("all");
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await listItems());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      const initial = sp.get("q") || "";
      setQ(initial);
      setSubmitted(initial.trim());
    } catch {
      /* ignore */
    }
    loadItems();
  }, [loadItems]);

  const needle = useMemo(() => submitted.toLowerCase(), [submitted]);

  const moduleResults = useMemo(() => {
    if (!needle) return [];
    return MODULES.filter((m) =>
      matches(
        [
          m.slug,
          m.num,
          m.name.en,
          m.name.bn,
          m.name.hi,
          m.tagline.en,
          m.tagline.bn,
          m.tagline.hi,
          m.desc.en,
          m.desc.bn,
          m.desc.hi,
          CATEGORIES[m.category].en,
          CATEGORIES[m.category].bn,
          CATEGORIES[m.category].hi,
        ].join(" "),
        needle
      )
    );
  }, [needle]);

  const itemResults = useMemo(() => {
    if (!needle) return [];
    return items.filter((it) => {
      const mod = MODULE_BY_SLUG[it.module];
      const hay = [
        it.title,
        it.description,
        it.category,
        it.location,
        it.owner_name,
        it.status,
        it.module,
        mod ? `${mod.name.en} ${mod.name.bn} ${mod.name.hi}` : "",
      ].join(" ");
      return matches(hay, needle);
    });
  }, [items, needle]);

  const total = moduleResults.length + itemResults.length;
  const showModules = scope !== "posts";
  const showPosts = scope !== "modules";

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const query = q.trim();
    setSubmitted(query);
    router.replace(query ? `/search/?q=${encodeURIComponent(query)}` : "/search/");
  }

  function clear() {
    setQ("");
    setSubmitted("");
    router.replace("/search/");
  }

  return (
    <div>
      <PageHero
        eyebrow={t("search_title")}
        icon={Search}
        title={t("search_title")}
        sub={t("search_sub")}
      >
        <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t("search_placeholder")}
              className={cn(inputCls, "pl-9 pr-9")}
              aria-label={t("search_placeholder")}
            />
            {q && (
              <button
                type="button"
                onClick={clear}
                className="absolute right-2.5 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-full text-slate-400 hover:bg-white/10 hover:text-white"
                aria-label={t("common_clear")}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <button
            type="submit"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand to-violet px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-brand/20 transition hover:brightness-110"
          >
            <Search className="h-4 w-4" /> {t("search_btn")}
          </button>
        </form>
      </PageHero>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {!submitted ? (
          <div className="space-y-5">
            <div className={cn(cardCls, "p-5")}>
              <p className="text-sm font-semibold text-slate-100">
                {p("What you can search", "কী কী খুঁজতে পারেন", "आप क्या खोज सकते हैं")}
              </p>
              <div className="mt-3 grid gap-2 text-xs text-muted sm:grid-cols-3">
                <span className="rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2.5">
                  {p("All 21 modules by name, category or what they do", "নাম, ক্যাটাগরি বা কাজ অনুযায়ী ২১টি মডিউল", "नाम, श्रेणी या काम के अनुसार सभी 21 मॉड्यूल")}
                </span>
                <span className="rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2.5">
                  {p("Community posts: skills, lost items, needs, listings", "কমিউনিটি পোস্ট: দক্ষতা, হারানো জিনিস, চাহিদা, বিজ্ঞাপন", "समुदाय पोस्ट: कौशल, खोई चीज़ें, ज़रूरतें, लिस्टिंग")}
                </span>
                <span className="rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2.5">
                  {p("Try “scholarship”, “scam”, “queue”, “repair”, “bill”", "চেষ্টা করুন “বৃত্তি”, “প্রতারণা”, “লাইন”, “মেরামত”, “বিল”", "आज़माएँ “छात्रवृत्ति”, “ठगी”, “कतार”, “मरम्मत”, “बिल”")}
                </span>
              </div>
            </div>

            <div>
              <h2 className="mb-3 text-sm font-bold text-slate-200">{p("Browse popular modules", "জনপ্রিয় মডিউল দেখুন", "लोकप्रिय मॉड्यूल देखें")}</h2>
              <div className="flex flex-wrap gap-2">
                {["scamlens", "billbachao", "formrakshak", "dreammap", "clonecraft", "bengalassist", "skillswap", "needradar"].map((slug) => {
                  const m = MODULE_BY_SLUG[slug];
                  const Icon = m.icon;
                  return (
                    <Link key={slug} href={`/tools/${slug}/`} className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-brand/40 hover:text-white">
                      <Icon className="h-3.5 w-3.5" style={{ color: m.accent }} /> {m.name[L]}
                    </Link>
                  );
                })}
              </div>
            </div>

            <Link href="/assistant/" className={cn(cardCls, "flex items-center gap-3 p-4 transition hover:border-brand/40")}>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand to-violet">
                <Bot className="h-5 w-5 text-white" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{p("Can't find it? Ask the AI assistant", "খুঁজে পাচ্ছেন না? এআই সহায়ককে জিজ্ঞাসা করুন", "नहीं मिला? एआई सहायक से पूछें")}</p>
                <p className="text-xs text-muted">{t("assistant_sub")}</p>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted">
                {loading ? (
                  <span className="inline-flex items-center gap-2"><Spinner /> {t("common_loading")}</span>
                ) : (
                  <>
                    <span className="font-semibold text-ink">{total}</span>{" "}
                    {p("results for", "ফলাফল:", "परिणाम:", )} <span className="font-semibold text-cyan">“{submitted}”</span>
                  </>
                )}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {([
                  { id: "all", label: t("common_all"), count: total },
                  { id: "modules", label: p("Modules", "মডিউল", "मॉड्यूल"), count: moduleResults.length },
                  { id: "posts", label: p("Community posts", "কমিউনিটি পোস্ট", "समुदाय पोस्ट"), count: itemResults.length },
                ] as Array<{ id: Scope; label: string; count: number }>).map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setScope(s.id)}
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-[11px] font-semibold transition",
                      scope === s.id
                        ? "border-brand/50 bg-brand/15 text-white"
                        : "border-white/10 bg-white/[0.03] text-muted hover:text-ink"
                    )}
                  >
                    {s.label} ({s.count})
                  </button>
                ))}
              </div>
            </div>

            {!loading && total === 0 && (
              <EmptyState
                icon={Search}
                title={t("search_empty")}
                sub={p(
                  "Try a shorter word, check the spelling, or ask the assistant for guidance.",
                  "ছোট শব্দ দিন, বানান দেখুন, অথবা সহায়কের কাছে জিজ্ঞাসা করুন।",
                  "छोटा शब्द दें, वर्तनी देखें, या सहायक से पूछें।"
                )}
              />
            )}

            {showModules && moduleResults.length > 0 && (
              <section className="space-y-3">
                <h2 className="flex items-center gap-2 text-sm font-bold text-slate-200">
                  <Layers className="h-4 w-4 text-cyan" /> {p("Modules", "মডিউল", "मॉड्यूल")} ({moduleResults.length})
                </h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {moduleResults.map((m) => {
                    const Icon = m.icon;
                    return (
                      <Link key={m.slug} href={`/tools/${m.slug}/`} className={cn(cardCls, "group flex flex-col gap-2 p-5 transition hover:border-brand/40")}>
                        <div className="flex items-center justify-between gap-2">
                          <span className="grid h-10 w-10 place-items-center rounded-xl border border-white/10" style={{ backgroundColor: `${m.accent}1f` }}>
                            <Icon className="h-5 w-5" style={{ color: m.accent }} />
                          </span>
                          <Badge tone="slate">{CATEGORIES[m.category][L]}</Badge>
                        </div>
                        <h3 className="text-sm font-bold text-ink group-hover:text-white">{m.name[L]}</h3>
                        <p className="text-xs leading-relaxed text-muted">{m.tagline[L]}</p>
                        <span className="mt-auto inline-flex items-center gap-1 text-xs font-semibold text-cyan">
                          {t("common_open")} <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </section>
            )}

            {showPosts && (
              <section className="space-y-3">
                <h2 className="flex items-center gap-2 text-sm font-bold text-slate-200">
                  <FileText className="h-4 w-4 text-violet-300" /> {p("Community posts", "কমিউনিটি পোস্ট", "समुदाय पोस्ट")} ({itemResults.length})
                </h2>
                {itemResults.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-white/12 px-4 py-5 text-xs text-muted">
                    {loading ? t("common_loading") : p("No community posts match this search.", "এই খোঁজে কোনো কমিউনিটি পোস্ট মেলেনি।", "इस खोज से कोई समुदाय पोस्ट मेल नहीं खाती।")}
                  </p>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2">
                    {itemResults.slice(0, 40).map((it) => {
                      const mod = MODULE_BY_SLUG[it.module];
                      return (
                        <Link key={it.id} href={mod ? `/tools/${mod.slug}/` : "/tools/"} className={cn(cardCls, "flex flex-col gap-2 p-4 transition hover:border-brand/40")}>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {mod && <Badge tone="cyan">{mod.name[L]}</Badge>}
                            {it.category && <Badge tone="slate">{it.category}</Badge>}
                          </div>
                          <h3 className="text-sm font-semibold leading-snug text-slate-100">{it.title}</h3>
                          {it.description && <p className="line-clamp-2 text-xs leading-relaxed text-muted">{it.description}</p>}
                          <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                            {it.location && <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" /> {it.location}</span>}
                            <span>{it.owner_name}</span>
                            <span>{fmtDate(it.created_at, lang)}</span>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
