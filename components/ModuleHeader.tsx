"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Bookmark, BookmarkCheck, Share2 } from "lucide-react";
import { MODULE_BY_SLUG, CATEGORIES } from "@/lib/modules";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/lib/toast";
import { isBookmarked, toggleBookmark, logActivity } from "@/lib/store";
import { PageHero } from "@/components/ui";

export function ModuleHeader({ slug }: { slug: string }) {
  const mod = MODULE_BY_SLUG[slug];
  const { t, p, lang } = useI18n();
  const { user } = useAuth();
  const { toast } = useToast();
  const pathname = usePathname() || `/tools/${slug}/`;
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    if (user) {
      isBookmarked(user.id, pathname).then((v) => {
        if (alive) setSaved(v);
      });
    } else {
      setSaved(false);
    }
    return () => {
      alive = false;
    };
  }, [user, pathname]);

  if (!mod) return null;
  const Icon = mod.icon;

  async function onBookmark() {
    if (!user) {
      toast(t("common_login_required"), "err");
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      const next = await toggleBookmark(user.id, pathname, mod.name[lang]);
      setSaved(next);
      logActivity(user.id, `${next ? "Bookmarked" : "Removed bookmark"}: ${mod.name.en}`);
      toast(next ? t("module_bookmarked") : t("common_save") + " ✓");
    } finally {
      setBusy(false);
    }
  }

  async function onShare() {
    const url = typeof window !== "undefined" ? window.location.href : "";
    try {
      if (navigator.share) {
        await navigator.share({ title: `BengalAssist · ${mod.name.en}`, text: mod.tagline.en, url });
        return;
      }
    } catch {}
    try {
      await navigator.clipboard.writeText(url);
      toast(t("common_copied"));
    } catch {
      toast(url);
    }
  }

  return (
    <PageHero
      eyebrow={`${p("Module", "মডিউল", "मॉड्यूल")} ${String(mod.num).padStart(2, "0")} · ${CATEGORIES[mod.category][lang]}`}
      icon={Icon}
      title={
        <span className="flex flex-wrap items-center gap-3">
          <span
            className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-white/10"
            style={{ backgroundColor: `${mod.accent}1f` }}
          >
            <Icon className="h-6 w-6" style={{ color: mod.accent }} />
          </span>
          {mod.name[lang]}
        </span>
      }
      sub={mod.tagline[lang]}
    >
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href="/tools/"
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-muted transition hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> {t("module_back")}
        </Link>
        <button
          onClick={onBookmark}
          disabled={busy}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-muted transition hover:text-ink"
        >
          {saved ? <BookmarkCheck className="h-3.5 w-3.5 text-cyan" /> : <Bookmark className="h-3.5 w-3.5" />}
          {saved ? t("module_bookmarked") : t("module_bookmark")}
        </button>
        <button
          onClick={onShare}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-muted transition hover:text-ink"
        >
          <Share2 className="h-3.5 w-3.5" /> {t("module_share")}
        </button>
      </div>
      <p className="mt-4 max-w-3xl text-sm leading-relaxed text-slate-300/90">{mod.desc[lang]}</p>
    </PageHero>
  );
}
