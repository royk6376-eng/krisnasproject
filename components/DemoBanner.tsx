"use client";

import { Info } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";

export function DemoBanner() {
  const { isDemo } = useAuth();
  const { t } = useI18n();
  if (!isDemo) return null;
  return (
    <div className="border-b border-amber-400/15 bg-amber-500/[0.06]">
      <div className="mx-auto flex max-w-7xl items-start gap-2 px-4 py-2 text-[11px] leading-relaxed text-amber-100/90 sm:items-center sm:px-6">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300 sm:mt-0" />
        <span>{t("demo_banner")}</span>
      </div>
    </div>
  );
}
