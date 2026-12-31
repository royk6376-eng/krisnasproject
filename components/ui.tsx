import React from "react";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

export const inputCls =
  "w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-ink placeholder:text-slate-500 outline-none transition focus:border-brand/60 focus:bg-white/[0.06] focus:ring-2 focus:ring-brand/20";

export const btnPrimary =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand to-violet px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-brand/20 transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50";

export const btnGhost =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/[0.03] px-4 py-2.5 text-sm font-medium text-ink transition hover:bg-white/[0.07] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50";

export const btnDanger =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm font-medium text-rose-200 transition hover:bg-rose-500/20 disabled:opacity-50";

export const cardCls =
  "rounded-2xl border border-white/10 bg-card/70 shadow-[0_10px_40px_-12px_rgba(0,0,0,0.55)] backdrop-blur-xl";

export function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn(cardCls, className)}>{children}</div>;
}

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ghost" | "danger";
  size?: "sm" | "md";
};

export function Button({ variant = "primary", size = "md", className, children, ...rest }: BtnProps) {
  return (
    <button
      className={cn(
        variant === "primary" ? btnPrimary : variant === "ghost" ? btnGhost : btnDanger,
        size === "sm" && "px-3 py-1.5 text-xs rounded-lg",
        className
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

export function Badge({
  children,
  tone = "slate",
  className,
}: {
  children: React.ReactNode;
  tone?: "slate" | "cyan" | "violet" | "green" | "amber" | "rose" | "blue";
  className?: string;
}) {
  const tones: Record<string, string> = {
    slate: "border-white/10 bg-white/[0.05] text-slate-300",
    cyan: "border-cyan-400/25 bg-cyan-400/10 text-cyan-200",
    violet: "border-violet-400/25 bg-violet-400/10 text-violet-200",
    green: "border-emerald-400/25 bg-emerald-400/10 text-emerald-200",
    amber: "border-amber-400/25 bg-amber-400/10 text-amber-200",
    rose: "border-rose-400/25 bg-rose-400/10 text-rose-200",
    blue: "border-blue-400/25 bg-blue-400/10 text-blue-200",
  };
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold", tones[tone], className)}>
      {children}
    </span>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      className={cn("inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/20 border-t-white", className)}
      aria-hidden
    />
  );
}

export function EmptyState({
  icon: Icon,
  title,
  sub,
}: {
  icon?: LucideIcon;
  title: string;
  sub?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/12 bg-white/[0.02] px-6 py-12 text-center">
      {Icon && <Icon className="mb-3 h-8 w-8 text-slate-500" />}
      <p className="text-sm font-semibold text-slate-200">{title}</p>
      {sub && <p className="mt-1.5 max-w-md text-xs leading-relaxed text-muted">{sub}</p>}
    </div>
  );
}

export function Notice({
  tone = "info",
  children,
  className,
}: {
  tone?: "info" | "warn" | "ok" | "err";
  children: React.ReactNode;
  className?: string;
}) {
  const tones: Record<string, string> = {
    info: "border-blue-400/25 bg-blue-500/10 text-blue-100",
    warn: "border-amber-400/25 bg-amber-500/10 text-amber-100",
    ok: "border-emerald-400/25 bg-emerald-500/10 text-emerald-100",
    err: "border-rose-400/25 bg-rose-500/10 text-rose-100",
  };
  return <div className={cn("rounded-xl border px-4 py-3 text-xs leading-relaxed", tones[tone], className)}>{children}</div>;
}

export function PageHero({
  eyebrow,
  title,
  sub,
  icon: Icon,
  children,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  sub?: string;
  icon?: LucideIcon;
  children?: React.ReactNode;
}) {
  return (
    <section className="relative overflow-hidden border-b border-white/8 bg-grid">
      <div className="pointer-events-none absolute -top-28 left-1/2 h-72 w-[720px] -translate-x-1/2 rounded-full bg-brand/20 blur-3xl" />
      <div className="pointer-events-none absolute -right-20 top-10 h-64 w-64 rounded-full bg-violet/20 blur-3xl" />
      <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14">
        {eyebrow && (
          <span className="inline-flex items-center gap-2 rounded-full border border-brand/25 bg-brand/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-blue-200">
            {Icon && <Icon className="h-3.5 w-3.5" />}
            {eyebrow}
          </span>
        )}
        <h1 className="mt-4 max-w-3xl text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl md:text-[42px]">{title}</h1>
        {sub && <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">{sub}</p>}
        {children && <div className="mt-5">{children}</div>}
      </div>
    </section>
  );
}
