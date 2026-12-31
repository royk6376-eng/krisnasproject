"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Layers, Search, X } from "lucide-react";
import { CATEGORIES, MODULES, type Lang } from "@/lib/modules";
import { useI18n } from "@/lib/i18n";
import { Badge, PageHero, cardCls, inputCls } from "@/components/ui";
import { cn } from "@/lib/utils";

const CAT_ORDER = ["assistant", "ai", "local", "community", "finance", "utility"] as const;

export default function ToolsPage() {
  const { t, p, lang } = useI18n();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string>("all");
  const L: Lang = lang;

  const cats = useMemo(
    () => CAT_ORDER.filter((c) => c in CATEGORIES),
    []
  );

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return MODULES.filter((m) => {
      if (cat !== "all" && m.category !== cat) return false;
      if (!needle) return true;
      const hay = [
        m.slug,
        m.name.en,
        m.name.bn,
        m.name.hi,
        m.tagline.en,
        m.tagline.bn,
        m.tagline.hi,
        m.desc[L],
        CATEGORIES[m.category][L],
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(needle);
    });
  }, [q, cat, L]);

  return (
    <div>
      <PageHero
        eyebrow={p("21 modules", "২১টি মডিউল", "21 मॉड्यूल")}
        icon={Layers}
        title={t("tools_title")}
        sub={t("tools_sub")}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t("tools_search_placeholder")}
              className={cn(inputCls, "pl-9 pr-9")}
              aria-label={t("tools_search_placeholder")}
            />
            {q && (
              <button
                onClick={() => setQ("")}
                className="absolute right-2.5 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-full text-slate-400 hover:bg-white/10 hover:text-white"
                aria-label={t("common_clear")}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <span className="text-xs text-muted">
            {filtered.length} {p("of", "এর মধ্যে", "में से")} {MODULES.length} {p("modules", "মডিউল", "मॉड्यूल")}
          </span>
        </div>
      </PageHero>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-wrap gap-2">
          <button
            onClick={() => setCat("all")}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition",
              cat === "all"
                ? "border-brand/50 bg-brand/15 text-white"
                : "border-white/10 bg-white/[0.03] text-muted hover:text-ink"
            )}
          >
            {t("common_all")} ({MODULES.length})
          </button>
          {cats.map((c) => {
            const def = CATEGORIES[c];
            const count = MODULES.filter((m) => m.category === c).length;
            return (
              <button
                key={c}
                onClick={() => setCat(c)}
                className={cn(
                  "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition",
                  cat === c
                    ? "border-brand/50 bg-brand/15 text-white"
                    : "border-white/10 bg-white/[0.03] text-muted hover:text-ink"
                )}
              >
                {def[L]} ({count})
              </button>
            );
          })}
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/12 bg-white/[0.02] px-6 py-14 text-center">
            <Search className="mx-auto h-8 w-8 text-slate-500" />
            <p className="mt-3 text-sm font-semibold text-slate-200">{t("tools_empty")}</p>
            <button
              onClick={() => {
                setQ("");
                setCat("all");
              }}
              className="mt-4 rounded-lg border border-white/12 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-ink hover:bg-white/[0.08]"
            >
              {t("common_clear")}
            </button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((m) => {
              const Icon = m.icon;
              return (
                <Link
                  key={m.slug}
                  href={`/tools/${m.slug}/`}
                  className={cn(cardCls, "group relative flex flex-col gap-3 overflow-hidden p-5 transition hover:-translate-y-0.5 hover:border-brand/40")}
                >
                  <div
                    className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full opacity-20 blur-2xl transition group-hover:opacity-40"
                    style={{ backgroundColor: m.accent }}
                  />
                  <div className="flex items-start justify-between gap-3">
                    <span
                      className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-white/10"
                      style={{ backgroundColor: `${m.accent}1f` }}
                    >
                      <Icon className="h-6 w-6" style={{ color: m.accent }} />
                    </span>
                    <div className="flex flex-col items-end gap-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        {String(m.num).padStart(2, "0")}
                      </span>
                      <Badge tone="slate">{CATEGORIES[m.category][L]}</Badge>
                    </div>
                  </div>
                  <div className="flex-1">
                    <h2 className="text-base font-bold leading-snug text-ink group-hover:text-white">{m.name[L]}</h2>
                    <p className="mt-1 text-sm leading-relaxed text-slate-300">{m.tagline[L]}</p>
                    <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-muted">{m.desc[L]}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-cyan">
                    {t("common_open")}
                    <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
