"use client";

import Link from "next/link";
import { Bot } from "lucide-react";
import { Github } from "@/components/GithubIcon";
import { useI18n } from "@/lib/i18n";

export function Footer() {
  const { t } = useI18n();
  const year = new Date().getFullYear();
  return (
    <footer className="mt-16 border-t border-white/8 bg-[#070a11]">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-12">
        <div className="md:col-span-5">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand via-violet to-cyan">
              <Bot className="h-5 w-5 text-white" />
            </span>
            <span className="text-lg font-extrabold tracking-tight">
              Bengal<span className="grad-text">Assist</span>
            </span>
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">{t("footer_tagline")}</p>
          <p className="mt-4 text-xs leading-relaxed text-slate-500">{t("demo_banner")}</p>
        </div>

        <div className="md:col-span-3">
          <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">{t("footer_platform")}</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-muted">
            <li><Link href="/tools/" className="transition hover:text-ink">{t("nav_tools")}</Link></li>
            <li><Link href="/assistant/" className="transition hover:text-ink">{t("nav_assistant")}</Link></li>
            <li><Link href="/search/" className="transition hover:text-ink">{t("search_title")}</Link></li>
            <li><Link href="/dashboard/" className="transition hover:text-ink">{t("nav_dashboard")}</Link></li>
            <li><Link href="/about/" className="transition hover:text-ink">{t("footer_about")}</Link></li>
          </ul>
        </div>

        <div className="md:col-span-4">
          <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">{t("footer_legal")}</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-muted">
            <li><Link href="/privacy/" className="transition hover:text-ink">{t("footer_privacy")}</Link></li>
            <li><Link href="/terms/" className="transition hover:text-ink">{t("footer_terms")}</Link></li>
            <li><Link href="/contact/" className="transition hover:text-ink">{t("footer_contact")}</Link></li>
            <li>
              <a
                href="https://github.com/royk6376-eng/krisnasproject"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 transition hover:text-ink"
              >
                <Github className="h-3.5 w-3.5" /> GitHub
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/6">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:px-6">
          <span>
            © {year} BengalAssist · {t("footer_rights")}
          </span>
          <span className="text-slate-600">krisnasproject.omnexlab.site</span>
        </div>
      </div>
    </footer>
  );
}
