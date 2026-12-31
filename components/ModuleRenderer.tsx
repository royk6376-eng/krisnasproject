"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, Bot, Info } from "lucide-react";
import { MODULES, MODULE_BY_SLUG } from "@/lib/modules";
import { useI18n } from "@/lib/i18n";
import { ModuleHeader } from "@/components/ModuleHeader";
import { MODULE_COMPONENTS } from "@/components/modules";
import { Notice } from "@/components/ui";

export function ModuleRenderer({ slug }: { slug: string }) {
  const { t, p, lang } = useI18n();
  const mod = MODULE_BY_SLUG[slug];
  if (!mod) return null;
  const Comp = MODULE_COMPONENTS[slug];
  const idx = MODULES.findIndex((m) => m.slug === slug);
  const prev = idx > 0 ? MODULES[idx - 1] : null;
  const next = idx < MODULES.length - 1 ? MODULES[idx + 1] : null;

  return (
    <>
      <ModuleHeader slug={slug} />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {slug !== "bengalassist" && (
          <Notice tone="info" className="mb-6 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-start gap-2">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {t("module_delete_note")} {t("ai_disclaimer")}
            </span>
            <Link href="/assistant/" className="inline-flex items-center gap-1 font-semibold text-cyan-200 hover:underline">
              <Bot className="h-3.5 w-3.5" /> {p("Ask the assistant about this tool", "এই টুল সম্পর্কে সহায়ককে জিজ্ঞাসা করুন", "इस टूल के बारे में सहायक से पूछें")}
            </Link>
          </Notice>
        )}

        {Comp ? <Comp /> : <Notice tone="warn">{t("common_error")}</Notice>}

        <nav className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-white/8 pt-5 text-xs">
          <Link href="/tools/" className="inline-flex items-center gap-1.5 text-muted transition hover:text-ink">
            <ArrowLeft className="h-3.5 w-3.5" /> {t("module_back")}
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            {prev && (
              <Link href={`/tools/${prev.slug}/`} className="inline-flex max-w-[46vw] items-center gap-1.5 truncate rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-slate-300 transition hover:text-white">
                <ArrowLeft className="h-3.5 w-3.5 shrink-0" /> <span className="truncate">{prev.name[lang]}</span>
              </Link>
            )}
            {next && (
              <Link href={`/tools/${next.slug}/`} className="inline-flex max-w-[46vw] items-center gap-1.5 truncate rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-slate-300 transition hover:text-white">
                <span className="truncate">{next.name[lang]}</span> <ArrowRight className="h-3.5 w-3.5 shrink-0" />
              </Link>
            )}
          </div>
        </nav>
      </div>
    </>
  );
}
