"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  Bell,
  Bot,
  CheckCircle2,
  ChevronDown,
  FileCheck,
  Globe2,
  HeartHandshake,
  Layers,
  Lock,
  Mail,
  MapPin,
  Search,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  Target,
  Users,
  Wallet,
  Zap,
} from "lucide-react";
import { CATEGORIES, MODULES, MODULE_BY_SLUG, type Lang } from "@/lib/modules";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { assetUrl } from "@/lib/supabase";
import { Badge, Button, Notice, btnGhost, btnPrimary, cardCls, inputCls } from "@/components/ui";
import { Github } from "@/components/GithubIcon";
import { cn } from "@/lib/utils";

const POPULAR = ["scamlens", "billbachao", "formrakshak", "dreammap", "clonecraft", "bengalassist"];

const FAQS: Array<{ q: [string, string, string]; a: [string, string, string] }> = [
  {
    q: ["Is BengalAssist really free?", "বেঙ্গলঅ্যাসিস্ট কি সত্যিই বিনামূল্যে?", "क्या बेंगलअसिस्ट सच में मुफ़्त है?"],
    a: [
      "Yes. Every module is free to use. There are no hidden charges and no paid-only features. The site is hosted on GitHub Pages, and Supabase's free tier powers accounts when connected.",
      "হ্যাঁ। সব মডিউল ব্যবহার করা বিনামূল্যে। কোনো লুকানো খরচ নেই, শুধু টাকা দিলে মেলে এমন ফিচার নেই। সাইটটি GitHub Pages-এ হোস্ট করা এবং যুক্ত হলে Supabase-এর ফ্রি টিয়ার অ্যাকাউন্ট চালায়।",
      "हाँ। हर मॉड्यूल मुफ़्त है। कोई छिपा शुल्क नहीं और केवल पैसे वाले फ़ीचर नहीं। साइट GitHub Pages पर होस्ट है और जुड़ने पर Supabase का मुफ़्त टियर खाते चलाता है।",
    ],
  },
  {
    q: ["Does it work in Bengali and Hindi?", "বাংলা ও হিন্দিতে চলে?", "क्या यह बांग्ला और हिंदी में चलता है?"],
    a: [
      "Yes. Use the language selector in the top bar to switch between English, Bengali and Hindi. Tool names, buttons and guidance change with it; content posted by other users appears in the language they wrote it in.",
      "হ্যাঁ। উপরের বারের ভাষা নির্বাচক থেকে ইংরেজি, বাংলা ও হিন্দির মধ্যে বদল করুন। টুলের নাম, বোতাম ও নির্দেশনা বদলে যায়; অন্য ব্যবহারকারীর লেখা কনটেন্ট তাদের লেখা ভাষাতেই দেখা যায়।",
      "हाँ। ऊपर के भाषा चयन से अंग्रेज़ी, बांग्ला और हिंदी में बदलें। टूल के नाम, बटन और मार्गदर्शन बदल जाते हैं; दूसरे उपयोगकर्ताओं का कंटेंट उनकी लिखी भाषा में ही दिखता है।",
    ],
  },
  {
    q: ["Where is my data stored?", "আমার তথ্য কোথায় থাকে?", "मेरा डेटा कहाँ रहता है?"],
    a: [
      "In demo mode (Supabase not connected) everything stays in this browser's storage, on this device only. When Supabase is connected, data goes to your project's database with Row Level Security so each user can only change their own rows. Never enter OTPs, passwords, card numbers or bank details into TimeCapsule, forms or chats.",
      "ডেমো মোডে (Supabase যুক্ত না থাকলে) সবকিছু শুধু এই ডিভাইসের ব্রাউজার স্টোরেজে থাকে। Supabase যুক্ত হলে তথ্য আপনার প্রজেক্টের ডেটাবেসে Row Level Security-সহ যায়, তাই প্রত্যেকে শুধু নিজের তথ্য বদলাতে পারে। টাইমক্যাপসুল, ফর্ম বা চ্যাটে কখনো ওটিপি, পাসওয়ার্ড, কার্ড নম্বর বা ব্যাংকের তথ্য দেবেন না।",
      "डेमो मोड में (Supabase न जुड़ा हो) सब कुछ इसी ब्राउज़र के स्टोरेज में, इसी डिवाइस पर रहता है। Supabase जुड़ने पर डेटा आपके प्रोजेक्ट के डेटाबेस में Row Level Security के साथ जाता है, इसलिए हर उपयोगकर्ता केवल अपना डेटा बदल सकता है। टाइमकैप्सूल, फ़ॉर्म या चैट में कभी OTP, पासवर्ड, कार्ड नंबर या बैंक जानकारी न डालें।",
    ],
  },
  {
    q: ["Are AI answers always correct?", "এআই-এর উত্তর কি সবসময় ঠিক?", "क्या एआई के जवाब हमेशा सही होते हैं?"],
    a: [
      "No. AI answers, bill analysis and scenario simulations are estimates or helper guidance — they are labelled as such and can be wrong. Always verify schemes, deadlines, fees and legal or money matters on official websites or with a qualified person.",
      "না। এআই-এর উত্তর, বিল বিশ্লেষণ ও পরিস্থিতির সিমুলেশন অনুমান বা সহায়ক নির্দেশনা — সেগুলো এমনভাবে চিহ্নিত এবং ভুল হতে পারে। প্রকল্প, শেষ তারিখ, ফি এবং আইনি বা আর্থিক বিষয় সরকারি ওয়েবসাইট বা যোগ্য ব্যক্তির সঙ্গে যাচাই করুন।",
      "नहीं। एआई के जवाब, बिल विश्लेषण और परिदृश्य सिमुलेशन अनुमान या सहायक मार्गदर्शन हैं — वे ऐसे चिह्नित हैं और ग़लत हो सकते हैं। योजनाएँ, समय-सीमा, शुल्क और कानूनी या पैसे के मामले आधिकारिक वेबसाइट या योग्य व्यक्ति से जाँचें।",
    ],
  },
  {
    q: ["Does Proofly give government verification?", "প্রুফলি কি সরকারি যাচাই দেয়?", "क्या प्रूफली सरकारी सत्यापन देता है?"],
    a: [
      "No. A Proofly badge only means the platform reviewed what you submitted. It is not a government, legal or identity certificate, and it is never a substitute for official documents.",
      "না। প্রুফলি ব্যাজ শুধু বোঝায় প্ল্যাটফর্ম আপনার জমা দেওয়া তথ্য দেখেছে। এটি সরকারি, আইনি বা পরিচয়ের সার্টিফিকেট নয় এবং সরকারি নথির বিকল্প নয়।",
      "नहीं। प्रूफली बैज का मतलब केवल यह है कि प्लेटफ़ॉर्म ने आपकी जमा जानकारी देखी। यह सरकारी, कानूनी या पहचान प्रमाणपत्र नहीं है और सरकारी दस्तावेज़ों का विकल्प नहीं है।",
    ],
  },
  {
    q: ["Can I install it on my phone?", "ফোনে ইনস্টল করা যায়?", "क्या इसे फ़ोन में इंस्टॉल कर सकते हैं?"],
    a: [
      "Yes. BengalAssist is built mobile-first and includes a web app manifest and service worker. In Chrome, open the browser menu and choose “Add to Home screen” / “Install app”. Pages you have visited load even on a slow connection.",
      "হ্যাঁ। বেঙ্গলঅ্যাসিস্ট মোবাইল-ফার্স্ট করে বানানো এবং এতে ওয়েব অ্যাপ ম্যানিফেস্ট ও সার্ভিস ওয়ার্কার আছে। Chrome-এ ব্রাউজার মেনু থেকে “Add to Home screen” / “Install app” বেছে নিন। একবার দেখা পেজ ধীর সংযোগেও খোলে।",
      "हाँ। बेंगलअसिस्ट मोबाइल-फ़र्स्ट है और इसमें वेब ऐप मैनिफ़ेस्ट व सर्विस वर्कर शामिल हैं। Chrome में ब्राउज़र मेन्यू से “Add to Home screen” / “Install app” चुनें। एक बार देखे पेज धीमे कनेक्शन पर भी खुलते हैं।",
    ],
  },
  {
    q: ["Who runs BengalAssist?", "বেঙ্গলঅ্যাসিস্ট কে চালান?", "बेंगलअसिस्ट कौन चलाता है?"],
    a: [
      "BengalAssist is built and maintained by Krishna (royk6376-eng) as an open project on GitHub. The code is public, hosting is free, and the platform keeps running from GitHub Pages even when the developer's phone is off.",
      "বেঙ্গলঅ্যাসিস্ট কৃষ্ণ (royk6376-eng) তৈরি ও রক্ষণাবেক্ষণ করেন, এটি গিটহাবে একটি খোলা প্রকল্প। কোড প্রকাশ্য, হোস্টিং বিনামূল্যে এবং ডেভেলপারের ফোন বন্ধ থাকলেও প্ল্যাটফর্ম GitHub Pages থেকে চলে।",
      "बेंगलअसिस्ट कृष्ण (royk6376-eng) द्वारा बनाया और संभाला जाता है, यह GitHub पर एक खुला प्रोजेक्ट है। कोड सार्वजनिक है, होस्टिंग मुफ़्त है और डेवलपर का फ़ोन बंद होने पर भी प्लेटफ़ॉर्म GitHub Pages से चलता रहता है।",
    ],
  },
];

function SectionHead({ eyebrow, title, sub, center = false }: { eyebrow?: string; title: string; sub?: string; center?: boolean }) {
  return (
    <div className={cn("mb-8 max-w-2xl", center && "mx-auto text-center")}>
      {eyebrow && (
        <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-cyan">{eyebrow}</span>
      )}
      <h2 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h2>
      {sub && <p className="mt-2.5 text-sm leading-relaxed text-muted sm:text-base">{sub}</p>}
    </div>
  );
}

function FounderPortrait() {
  const [failed, setFailed] = useState(false);
  // The build decides whether public/images/owner-portrait.png exists, so the
  // placeholder is baked into the static HTML (no reliance on an error event
  // firing after hydration). If the real file is added later, the next build
  // picks it up; a runtime load error still falls back to the placeholder.
  const useReal = process.env.NEXT_PUBLIC_HAS_OWNER_PORTRAIT === "1" && !failed;
  const src = assetUrl(useReal ? "images/owner-portrait.png" : "images/owner-portrait.svg");
  return (
    <div className="relative mx-auto w-full max-w-[300px]">
      <div className="absolute -inset-4 rounded-[2rem] bg-gradient-to-br from-brand/30 via-violet/20 to-cyan/20 blur-2xl" />
      <div className="relative overflow-hidden rounded-[1.75rem] border border-white/12 bg-surface shadow-2xl">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt="Krishna, founder and developer of BengalAssist"
          width={600}
          height={720}
          className="aspect-[5/6] w-full object-cover"
          onError={() => setFailed(true)}
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#080b14] via-[#080b14]/60 to-transparent p-4 pt-14">
          <p className="text-sm font-bold text-white">Krishna</p>
          <p className="text-[11px] text-slate-300">royk6376-eng · GitHub</p>
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  const { t, p, lang } = useI18n();
  const { user } = useAuth();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const [newsErr, setNewsErr] = useState("");

  function subscribe(e: React.FormEvent) {
    e.preventDefault();
    const em = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) {
      setNewsErr(p("Enter a valid email address.", "সঠিক ইমেইল ঠিকানা লিখুন।", "सही ईमेल पता लिखें।"));
      return;
    }
    setNewsErr("");
    try {
      const key = "ba_newsletter_v1";
      const prev: string[] = JSON.parse(window.localStorage.getItem(key) || "[]");
      if (!prev.includes(em)) prev.push(em);
      window.localStorage.setItem(key, JSON.stringify(prev));
    } catch {
      /* storage blocked */
    }
    setSubscribed(true);
    setEmail("");
  }

  const primaryHref = user ? "/dashboard/" : "/login/";
  const L: Lang = lang;

  return (
    <div>
      {/* ================================ HERO ================================ */}
      <section className="relative overflow-hidden border-b border-white/8 bg-grid">
        <div className="pointer-events-none absolute -top-40 left-1/2 h-[460px] w-[900px] -translate-x-1/2 rounded-full bg-brand/20 blur-3xl" />
        <div className="pointer-events-none absolute -right-24 top-24 h-80 w-80 rounded-full bg-violet/25 blur-3xl" />
        <div className="pointer-events-none absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-cyan/15 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 pb-16 pt-12 sm:px-6 sm:pt-16 lg:grid-cols-2 lg:pb-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/10 px-3.5 py-1.5 text-[11px] font-semibold text-blue-100">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full rounded-full bg-cyan anim-pulse-ring" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-cyan" />
              </span>
              {t("hero_badge")}
            </span>

            <h1 className="mt-5 text-[2.35rem] font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-[3.6rem]">
              {t("hero_t1")}
              <br />
              <span className="grad-text">{t("hero_t2")}</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300/90 sm:text-lg">{t("hero_sub")}</p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link href="/tools/" className={btnPrimary}>
                <Layers className="h-4 w-4" /> {t("cta_explore")}
              </Link>
              <Link href={primaryHref} className={btnGhost}>
                <Sparkles className="h-4 w-4 text-cyan" /> {user ? t("cta_dashboard") : t("cta_start")}
              </Link>
              <Link href="/assistant/" className="inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-cyan-200 transition hover:text-white">
                <Bot className="h-4 w-4" /> {t("cta_assistant")} <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <p className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> {p("Free to start", "শুরু করা বিনামূল্যে", "शुरुआत मुफ़्त")}</span>
              <span className="inline-flex items-center gap-1.5"><Globe2 className="h-3.5 w-3.5 text-cyan" /> বাংলা · हिंदी · English</span>
              <span className="inline-flex items-center gap-1.5"><Smartphone className="h-3.5 w-3.5 text-violet-300" /> {p("Works on any smartphone", "যেকোনো স্মার্টফোনে চলে", "किसी भी स्मार्टफ़ोन पर चलता है")}</span>
            </p>
          </div>

          {/* Hero visual: assistant preview + floating cards */}
          <div className="relative mx-auto w-full max-w-lg lg:max-w-none">
            <div className={cn(cardCls, "relative z-10 p-5 glow-blue")}>
              <div className="flex items-center gap-2.5 border-b border-white/8 pb-3">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand to-violet">
                  <Bot className="h-5 w-5 text-white" />
                </span>
                <div className="flex-1">
                  <p className="text-sm font-bold">{t("assistant_title")}</p>
                  <p className="text-[11px] text-emerald-300">● {p("Ready to help", "সাহায্য করতে তৈরি", "मदद के लिए तैयार")}</p>
                </div>
                <Badge tone="cyan">বাংলা · हिंदी · EN</Badge>
              </div>

              <div className="space-y-3 pt-4">
                <div className="ml-auto max-w-[85%] rounded-2xl rounded-tr-sm bg-brand/20 px-4 py-2.5 text-sm text-slate-100">
                  {p("How do I check if an SMS is a scam?", "একটি SMS প্রতারণা কি না কীভাবে বুঝব?", "कैसे पता करूँ कि SMS ठगी है या नहीं?")}
                </div>
                <div className="flex max-w-[92%] items-start gap-2.5">
                  <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-violet/25">
                    <Sparkles className="h-3.5 w-3.5 text-violet-200" />
                  </span>
                  <div className="rounded-2xl rounded-tl-sm border border-white/8 bg-white/[0.04] px-4 py-2.5 text-sm leading-relaxed text-slate-200">
                    {p(
                      "Paste the message in ScamLens. It checks OTP requests, fake domains, urgency and fee demands — without opening the link.",
                      "বার্তাটি স্ক্যামলেন্সে পেস্ট করুন। এটি লিংক না খুলেই ওটিপি চাওয়া, ভুয়া ডোমেন, তাড়া ও ফি দাবি যাচাই করে।",
                      "संदेश स्कैमलेंस में पेस्ट करें। यह लिंक खोले बिना OTP माँग, नक़ली डोमेन, जल्दबाज़ी और फ़ीस की जाँच करता है।"
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-1.5 border-t border-white/8 pt-4">
                {POPULAR.slice(0, 5).map((slug) => {
                  const m = MODULE_BY_SLUG[slug];
                  const Icon = m.icon;
                  return (
                    <Link
                      key={slug}
                      href={`/tools/${slug}/`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-[11px] text-slate-300 transition hover:border-brand/40 hover:text-white"
                    >
                      <Icon className="h-3.5 w-3.5" style={{ color: m.accent }} />
                      {m.name[L]}
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className="glass anim-float absolute -left-3 -top-5 z-20 hidden rounded-2xl px-3.5 py-2.5 sm:block">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold text-rose-200"><ShieldAlert className="h-3.5 w-3.5" /> {p("High risk", "উচ্চ ঝুঁকি", "ज़्यादा जोखिम")}</p>
              <p className="text-lg font-extrabold leading-tight">87<span className="text-xs font-medium text-muted">/100</span></p>
            </div>
            <div className="glass anim-float absolute -bottom-5 -right-2 z-20 hidden rounded-2xl px-3.5 py-2.5 sm:block" style={{ animationDelay: "1.4s" }}>
              <p className="flex items-center gap-1.5 text-[11px] font-semibold text-cyan-200"><Target className="h-3.5 w-3.5" /> {p("Goal progress", "লক্ষ্যের অগ্রগতি", "लक्ष्य प्रगति")}</p>
              <p className="text-lg font-extrabold leading-tight">72%</p>
            </div>
          </div>
        </div>
      </section>

      {/* ============================ POPULAR TOOLS =========================== */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHead eyebrow={p("Start here", "এখান থেকে শুরু", "यहाँ से शुरू करें")} title={t("sec_popular_title")} sub={t("sec_popular_sub")} />
          <Link href="/tools/" className="mb-8 inline-flex items-center gap-1.5 text-sm font-semibold text-cyan hover:underline">
            {t("nav_tools")} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {POPULAR.map((slug) => {
            const m = MODULE_BY_SLUG[slug];
            const Icon = m.icon;
            return (
              <Link key={slug} href={`/tools/${slug}/`} className={cn(cardCls, "group relative flex flex-col gap-3 overflow-hidden p-5 transition hover:-translate-y-0.5 hover:border-brand/40")}>
                <div className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full opacity-25 blur-2xl transition group-hover:opacity-40" style={{ backgroundColor: m.accent }} />
                <div className="flex items-center justify-between">
                  <span className="grid h-11 w-11 place-items-center rounded-2xl border border-white/10" style={{ backgroundColor: `${m.accent}1f` }}>
                    <Icon className="h-5 w-5" style={{ color: m.accent }} />
                  </span>
                  <Badge tone="slate">{CATEGORIES[m.category][L]}</Badge>
                </div>
                <div>
                  <h3 className="text-base font-bold">{m.name[L]}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{m.tagline[L]}</p>
                </div>
                <span className="mt-auto inline-flex items-center gap-1 text-xs font-semibold text-cyan">
                  {t("common_open")} <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ============================= ALL MODULES ============================ */}
      <section id="modules" className="border-y border-white/8 bg-[#0a0f1b]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <SectionHead center eyebrow="21 modules" title={t("sec_modules_title")} sub={t("sec_modules_sub")} />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {MODULES.map((m) => {
              const Icon = m.icon;
              return (
                <Link
                  key={m.slug}
                  href={`/tools/${m.slug}/`}
                  className={cn(cardCls, "group flex items-start gap-3 p-4 transition hover:-translate-y-0.5 hover:border-brand/40")}
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/10 text-[0px]" style={{ backgroundColor: `${m.accent}1f` }}>
                    <Icon className="h-5 w-5" style={{ color: m.accent }} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">{String(m.num).padStart(2, "0")} · {CATEGORIES[m.category][L]}</p>
                    <h3 className="mt-0.5 truncate text-sm font-bold text-ink group-hover:text-white">{m.name[L]}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-muted">{m.tagline[L]}</p>
                  </div>
                </Link>
              );
            })}
          </div>
          <div className="mt-8 text-center">
            <Link href="/tools/" className={btnPrimary}>
              <Search className="h-4 w-4" /> {t("cta_explore")}
            </Link>
          </div>
        </div>
      </section>

      {/* =============================== AI TOOLS ============================== */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <SectionHead eyebrow={p("AI tools", "এআই টুল", "एआई टूल")} title={t("sec_ai_title")} sub={t("sec_ai_sub")} />
            <ul className="space-y-3">
              {[t("sec_ai_b1"), t("sec_ai_b2"), t("sec_ai_b3"), t("sec_ai_b4")].map((b) => (
                <li key={b} className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-200">
                  <CheckCircle2 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-cyan" /> {b}
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <Link href="/assistant/" className={btnPrimary}><Bot className="h-4 w-4" /> {t("cta_assistant")}</Link>
              <Link href="/tools/scamlens/" className={btnGhost}><ShieldAlert className="h-4 w-4 text-rose-300" /> ScamLens</Link>
              <Link href="/tools/billbachao/" className={btnGhost}><Wallet className="h-4 w-4 text-violet-300" /> BillBachao</Link>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              { slug: "scamlens", stat: "87/100", label: p("High risk", "উচ্চ ঝুঁকি", "ज़्यादा जोखिम"), tone: "rose" as const },
              { slug: "billbachao", stat: "₹1,485.50", label: p("Bill total read", "পড়া বিলের মোট", "पढ़ा बिल कुल"), tone: "violet" as const },
              { slug: "dreammap", stat: "72%", label: p("Goal progress", "লক্ষ্যের অগ্রগতি", "लक्ष्य प्रगति"), tone: "cyan" as const },
              { slug: "clonecraft", stat: "5 min", label: p("Draft ready", "খসড়া তৈরি", "ड्राफ़्ट तैयार"), tone: "green" as const },
            ].map((x, i) => {
              const m = MODULE_BY_SLUG[x.slug];
              const Icon = m.icon;
              return (
                <Link key={x.slug} href={`/tools/${x.slug}/`} className={cn(cardCls, "p-5 transition hover:border-brand/40", i % 2 === 1 && "sm:mt-8")}>
                  <span className="grid h-10 w-10 place-items-center rounded-xl" style={{ backgroundColor: `${m.accent}1f` }}>
                    <Icon className="h-5 w-5" style={{ color: m.accent }} />
                  </span>
                  <p className="mt-4 text-2xl font-extrabold tracking-tight">{x.stat}</p>
                  <p className="mt-0.5 text-xs text-muted">{x.label}</p>
                  <p className="mt-3 text-xs font-semibold text-slate-200">{m.name[L]} →</p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ============================= OPPORTUNITIES =========================== */}
      <section className="border-y border-white/8 bg-[#0a0f1b]">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2">
          <div className="order-2 lg:order-1">
            <div className={cn(cardCls, "space-y-3 p-5")}>
              {[
                { icon: FileCheck, slug: "formrakshak", tint: "text-cyan" },
                { icon: Bell, slug: "formrakshak", tint: "text-amber-300" },
                { icon: Bot, slug: "bengalassist", tint: "text-violet-300" },
              ].map((x, i) => {
                const m = MODULE_BY_SLUG[x.slug];
                const Icon = x.icon;
                return (
                  <Link key={i} href={`/tools/${x.slug}/`} className="flex items-center gap-3 rounded-xl border border-white/8 bg-white/[0.03] px-4 py-3 transition hover:border-brand/40">
                    <Icon className={cn("h-5 w-5 shrink-0", x.tint)} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{m.name[L]}</p>
                      <p className="truncate text-[11px] text-muted">{m.tagline[L]}</p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-slate-500" />
                  </Link>
                );
              })}
              <div className="rounded-xl border border-dashed border-white/12 p-4 text-xs leading-relaxed text-slate-400">
                {p(
                  "Ask the assistant things like “What documents are needed for a scholarship?” or “How do I avoid photo mistakes in an application form?” — get a clear starting point, then confirm on the official portal.",
                  "সহায়ককে জিজ্ঞাসা করুন: “বৃত্তির জন্য কী কী নথি লাগে?” বা “আবেদনের ফর্মে ছবির ভুল এড়াব কীভাবে?” — শুরুর স্পষ্ট ধারণা পান, তারপর সরকারি পোর্টালে যাচাই করুন।",
                  "सहायक से पूछें: “छात्रवृत्ति के लिए कौन से दस्तावेज़ चाहिए?” या “फ़ॉर्म में फ़ोटो की गलती कैसे टालें?” — साफ़ शुरुआत पाएँ, फिर आधिकारिक पोर्टल पर पुष्टि करें।"
                )}
              </div>
            </div>
          </div>
          <div className="order-1 lg:order-2">
            <SectionHead eyebrow={p("Opportunities", "সুযোগ", "अवसर")} title={t("sec_opp_title")} sub={t("sec_opp_sub")} />
            <ul className="space-y-3">
              {[t("sec_opp_b1"), t("sec_opp_b2"), t("sec_opp_b3")].map((b) => (
                <li key={b} className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-200">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" /> {b}
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <Link href="/tools/bengalassist/" className={btnPrimary}><Bot className="h-4 w-4" /> {t("cta_assistant")}</Link>
              <Link href="/tools/formrakshak/" className={btnGhost}><FileCheck className="h-4 w-4 text-cyan" /> FormRakshak</Link>
            </div>
          </div>
        </div>
      </section>

      {/* ================================ LOCAL =============================== */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <SectionHead center eyebrow={p("Local life", "স্থানীয় জীবন", "स्थानीय जीवन")} title={t("sec_local_title")} sub={t("sec_local_sub")} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { slug: "achenaki", icon: MapPin, key: "sec_local_b1" },
            { slug: "needradar", icon: Search, key: "sec_local_b2" },
            { slug: "linefree", icon: Bell, key: "sec_local_b3" },
            { slug: "kachracash", icon: Sparkles, key: "sec_local_b4" },
          ].map((x) => {
            const m = MODULE_BY_SLUG[x.slug];
            const Icon = x.icon;
            return (
              <Link key={x.slug} href={`/tools/${x.slug}/`} className={cn(cardCls, "group flex flex-col gap-3 p-5 transition hover:-translate-y-0.5 hover:border-brand/40")}>
                <span className="grid h-11 w-11 place-items-center rounded-2xl border border-white/10" style={{ backgroundColor: `${m.accent}1f` }}>
                  <Icon className="h-5 w-5" style={{ color: m.accent }} />
                </span>
                <h3 className="text-sm font-bold leading-snug">{t(x.key as any)}</h3>
                <p className="text-xs leading-relaxed text-muted">{m.tagline[L]}</p>
                <span className="mt-auto inline-flex items-center gap-1 text-xs font-semibold text-cyan">{t("common_open")} <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" /></span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ============================== COMMUNITY ============================= */}
      <section className="border-y border-white/8 bg-[#0a0f1b]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <SectionHead center eyebrow={p("Community", "কমিউনিটি", "समुदाय")} title={t("sec_community_title")} sub={t("sec_community_sub")} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { slug: "skillswap", icon: HeartHandshake, key: "sec_community_b1" },
              { slug: "lostlink", icon: Search, key: "sec_community_b2" },
              { slug: "reverseworld", icon: Users, key: "sec_community_b3" },
              { slug: "thenandnow", icon: Star, key: "sec_community_b4" },
            ].map((x) => {
              const m = MODULE_BY_SLUG[x.slug];
              const Icon = x.icon;
              return (
                <Link key={x.slug} href={`/tools/${x.slug}/`} className={cn(cardCls, "group flex flex-col gap-3 p-5 transition hover:-translate-y-0.5 hover:border-brand/40")}>
                  <span className="grid h-11 w-11 place-items-center rounded-2xl border border-white/10" style={{ backgroundColor: `${m.accent}1f` }}>
                    <Icon className="h-5 w-5" style={{ color: m.accent }} />
                  </span>
                  <h3 className="text-sm font-bold leading-snug">{t(x.key as any)}</h3>
                  <p className="text-xs leading-relaxed text-muted">{m.tagline[L]}</p>
                  <span className="mt-auto inline-flex items-center gap-1 text-xs font-semibold text-cyan">{t("common_open")} <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" /></span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================================ TRUST =============================== */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <SectionHead eyebrow={p("Trust & safety", "বিশ্বাস ও নিরাপত্তা", "भरोसा और सुरक्षा")} title={t("sec_trust_title")} sub={t("sec_trust_sub")} />
            <ul className="space-y-3">
              {[t("sec_trust_b1"), t("sec_trust_b2"), t("sec_trust_b3"), t("sec_trust_b4")].map((b) => (
                <li key={b} className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-200">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" /> {b}
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <Link href="/tools/proofly/" className={btnGhost}><BadgeCheck className="h-4 w-4 text-violet-300" /> Proofly</Link>
              <Link href="/tools/scamlens/" className={btnGhost}><Lock className="h-4 w-4 text-cyan" /> ScamLens</Link>
              <Link href="/privacy/" className={btnGhost}>{t("footer_privacy")}</Link>
            </div>
          </div>
          <div className={cn(cardCls, "p-6")}>
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-emerald-400/10 text-emerald-300"><ShieldCheck className="h-6 w-6" /></span>
              <div>
                <p className="text-sm font-bold">{p("Safety checklist", "নিরাপত্তার তালিকা", "सुरक्षा सूची")}</p>
                <p className="text-[11px] text-muted">{p("Five rules that prevent most losses", "বেশিরভাগ ক্ষতি আটকায় পাঁচটি নিয়ম", "पाँच नियम जो ज़्यादातर नुक़सान रोकते हैं")}</p>
              </div>
            </div>
            <ol className="mt-4 space-y-2.5 text-sm text-slate-200">
              {[
                p("Never share OTP, UPI PIN, CVV or passwords — not even with “bank staff”.", "ওটিপি, ইউপিআই পিন, সিভিভি বা পাসওয়ার্ড কখনো দেবেন না — “ব্যাংক কর্মী”কেও নয়।", "OTP, UPI PIN, CVV या पासवर्ड कभी न दें — “बैंक कर्मचारी” को भी नहीं।"),
                p("Do not click unknown links; open the official app or type the website yourself.", "অজানা লিংকে ক্লিক করবেন না; অফিসিয়াল অ্যাপ খুলুন বা নিজে ওয়েবসাইটের ঠিকানা টাইপ করুন।", "अनजान लिंक पर क्लिक न करें; आधिकारिक ऐप खोलें या वेबसाइट का पता ख़ुद टाइप करें।"),
                p("No genuine job or scheme asks you to pay a “registration” or “processing” fee.", "কোনো আসল চাকরি বা প্রকল্প “রেজিস্ট্রেশন” বা “প্রসেসিং” ফি চায় না।", "कोई असली नौकरी या योजना “रजिस्ट्रेशन” या “प्रोसेसिंग” फ़ीस नहीं माँगती।"),
                p("Meet buyers and sellers in a public place; pay only after checking the item.", "ক্রেতা-বিক্রেতার সঙ্গে প্রকাশ্য জায়গায় দেখা করুন; জিনিস দেখে তবেই টাকা দিন।", "ख़रीदार-विक्रेता से सार्वजनिक जगह मिलें; चीज़ देखकर ही पैसे दें।"),
                p("If money is lost, call the bank's official helpline and report on cybercrime.gov.in or 1930.", "টাকা চলে গেলে ব্যাংকের অফিসিয়াল হেল্পলাইনে ফোন করুন ও cybercrime.gov.in বা ১৯৩০-এ জানান।", "पैसा चला जाए तो बैंक की आधिकारिक हेल्पलाइन पर कॉल करें और cybercrime.gov.in या 1930 पर रिपोर्ट करें।"),
              ].map((s, i) => (
                <li key={i} className="flex gap-2.5">
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-white/8 text-[11px] font-bold text-cyan">{i + 1}</span>
                  <span className="leading-relaxed">{s}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* ============================= HOW IT WORKS =========================== */}
      <section className="border-y border-white/8 bg-[#0a0f1b]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <SectionHead center eyebrow={p("Simple by design", "সহজ ডিজাইন", "आसान डिज़ाइन")} title={t("sec_how_title")} sub={t("sec_how_sub")} />
          <div className="grid gap-4 md:grid-cols-3">
            {[
              { n: "01", title: t("sec_how_s1"), desc: t("sec_how_s1d"), icon: Users },
              { n: "02", title: t("sec_how_s2"), desc: t("sec_how_s2d"), icon: Layers },
              { n: "03", title: t("sec_how_s3"), desc: t("sec_how_s3d"), icon: Zap },
            ].map((s) => (
              <div key={s.n} className={cn(cardCls, "relative overflow-hidden p-6")}>
                <span className="absolute right-4 top-3 text-4xl font-extrabold text-white/[0.06]">{s.n}</span>
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-brand/25 to-violet/25 text-cyan">
                  <s.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-base font-bold">{s.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================================ STATS ============================== */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <SectionHead center eyebrow={p("Honest numbers", "সৎ সংখ্যা", "ईमानदार आँकड़े")} title={t("sec_stats_title")} sub={t("sec_stats_sub")} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: t("stat_modules"), value: "21", icon: Layers, tint: "text-cyan" },
            { label: t("stat_langs"), value: "3", sub: "বাংলা · हिंदी · English", icon: Globe2, tint: "text-emerald-300" },
            { label: t("stat_price"), value: t("stat_price_v"), icon: Wallet, tint: "text-violet-300" },
            { label: t("stat_host"), value: "GitHub Pages", sub: "+ Supabase (optional)", icon: Github, tint: "text-blue-300" },
          ].map((s) => (
            <div key={s.label} className={cn(cardCls, "p-5 text-center")}>
              <s.icon className={cn("mx-auto h-5 w-5", s.tint)} />
              <p className="mt-3 text-2xl font-extrabold tracking-tight">{s.value}</p>
              {s.sub && <p className="mt-0.5 text-[11px] text-slate-400">{s.sub}</p>}
              <p className="mt-2 text-xs text-muted">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* =============================== FOUNDER ============================= */}
      <section className="border-y border-white/8 bg-[#0a0f1b]">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[minmax(0,340px)_1fr]">
          <FounderPortrait />
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-cyan">{t("sec_founder_title")}</span>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">{t("sec_founder_name")}</h2>
            <Badge tone="violet" className="mt-2">{t("sec_founder_role")}</Badge>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">{t("sec_founder_bio")}</p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <Link href="/about/" className={btnPrimary}>{t("sec_founder_cta")} <ArrowRight className="h-4 w-4" /></Link>
              <a href="https://github.com/royk6376-eng" target="_blank" rel="noopener noreferrer" className={btnGhost}>
                <Github className="h-4 w-4" /> GitHub
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ================================= FAQ =============================== */}
      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
        <SectionHead center eyebrow="FAQ" title={t("sec_faq_title")} />
        <div className="space-y-3">
          {FAQS.map((f, i) => {
            const open = openFaq === i;
            return (
              <div key={i} className={cn(cardCls, "overflow-hidden")}>
                <button
                  onClick={() => setOpenFaq(open ? null : i)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-ink"
                  aria-expanded={open}
                >
                  <span>{f.q[lang === "bn" ? 1 : lang === "hi" ? 2 : 0]}</span>
                  <ChevronDown className={cn("h-4 w-4 shrink-0 text-muted transition-transform", open && "rotate-180")} />
                </button>
                {open && (
                  <p className="border-t border-white/8 px-5 py-4 text-sm leading-relaxed text-muted">
                    {f.a[lang === "bn" ? 1 : lang === "hi" ? 2 : 0]}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* ============================== NEWSLETTER =========================== */}
      <section className="mx-auto max-w-7xl px-4 pb-4 sm:px-6">
        <div className={cn(cardCls, "relative overflow-hidden p-6 sm:p-8")}>
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-violet/25 blur-3xl" />
          <div className="relative grid items-center gap-6 md:grid-cols-2">
            <div>
              <h2 className="flex items-center gap-2 text-xl font-bold"><Mail className="h-5 w-5 text-cyan" /> {t("sec_news_title")}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">{t("sec_news_sub")}</p>
            </div>
            <div>
              {subscribed ? (
                <Notice tone="ok">{t("sec_news_done")}</Notice>
              ) : (
                <form onSubmit={subscribe} className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t("sec_news_placeholder")}
                    className={cn(inputCls, "flex-1")}
                    aria-label={t("sec_news_placeholder")}
                    required
                  />
                  <Button type="submit" className="shrink-0">{t("sec_news_btn")}</Button>
                </form>
              )}
              {newsErr && <p className="mt-2 text-xs text-rose-300">{newsErr}</p>}
            </div>
          </div>
        </div>
      </section>

      {/* ============================== FINAL CTA ============================ */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl border border-brand/25 bg-gradient-to-br from-brand/20 via-violet/15 to-cyan/10 p-8 text-center sm:p-12">
          <div className="pointer-events-none absolute inset-0 bg-grid opacity-40" />
          <div className="relative">
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{p("Your digital life, all in one place.", "আপনার ডিজিটাল জীবন, সব এক জায়গায়।", "आपकी डिजिटल ज़िंदगी, सब एक जगह।")}</h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-200/90">{t("hero_sub")}</p>
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href={primaryHref} className={btnPrimary}><Sparkles className="h-4 w-4" /> {user ? t("cta_dashboard") : t("cta_start")}</Link>
              <Link href="/tools/" className={btnGhost}><Layers className="h-4 w-4" /> {t("cta_explore")}</Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
