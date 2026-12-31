"use client";

import Link from "next/link";
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Globe2,
  HeartHandshake,
  Layers,
  Lock,
  Server,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Target,
} from "lucide-react";
import { CATEGORIES, MODULES, type Lang } from "@/lib/modules";
import { useI18n } from "@/lib/i18n";
import { Notice, PageHero, btnGhost, btnPrimary, cardCls } from "@/components/ui";
import { Github } from "@/components/GithubIcon";
import { cn } from "@/lib/utils";

const CAT_ORDER = ["assistant", "ai", "local", "community", "finance", "utility"] as const;

export default function AboutPage() {
  const { t, p, lang } = useI18n();
  const L: Lang = lang;

  const principles = [
    {
      icon: HeartHandshake,
      title: p("Free for everyone", "সবার জন্য বিনামূল্যে", "सबके लिए मुफ़्त"),
      body: p(
        "Every module is free. No subscriptions, no paid-only features, no hidden charges.",
        "প্রতিটি মডিউল বিনামূল্যে। কোনো সাবস্ক্রিপশন নেই, শুধু টাকা দিলে মেলে এমন ফিচার নেই, লুকানো খরচ নেই।",
        "हर मॉड्यूल मुफ़्त। कोई सदस्यता नहीं, केवल पैसे वाले फ़ीचर नहीं, कोई छिपा शुल्क नहीं।"
      ),
    },
    {
      icon: ShieldCheck,
      title: p("Honest labels", "সৎ লেবেল", "ईमानदार लेबल"),
      body: p(
        "AI answers are marked as estimates, Proofly is clearly a platform check, and wait times are labelled as estimates.",
        "এআই-এর উত্তর অনুমান হিসেবে চিহ্নিত, প্রুফলি স্পষ্টভাবে প্ল্যাটফর্মের যাচাই, আর অপেক্ষার সময়ও অনুমান বলে লেখা থাকে।",
        "एआई जवाब अनुमान के रूप में चिह्नित, प्रूफली स्पष्ट रूप से प्लेटफ़ॉर्म जाँच, और प्रतीक्षा समय भी अनुमान लिखा रहता है।"
      ),
    },
    {
      icon: Lock,
      title: p("Privacy first", "নিজস্বতা প্রথমে", "निजता पहले"),
      body: p(
        "No tracking scripts or ad networks. In demo mode your data never leaves your browser. With Supabase, Row Level Security protects your rows.",
        "কোনো ট্র্যাকিং স্ক্রিপ্ট বা বিজ্ঞাপন নেটওয়ার্ক নেই। ডেমো মোডে আপনার তথ্য ব্রাউজার ছেড়ে যায় না। Supabase-এ Row Level Security আপনার তথ্য রক্ষা করে।",
        "कोई ट्रैकिंग स्क्रिप्ट या विज्ञापन नेटवर्क नहीं। डेमो मोड में आपका डेटा ब्राउज़र नहीं छोड़ता। Supabase में Row Level Security आपकी पंक्तियाँ सुरक्षित रखती है।"
      ),
    },
    {
      icon: Smartphone,
      title: p("Works on any phone", "যেকোনো ফোনে চলে", "किसी भी फ़ोन पर चलता है"),
      body: p(
        "Mobile-first design, installable as a home-screen app, and key pages load offline after the first visit.",
        "মোবাইল-ফার্স্ট ডিজাইন, হোম স্ক্রিনে অ্যাপের মতো ইনস্টল করা যায়, আর প্রথমবার খোলার পর গুরুত্বপূর্ণ পেজ অফলাইনেও খোলে।",
        "मोबाइल-फ़र्स्ट डिज़ाइन, होम स्क्रीन पर ऐप की तरह इंस्टॉल, और पहली बार खोलने के बाद ज़रूरी पेज ऑफ़लाइन भी खुलते हैं।"
      ),
    },
    {
      icon: Globe2,
      title: p("Three languages", "তিনটি ভাষা", "तीन भाषाएँ"),
      body: p(
        "Bengali, Hindi and English across tool names, buttons, guidance and disclaimers.",
        "টুলের নাম, বোতাম, নির্দেশনা ও সতর্কবার্তায় বাংলা, হিন্দি ও ইংরেজি।",
        "टूल के नाम, बटन, मार्गदर्शन और चेतावनियों में बांग्ला, हिंदी और अंग्रेज़ी।"
      ),
    },
    {
      icon: Sparkles,
      title: p("Built in the open", "খোলা মাঠে তৈরি", "खुले में बना"),
      body: p(
        "Source code is public on GitHub. Hosted on GitHub Pages so the platform keeps working even when the developer's phone is off.",
        "সোর্স কোড গিটহাবে প্রকাশ্য। GitHub Pages-এ হোস্ট করা, তাই ডেভেলপারের ফোন বন্ধ থাকলেও প্ল্যাটফর্ম চলে।",
        "सोर्स कोड GitHub पर सार्वजनिक। GitHub Pages पर होस्ट, इसलिए डेवलपर का फ़ोन बंद होने पर भी प्लेटफ़ॉर्म चलता है।"
      ),
    },
  ];

  return (
    <div>
      <PageHero
        eyebrow={p("About", "পরিচিতি", "परिचय")}
        icon={Sparkles}
        title={t("about_title")}
        sub={t("about_sub")}
      >
        <div className="flex flex-wrap gap-2.5">
          <Link href="/tools/" className={btnPrimary}>
            <Layers className="h-4 w-4" /> {t("cta_explore")}
          </Link>
          <a href="https://github.com/royk6376-eng/krisnasproject" target="_blank" rel="noopener noreferrer" className={btnGhost}>
            <Github className="h-4 w-4" /> {p("View source", "সোর্স দেখুন", "सोर्स देखें")}
          </a>
        </div>
      </PageHero>

      <div className="mx-auto max-w-5xl space-y-12 px-4 py-12 sm:px-6">
        {/* story */}
        <section className="grid gap-6 md:grid-cols-2">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight">
              {p("Why BengalAssist exists", "বেঙ্গলঅ্যাসিস্ট কেন", "बेंगलअसिस्ट क्यों है")}
            </h2>
            <div className="mt-4 space-y-3.5 text-sm leading-relaxed text-slate-300">
              <p>
                {p(
                  "Everyday digital life in India is scattered across dozens of apps, PDFs, WhatsApp forwards and government portals. A student misses a scholarship deadline because a photo was 3 KB too big. A family loses money to an SMS scam. A small shop has no way to show a queue without customers standing in the sun.",
                  "ভারতে দৈনন্দিন ডিজিটাল জীবন ছড়িয়ে আছে ডজনখানেক অ্যাপ, পিডিএফ, হোয়াটসঅ্যাপ ফরোয়ার্ড ও সরকারি পোর্টালে। ছবি ৩ KB বড় হওয়ায় ছাত্রের বৃত্তির শেষ তারিখ হাতছাড়া হয়। SMS প্রতারণায় পরিবারের টাকা যায়। ছোট দোকানে গ্রাহক রোদে দাঁড়ানো ছাড়া লাইনের ব্যবস্থা নেই।",
                  "भारत में रोज़मर्रा की डिजिटल ज़िंदगी दर्जनों ऐप, PDF, WhatsApp फ़ॉरवर्ड और सरकारी पोर्टलों में बिखरी है। फ़ोटो 3 KB बड़ी होने से छात्र की छात्रवृत्ति की आख़िरी तारीख़ निकल जाती है। SMS ठगी में परिवार का पैसा चला जाता है। छोटी दुकान के पास धूप में ग्राहक खड़े कराए बिना कतार दिखाने का तरीक़ा नहीं।"
                )}
              </p>
              <p>
                {p(
                  "BengalAssist puts 21 practical tools behind one login, one design and one dashboard — starting with West Bengal and useful anywhere in India.",
                  "বেঙ্গলঅ্যাসিস্ট ২১টি কাজের টুল এক লগইন, এক ডিজাইন ও এক ড্যাশবোর্ডের পেছনে এনেছে — পশ্চিমবঙ্গ থেকে শুরু, ভারতের যেকোনো জায়গায় কাজে লাগে।",
                  "बेंगलअसिस्ट 21 काम के टूल एक लॉगिन, एक डिज़ाइन और एक डैशबोर्ड के पीछे लाता है — पश्चिम बंगाल से शुरुआत, भारत में कहीं भी उपयोगी।"
                )}
              </p>
              <p>
                {p(
                  "It is built and maintained by Krishna (royk6376-eng) as an open project. No company, no investors, no ads.",
                  "এটি কৃষ্ণ (royk6376-eng) একটি খোলা প্রকল্প হিসেবে তৈরি ও রক্ষণাবেক্ষণ করেন। কোনো কোম্পানি নেই, বিনিয়োগকারী নেই, বিজ্ঞাপন নেই।",
                  "इसे कृष्ण (royk6376-eng) एक खुले प्रोजेक्ट के रूप में बनाते और संभालते हैं। कोई कंपनी नहीं, निवेशक नहीं, विज्ञापन नहीं।"
                )}
              </p>
            </div>
          </div>

          <div className={cn(cardCls, "h-fit p-5")}>
            <h3 className="flex items-center gap-2 text-sm font-bold">
              <Target className="h-4 w-4 text-cyan" /> {p("What success looks like", "সফলতা কেমন দেখায়", "सफलता कैसी दिखती है")}
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-300">
              {[
                p("A form is accepted the first time because the photo and signature were checked.", "ছবি ও সই যাচাই করার ফলে ফর্ম প্রথমবারেই গৃহীত হয়।", "फ़ोटो और हस्ताक्षर जाँचने के कारण फ़ॉर्म पहली बार में स्वीकार हो।"),
                p("Someone spots a scam message before tapping the link.", "কেউ লিংকে ট্যাপ করার আগেই প্রতারণার বার্তা চিনে ফেলে।", "कोई लिंक दबाने से पहले ठगी का संदेश पहचान ले।"),
                p("A neighbour finds a fair-price repair or a skill exchange nearby.", "প্রতিবেশী কাছেই সঠিক দামের মেরামত বা দক্ষতা বিনিময় খুঁজে পান।", "पड़ोसी पास में सही दाम की मरम्मत या कौशल आदान-प्रदान खोज ले।"),
                p("An old table gets a second owner instead of going to a landfill.", "পুরোনো টেবিল আবর্জনায় যাওয়ার বদলে নতুন মালিক পায়।", "पुरानी मेज़ कचरे में जाने के बजाय नया मालिक पाए।"),
              ].map((x) => (
                <li key={x} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" /> {x}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* modules by category */}
        <section>
          <h2 className="text-2xl font-extrabold tracking-tight">{t("sec_modules_title")}</h2>
          <p className="mt-2 text-sm text-muted">{t("sec_modules_sub")}</p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CAT_ORDER.filter((c) => c in CATEGORIES).map((c) => {
              const list = MODULES.filter((m) => m.category === c);
              return (
                <div key={c} className={cn(cardCls, "p-5")}>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold">{CATEGORIES[c][L]}</h3>
                    <span className="rounded-full bg-white/8 px-2 py-0.5 text-[11px] font-semibold text-slate-300">{list.length}</span>
                  </div>
                  <ul className="mt-3 space-y-2">
                    {list.map((m) => {
                      const Icon = m.icon;
                      return (
                        <li key={m.slug}>
                          <Link href={`/tools/${m.slug}/`} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-slate-300 transition hover:bg-white/[0.04] hover:text-white">
                            <Icon className="h-3.5 w-3.5 shrink-0" style={{ color: m.accent }} />
                            <span className="truncate">{m.name[L]}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>

        {/* principles */}
        <section>
          <h2 className="text-2xl font-extrabold tracking-tight">
            {p("How we build", "আমরা যেভাবে বানাই", "हम कैसे बनाते हैं")}
          </h2>
          <p className="mt-2 text-sm text-muted">
            {p("Six rules that shape every module.", "ছয়টি নিয়ম প্রতিটি মডিউলকে গড়ে।", "छह नियम जो हर मॉड्यूल को आकार देते हैं।")}
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {principles.map((x) => (
              <div key={x.title} className={cn(cardCls, "p-5")}>
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-brand/25 to-violet/25 text-cyan">
                  <x.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-3.5 text-sm font-bold">{x.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-muted">{x.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* tech & status */}
        <section className="grid gap-5 md:grid-cols-2">
          <div className={cn(cardCls, "p-6")}>
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <Server className="h-5 w-5 text-violet-300" /> {p("Under the hood", "ভেতরের প্রযুক্তি", "अंदर की तकनीक")}
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-slate-300">
              {[
                p("Next.js static export + TypeScript + Tailwind CSS — fast, mobile-first pages.", "Next.js স্ট্যাটিক এক্সপোর্ট + TypeScript + Tailwind CSS — দ্রুত, মোবাইল-ফার্স্ট পেজ।", "Next.js स्टैटिक एक्सपोर्ट + TypeScript + Tailwind CSS — तेज़, मोबाइल-फ़र्स्ट पेज।"),
                p("Hosted free on GitHub Pages with a custom domain.", "কাস্টম ডোমেইনসহ GitHub Pages-এ বিনামূল্যে হোস্ট করা।", "कस्टम डोमेन के साथ GitHub Pages पर मुफ़्त होस्ट।"),
                p("Optional Supabase backend: Postgres database, authentication, Row Level Security and Edge Functions.", "ঐচ্ছিক Supabase ব্যাকএন্ড: Postgres ডেটাবেস, অথেন্টিকেশন, Row Level Security ও Edge Functions।", "वैकल्पिक Supabase बैकएंड: Postgres डेटाबेस, प्रमाणीकरण, Row Level Security और Edge Functions।"),
                p("ObjectIQ runs image recognition fully in the browser with TensorFlow.js.", "ObjectIQ ছবি চেনে সম্পূর্ণ ব্রাউজারেই, TensorFlow.js দিয়ে।", "ObjectIQ तस्वीर पहचान पूरी तरह ब्राउज़र में करता है, TensorFlow.js से।"),
                p("The AI assistant works with a Supabase Edge Function when connected, and falls back to a built-in offline helper.", "এআই সহায়ক যুক্ত থাকলে Supabase Edge Function ব্যবহার করে, না থাকলে বিল্ট-ইন অফলাইন সহায়কে চলে।", "एआई सहायक जुड़ने पर Supabase Edge Function इस्तेमाल करता है, नहीं तो बिल्ट-इन ऑफ़लाइन सहायक पर चलता है।"),
              ].map((x) => (
                <li key={x} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan" /> {x}
                </li>
              ))}
            </ul>
          </div>

          <div className={cn(cardCls, "p-6")}>
            <h2 className="text-lg font-bold">{p("Where the project is now", "প্রকল্প এখন কোথায়", "प्रोजेक्ट अभी कहाँ है")}</h2>
            <ol className="mt-4 space-y-4">
              {[
                {
                  tag: p("Live", "চালু", "लाइव"),
                  tone: "green" as const,
                  title: p("All 21 modules, demo mode", "২১টি মডিউল, ডেমো মোড", "सभी 21 मॉड्यूल, डेमो मोड"),
                  body: p("Every module works now. Without Supabase, accounts and posts stay in your browser's storage.", "সব মডিউল এখনই কাজ করে। Supabase ছাড়া অ্যাকাউন্ট ও পোস্ট আপনার ব্রাউজার স্টোরেজে থাকে।", "हर मॉड्यूल अभी काम करता है। Supabase के बिना खाते और पोस्ट आपके ब्राउज़र स्टोरेज में रहते हैं।"),
                },
                {
                  tag: p("Next", "পরবর্তী", "अगला"),
                  tone: "cyan" as const,
                  title: p("Shared backend switched on", "শেয়ার্ড ব্যাকএন্ড চালু", "साझा बैकएंड चालू"),
                  body: p("Connect the Supabase project so accounts, posts and verification work across devices for everyone.", "Supabase প্রজেক্ট যুক্ত করা, যাতে অ্যাকাউন্ট, পোস্ট ও যাচাই সবার সব ডিভাইসে কাজ করে।", "Supabase प्रोजेक्ट जोड़ना, ताकि खाते, पोस्ट और सत्यापन सबके सभी डिवाइस पर काम करें।"),
                },
                {
                  tag: p("Later", "পরে", "बाद में"),
                  tone: "slate" as const,
                  title: p("More local data and language polish", "আরও স্থানীয় তথ্য ও ভাষার পরিমার্জন", "और स्थानीय डेटा और भाषा की चमक"),
                  body: p("Curated scheme explainers, local service categories and reviewed translations.", "বাছাই করা প্রকল্পের ব্যাখ্যা, স্থানীয় সেবার ক্যাটাগরি ও যাচাই করা অনুবাদ।", "चुनी हुई योजनाओं की व्याख्या, स्थानीय सेवा श्रेणियाँ और जाँचे हुए अनुवाद।"),
                },
              ].map((s, i) => (
                <li key={s.tag} className="flex gap-3">
                  <span className={cn("mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-bold", i === 0 ? "bg-emerald-400/15 text-emerald-300" : i === 1 ? "bg-cyan-400/15 text-cyan-300" : "bg-white/8 text-slate-400")}>
                    {i + 1}
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold">{s.title}</h3>
                      <span className={cn("rounded-full border px-2 py-0.5 text-[10px] font-semibold", s.tone === "green" ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-200" : s.tone === "cyan" ? "border-cyan-400/25 bg-cyan-400/10 text-cyan-200" : "border-white/10 bg-white/5 text-slate-400")}>
                        {s.tag}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-muted">{s.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <Notice tone="warn">
          {p(
            "BengalAssist is a helper platform, not a government service, law firm, financial adviser or emergency service. Always confirm schemes, fees, deadlines and legal matters on official websites or with a qualified person.",
            "বেঙ্গলঅ্যাসিস্ট একটি সহায়ক প্ল্যাটফর্ম — সরকারি সেবা, আইনি পরামর্শদাতা, আর্থিক উপদেষ্টা বা জরুরি সেবা নয়। প্রকল্প, ফি, শেষ তারিখ ও আইনি বিষয় সর্বদা সরকারি ওয়েবসাইট বা যোগ্য ব্যক্তির সঙ্গে যাচাই করুন।",
            "बेंगलअसिस्ट एक सहायक प्लेटफ़ॉर्म है — सरकारी सेवा, कानूनी सलाहकार, वित्तीय सलाहकार या आपातकालीन सेवा नहीं। योजनाएँ, शुल्क, समय-सीमा और कानूनी मामले हमेशा आधिकारिक वेबसाइट या योग्य व्यक्ति से जाँचें।"
          )}
        </Notice>

        <div className="flex flex-col justify-center gap-3 text-center sm:flex-row">
          <Link href="/tools/" className={btnPrimary}>
            <Layers className="h-4 w-4" /> {t("cta_explore")}
          </Link>
          <Link href="/assistant/" className={btnGhost}>
            <Bot className="h-4 w-4" /> {t("cta_assistant")} <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
