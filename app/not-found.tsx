"use client";

import Link from "next/link";
import { Bot, Compass, Home, Layers, Search } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { MODULE_BY_SLUG, type Lang } from "@/lib/modules";
import { btnGhost, btnPrimary, cardCls } from "@/components/ui";
import { cn } from "@/lib/utils";

export default function NotFound() {
  const { t, p, lang } = useI18n();
  const L: Lang = lang;
  const suggestions = ["bengalassist", "scamlens", "billbachao", "formrakshak", "dreammap", "skillswap"];

  return (
    <div className="relative overflow-hidden">
      <div className="pointer-events-none absolute -top-32 left-1/2 h-80 w-[720px] -translate-x-1/2 rounded-full bg-brand/20 blur-3xl" />
      <div className="relative mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
        <p className="text-[84px] font-extrabold leading-none tracking-tight sm:text-[120px]">
          <span className="grad-text">404</span>
        </p>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">{t("notfound_title")}</h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted">{t("notfound_sub")}</p>

        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/" className={btnPrimary}>
            <Home className="h-4 w-4" /> {t("nav_home")}
          </Link>
          <Link href="/tools/" className={btnGhost}>
            <Compass className="h-4 w-4" /> {t("nav_tools")}
          </Link>
          <Link href="/assistant/" className={btnGhost}>
            <Bot className="h-4 w-4" /> {t("nav_assistant")}
          </Link>
        </div>

        <div className="mt-12">
          <p className="flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <Layers className="h-3.5 w-3.5" /> {p("Popular tools", "জনপ্রিয় টুল", "लोकप्रिय टूल")}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {suggestions.map((slug) => {
              const m = MODULE_BY_SLUG[slug];
              if (!m) return null;
              const Icon = m.icon;
              return (
                <Link
                  key={slug}
                  href={`/tools/${slug}/`}
                  className={cn(cardCls, "inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-brand/40 hover:text-white")}
                >
                  <Icon className="h-3.5 w-3.5" style={{ color: m.accent }} />
                  {m.name[L]}
                </Link>
              );
            })}
          </div>
        </div>

        <p className="mt-10 inline-flex items-center gap-1.5 text-xs text-slate-500">
          <Search className="h-3.5 w-3.5" />
          <Link href="/search/" className="font-semibold text-cyan hover:underline">{t("search_title")}</Link>
        </p>
      </div>
    </div>
  );
}
