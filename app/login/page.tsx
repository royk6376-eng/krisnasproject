"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Info,
  KeyRound,
  LogIn,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import { Badge, Button, Notice, PageHero, Spinner, btnGhost, cardCls, inputCls } from "@/components/ui";
import { cn } from "@/lib/utils";

type Mode = "signin" | "signup";

function safeRedirect(raw: string): string {
  try {
    const r = new URLSearchParams(raw).get("redirect") || "/dashboard/";
    if (r.startsWith("/") && !r.startsWith("//")) return r;
  } catch {
    /* ignore */
  }
  return "/dashboard/";
}

export default function LoginPage() {
  const { t, p } = useI18n();
  const { user, ready, isDemo, signIn, signUp, signInDemo } = useAuth();
  const { toast } = useToast();
  const router = useRouter();

  const [mode, setMode] = useState<Mode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [demoBusy, setDemoBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [dest, setDest] = useState("/dashboard/");

  useEffect(() => {
    setDest(safeRedirect(window.location.search));
  }, []);

  useEffect(() => {
    if (ready && user) router.replace(dest);
  }, [ready, user, dest, router]);

  function mapError(code: string): string {
    if (code === "FILL") return t("auth_fill");
    if (code === "PW_SHORT") return t("auth_pw_short");
    return code;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const res = mode === "signin" ? await signIn(email, password) : await signUp(name, email, password);
      if (res.error) {
        setError(mapError(res.error));
        return;
      }
      if (res.message === "CHECK_EMAIL") {
        setNotice(t("auth_check_email"));
        setMode("signin");
        setPassword("");
        return;
      }
      toast(mode === "signin" ? t("nav_login") + " ✓" : t("nav_register") + " ✓");
      router.replace(dest);
    } catch (err: any) {
      setError(err?.message || t("common_error"));
    } finally {
      setBusy(false);
    }
  }

  async function useDemo() {
    setError("");
    setNotice("");
    setDemoBusy(true);
    try {
      const res = await signInDemo();
      if (res.error) {
        setError(res.error);
        return;
      }
      toast(t("auth_demo_btn") + " ✓");
      router.replace(dest);
    } finally {
      setDemoBusy(false);
    }
  }

  return (
    <div>
      <PageHero
        eyebrow={p("Account", "অ্যাকাউন্ট", "खाता")}
        icon={KeyRound}
        title={mode === "signin" ? t("auth_signin_title") : t("auth_signup_title")}
        sub={mode === "signin" ? t("auth_signin_sub") : t("auth_signup_sub")}
      />

      <div className="mx-auto grid max-w-5xl gap-6 px-4 py-10 sm:px-6 md:grid-cols-[1fr_minmax(0,420px)]">
        {/* left info */}
        <div className="order-2 space-y-4 md:order-1">
          <div className={cn(cardCls, "p-5")}>
            <h2 className="flex items-center gap-2 text-sm font-bold">
              <Sparkles className="h-4 w-4 text-cyan" /> {p("What you get with an account", "অ্যাকাউন্টে কী পাবেন", "खाते से क्या मिलेगा")}
            </h2>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-300">
              {[
                p("Post and manage entries across all 21 modules", "২১টি মডিউলের সব জায়গায় পোস্ট ও নিজের এন্ট্রি সামলান", "सभी 21 मॉड्यूल में पोस्ट और अपनी एंट्री संभालें"),
                p("Bookmarks, notifications and activity history", "বুকমার্ক, নোটিফিকেশন ও কাজের ইতিহাস", "बुकमार्क, सूचनाएँ और गतिविधि इतिहास"),
                p("Queue tokens, appointment slots and application checklist tracking", "লাইনের টোকেন, অ্যাপয়েন্টমেন্ট স্লট ও আবেদনের চেকলিস্ট ট্র্যাকিং", "कतार टोकन, अपॉइंटमेंट स्लॉट और आवेदन चेकलिस्ट ट्रैकिंग"),
                p("Profile badge after Proofly review", "প্রুফলি পর্যালোচনার পর প্রোফাইল ব্যাজ", "प्रूफली समीक्षा के बाद प्रोफ़ाइल बैज"),
              ].map((x) => (
                <li key={x} className="flex items-start gap-2">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" /> {x}
                </li>
              ))}
            </ul>
          </div>

          <Notice tone="warn">
            {p(
              "Safety: BengalAssist will never ask for your OTP, UPI PIN, CVV, card number, Aadhaar number or bank password. Never reuse your bank password here.",
              "নিরাপত্তা: বেঙ্গলঅ্যাসিস্ট কখনো আপনার ওটিপি, ইউপিআই পিন, সিভিভি, কার্ড নম্বর, আধার নম্বর বা ব্যাংক পাসওয়ার্ড চাইবে না। এখানে ব্যাংকের পাসওয়ার্ড কখনো ব্যবহার করবেন না।",
              "सुरक्षा: बेंगलअसिस्ट कभी आपका OTP, UPI PIN, CVV, कार्ड नंबर, आधार नंबर या बैंक पासवर्ड नहीं माँगेगा। यहाँ बैंक पासवर्ड कभी दोबारा इस्तेमाल न करें।"
            )}
          </Notice>

          {isDemo && (
            <Notice tone="info">
              {p(
                "Demo mode is active: no Supabase project is connected yet, so accounts and data live only in this browser.",
                "ডেমো মোড চালু: এখনো কোনো Supabase প্রজেক্ট যুক্ত হয়নি, তাই অ্যাকাউন্ট ও তথ্য শুধু এই ব্রাউজারে থাকে।",
                "डेमो मोड चालू है: अभी कोई Supabase प्रोजेक्ट नहीं जुड़ा, इसलिए खाते और डेटा केवल इसी ब्राउज़र में रहते हैं।"
              )}
            </Notice>
          )}
        </div>

        {/* form card */}
        <div className="order-1 md:order-2">
          <div className={cn(cardCls, "p-5 sm:p-6")}>
            <div className="grid grid-cols-2 gap-1 rounded-xl border border-white/8 bg-white/[0.03] p-1">
              <button
                type="button"
                onClick={() => {
                  setMode("signin");
                  setError("");
                  setNotice("");
                }}
                className={cn(
                  "flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition",
                  mode === "signin" ? "bg-gradient-to-r from-brand to-violet text-white" : "text-muted hover:text-ink"
                )}
              >
                <LogIn className="h-3.5 w-3.5" /> {t("nav_login")}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("signup");
                  setError("");
                  setNotice("");
                }}
                className={cn(
                  "flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition",
                  mode === "signup" ? "bg-gradient-to-r from-brand to-violet text-white" : "text-muted hover:text-ink"
                )}
              >
                <UserPlus className="h-3.5 w-3.5" /> {t("nav_register")}
              </button>
            </div>

            <form onSubmit={submit} className="mt-5 space-y-4">
              {mode === "signup" && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-muted" htmlFor="name">
                    {t("common_name")}
                  </label>
                  <input
                    id="name"
                    autoComplete="name"
                    className={inputCls}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={p("Your name", "আপনার নাম", "आपका नाम")}
                    required
                  />
                </div>
              )}
              <div>
                <label className="mb-1.5 block text-xs font-medium text-muted" htmlFor="email">
                  {t("common_email")}
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  className={inputCls}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-muted" htmlFor="password">
                  {t("common_password")}
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPw ? "text" : "password"}
                    autoComplete={mode === "signin" ? "current-password" : "new-password"}
                    className={cn(inputCls, "pr-11")}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === "signup" ? p("At least 6 characters", "অন্তত ৬ অক্ষর", "कम से कम 6 अक्षर") : "••••••••"}
                    minLength={mode === "signup" ? 6 : undefined}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    className="absolute right-2.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-slate-400 hover:bg-white/8 hover:text-white"
                    aria-label={showPw ? p("Hide password", "পাসওয়ার্ড লুকান", "पासवर्ड छिपाएँ") : p("Show password", "পাসওয়ার্ড দেখুন", "पासवर्ड देखें")}
                  >
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {error && <p className="rounded-xl border border-rose-400/25 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-100">{error}</p>}
              {notice && <Notice tone="ok">{notice}</Notice>}

              <Button type="submit" disabled={busy || !ready} className="w-full">
                {busy ? <Spinner /> : mode === "signin" ? <LogIn className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
                {mode === "signin" ? t("common_signin") : t("common_signup")}
              </Button>
            </form>

            <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-wider text-slate-500">
              <span className="h-px flex-1 bg-white/8" />
              {t("auth_or")}
              <span className="h-px flex-1 bg-white/8" />
            </div>

            {isDemo ? (
              <>
                <button
                  type="button"
                  onClick={useDemo}
                  disabled={demoBusy}
                  className={cn(btnGhost, "w-full")}
                >
                  {demoBusy ? <Spinner /> : <Sparkles className="h-4 w-4 text-cyan" />}
                  {t("auth_demo_btn")}
                </button>
                <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-500">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  {t("auth_demo_hint")}
                </p>
              </>
            ) : (
              <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-500">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                {p(
                  "Connected to Supabase — your account is stored securely in the project database.",
                  "Supabase-এর সঙ্গে যুক্ত — আপনার অ্যাকাউন্ট প্রজেক্টের ডেটাবেসে নিরাপদে থাকে।",
                  "Supabase से जुड़ा है — आपका खाता प्रोजेक्ट डेटाबेस में सुरक्षित रहता है।"
                )}
              </p>
            )}

            <p className="mt-5 text-center text-xs text-muted">
              {mode === "signin" ? t("auth_no_account") : t("auth_have_account")}{" "}
              <button
                type="button"
                onClick={() => {
                  setMode(mode === "signin" ? "signup" : "signin");
                  setError("");
                  setNotice("");
                }}
                className="font-semibold text-cyan hover:underline"
              >
                {mode === "signin" ? t("nav_register") : t("nav_login")}
              </button>
            </p>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-xs text-slate-500">
            <Badge tone="slate">{p("No spam", "স্প্যাম নেই", "कोई स्पैम नहीं")}</Badge>
            <Badge tone="slate">{p("Free forever", "সবসময় বিনামূল্যে", "हमेशा मुफ़्त")}</Badge>
            <Link href="/privacy/" className="inline-flex items-center gap-1 hover:text-ink">
              {t("footer_privacy")} <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
