"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  Bug,
  CheckCircle2,
  ExternalLink,
  FileQuestion,
  HelpCircle,
  LifeBuoy,
  MessageSquare,
  PhoneCall,
  ShieldAlert,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { Badge, Notice, PageHero, btnGhost, btnPrimary, cardCls } from "@/components/ui";
import { Github } from "@/components/GithubIcon";
import { cn } from "@/lib/utils";

const REPO_ISSUES = "https://github.com/royk6376-eng/krisnasproject/issues/new";
const REPO = "https://github.com/royk6376-eng/krisnasproject";
const PROFILE = "https://github.com/royk6376-eng";

export default function ContactPage() {
  const { t, p } = useI18n();

  const cards = [
    {
      icon: Bug,
      title: p("Report a bug", "বাগ জানান", "बग की रिपोर्ट करें"),
      body: p(
        "Something broken or showing the wrong text? Open a GitHub issue with the page name, what you expected and what happened.",
        "কিছু ভাঙা বা ভুল লেখা দেখাচ্ছে? পেজের নাম, কী আশা করেছিলেন আর কী হয়েছে লিখে GitHub ইস্যু খুলুন।",
        "कुछ टूटा है या ग़लत टेक्स्ट दिख रहा है? पेज का नाम, क्या उम्मीद थी और क्या हुआ — लिखकर GitHub इशू खोलें।"
      ),
      href: `${REPO_ISSUES}?title=${encodeURIComponent("[Bug] ")}&body=${encodeURIComponent("Page:\nWhat I expected:\nWhat happened:\nDevice/browser:\n")}`,
      cta: p("Open a bug issue", "বাগের ইস্যু খুলুন", "बग इशू खोलें"),
      tone: "rose" as const,
    },
    {
      icon: MessageSquare,
      title: p("Request a feature or new module idea", "ফিচার বা নতুন মডিউলের প্রস্তাব", "सुविधा या नए मॉड्यूल का सुझाव"),
      body: p(
        "Have an idea that would help your town, shop or studies? Describe the problem it solves and who it helps.",
        "আপনার শহর, দোকান বা পড়াশোনায় সাহায্য করে এমন কিছু ভাবছেন? এটি কোন সমস্যার সমাধান করে ও কাকে সাহায্য করে লিখুন।",
        "आपके शहर, दुकान या पढ़ाई में मदद करने वाला विचार है? यह कौन सी समस्या हल करता है और किसकी मदद करता है, लिखें।"
      ),
      href: `${REPO_ISSUES}?title=${encodeURIComponent("[Idea] ")}&body=${encodeURIComponent("Problem:\nWho it helps:\nHow it could work:\n")}`,
      cta: p("Share an idea", "প্রস্তাব জানান", "सुझाव साझा करें"),
      tone: "cyan" as const,
    },
    {
      icon: ShieldAlert,
      title: p("Report abuse or a security problem", "অপব্যবহার বা নিরাপত্তা সমস্যা জানান", "दुरुपयोग या सुरक्षा समस्या की रिपोर्ट"),
      body: p(
        "Found a scam post, leaked personal data, or a vulnerability? Report it with private details: the link/module and a short description. Do not include passwords or OTPs.",
        "প্রতারণার পোস্ট, ফাঁস হওয়া ব্যক্তিগত তথ্য বা নিরাপত্তা দুর্বলতা পেয়েছেন? লিংক/মডিউল ও সংক্ষিপ্ত বিবরণ দিয়ে জানান। পাসওয়ার্ড বা ওটিপি লিখবেন না।",
        "ठगी की पोस्ट, उजागर निजी डेटा या सुरक्षा कमी मिली? लिंक/मॉड्यूल और छोटा विवरण देकर रिपोर्ट करें। पासवर्ड या OTP न लिखें।"
      ),
      href: `${REPO_ISSUES}?title=${encodeURIComponent("[Abuse/Security] ")}&body=${encodeURIComponent("Module/link:\nWhat is wrong:\n(Do not include passwords, OTP or private documents.)\n")}`,
      cta: p("Report a problem", "সমস্যা জানান", "समस्या रिपोर्ट करें"),
      tone: "amber" as const,
    },
    {
      icon: HelpCircle,
      title: p("Ask about the project", "প্রকল্প সম্পর্কে জিজ্ঞাসা", "प्रोजेक्ट के बारे में पूछें"),
      body: p(
        "Questions about hosting, the open-source code, Supabase setup or how a module works? Start a GitHub discussion or issue.",
        "হোস্টিং, ওপেন-সোর্স কোড, Supabase সেটআপ বা কোনো মডিউল কীভাবে কাজ করে? GitHub আলোচনা বা ইস্যু শুরু করুন।",
        "होस्टिंग, ओपन-सोर्स कोड, Supabase सेटअप या कोई मॉड्यूल कैसे काम करता है? GitHub चर्चा या इशू शुरू करें।"
      ),
      href: `${REPO}/issues`,
      cta: p("Visit the issue tracker", "ইস্যু ট্র্যাকারে যান", "इशू ट्रैकर पर जाएँ"),
      tone: "violet" as const,
    },
  ];

  return (
    <div>
      <PageHero
        eyebrow={p("Support", "সহায়তা", "सहायता")}
        icon={LifeBuoy}
        title={t("legal_contact_title")}
        sub={p(
          "BengalAssist is a small open-source project. GitHub is the fastest and most reliable way to reach the maintainer.",
          "বেঙ্গলঅ্যাসিস্ট একটি ছোট ওপেন-সোর্স প্রকল্প। রক্ষণাবেক্ষকের কাছে পৌঁছানোর দ্রুততম ও নির্ভরযোগ্য উপায় GitHub।",
          "बेंगलअसिस्ट एक छोटा ओपन-सोर्स प्रोजेक्ट है। संचालक तक पहुँचने का सबसे तेज़ और भरोसेमंद तरीक़ा GitHub है।"
        )}
      />

      <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6">
        <Notice tone="warn" className="flex items-start gap-2.5">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="space-y-1.5">
            <p className="font-semibold">
              {p("This is not an emergency or banking support channel.", "এটি জরুরি বা ব্যাংকিং সহায়তার মাধ্যম নয়।", "यह आपातकालीन या बैंकिंग सहायता चैनल नहीं है।")}
            </p>
            <p>
              {p(
                "For money lost in fraud, call your bank's official number and the national cyber-fraud helpline 1930, or report at cybercrime.gov.in. For any emergency, call 112. BengalAssist cannot freeze accounts, recover money or file complaints.",
                "প্রতারণায় টাকা হারালে ব্যাংকের অফিসিয়াল নম্বরে ও জাতীয় সাইবার-প্রতারণা হেল্পলাইন ১৯৩০-এ ফোন করুন, অথবা cybercrime.gov.in-এ জানান। যেকোনো জরুরি অবস্থায় ১১২-এ ফোন করুন। বেঙ্গলঅ্যাসিস্ট অ্যাকাউন্ট আটকানো, টাকা ফেরানো বা অভিযোগ দায়ের করতে পারে না।",
                "ठगी में पैसा गँवाने पर बैंक के आधिकारिक नंबर और राष्ट्रीय साइबर-ठगी हेल्पलाइन 1930 पर कॉल करें, या cybercrime.gov.in पर रिपोर्ट करें। किसी आपात स्थिति में 112 पर कॉल करें। बेंगलअसिस्ट खाते रोकना, पैसा वापस दिलाना या शिकायत दर्ज करना नहीं कर सकता।"
              )}
            </p>
          </div>
        </Notice>

        <div className="grid gap-4 sm:grid-cols-2">
          {cards.map((c) => (
            <div key={c.title} className={cn(cardCls, "flex flex-col p-5")}>
              <div className="flex items-center justify-between gap-2">
                <span
                  className={cn(
                    "grid h-11 w-11 place-items-center rounded-2xl border",
                    c.tone === "rose" && "border-rose-400/25 bg-rose-400/10 text-rose-200",
                    c.tone === "cyan" && "border-cyan-400/25 bg-cyan-400/10 text-cyan-200",
                    c.tone === "amber" && "border-amber-400/25 bg-amber-400/10 text-amber-200",
                    c.tone === "violet" && "border-violet-400/25 bg-violet-400/10 text-violet-200"
                  )}
                >
                  <c.icon className="h-5 w-5" />
                </span>
                <Badge tone="slate">GitHub</Badge>
              </div>
              <h2 className="mt-3.5 text-base font-bold">{c.title}</h2>
              <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted">{c.body}</p>
              <a
                href={c.href}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(btnGhost, "mt-4 self-start text-xs")}
              >
                {c.cta} <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          ))}
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <section className={cn(cardCls, "p-6")}>
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <Github className="h-5 w-5 text-slate-300" /> {p("Project links", "প্রকল্পের লিংক", "प्रोजेक्ट लिंक")}
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <a href={REPO} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-cyan hover:underline">
                  <Github className="h-4 w-4" /> github.com/royk6376-eng/krisnasproject
                </a>
              </li>
              <li>
                <a href={PROFILE} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-cyan hover:underline">
                  <Github className="h-4 w-4" /> github.com/royk6376-eng
                </a>
              </li>
              <li>
                <Link href="/about/" className="inline-flex items-center gap-2 text-cyan hover:underline">
                  <FileQuestion className="h-4 w-4" /> {t("about_title")} + FAQ
                </Link>
              </li>
              <li>
                <Link href="/assistant/" className="inline-flex items-center gap-2 text-cyan hover:underline">
                  <Bot className="h-4 w-4" /> {t("nav_assistant")}
                </Link>
              </li>
            </ul>
            <p className="mt-4 text-xs leading-relaxed text-slate-500">
              {p(
                "There is no dedicated phone or email helpdesk yet. GitHub issues keep questions, answers and fixes public so everyone can benefit.",
                "এখনো আলাদা ফোন বা ইমেইল হেল্পডেস্ক নেই। GitHub ইস্যুতে প্রশ্ন, উত্তর ও সমাধান প্রকাশ্যে থাকে, তাই সবাই উপকৃত হয়।",
                "अभी अलग फ़ोन या ईमेल हेल्पडेस्क नहीं है। GitHub इशू में सवाल, जवाब और समाधान सार्वजनिक रहते हैं, ताकि सबका फ़ायदा हो।"
              )}
            </p>
          </section>

          <section className={cn(cardCls, "p-6")}>
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <PhoneCall className="h-5 w-5 text-emerald-300" /> {p("Before you write", "লেখার আগে", "लिखने से पहले")}
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
              {[
                p("Check whether you are in demo mode: the amber bar under the header means data is stored only in this browser.", "দেখুন আপনি ডেমো মোডে আছেন কি না: হেডারের নিচের হলুদ বার মানে তথ্য শুধু এই ব্রাউজারে থাকে।", "देखें आप डेमो मोड में हैं या नहीं: हेडर के नीचे की पीली पट्टी का मतलब डेटा केवल इसी ब्राउज़र में है।"),
                p("For scheme, fee or deadline questions, attach the official notification link — it makes answers accurate.", "প্রকল্প, ফি বা শেষ তারিখের প্রশ্নে অফিসিয়াল নোটিফিকেশনের লিংক দিন — এতে উত্তর নির্ভুল হয়।", "योजना, शुल्क या समय-সীমा के सवाल में आधिकारिक नोटिफ़िकेशन का लिंक जोड़ें — इससे जवाब सटीक होते हैं।"),
                p("Never paste OTP, passwords, card or Aadhaar numbers into an issue.", "ইস্যুতে কখনো ওটিপি, পাসওয়ার্ড, কার্ড বা আধার নম্বর লিখবেন না।", "इशू में कभी OTP, पासवर्ड, कार्ड या आधार नंबर न लिखें।"),
                p("Include your phone model and browser (e.g. Chrome on Android 14) for display bugs.", "ডিসপ্লে সমস্যার জন্য ফোনের মডেল ও ব্রাউজার লিখুন (যেমন Android 14-এ Chrome)।", "डिस्प्ले समस्याओं के लिए फ़ोन मॉडल और ब्राउज़र लिखें (जैसे Android 14 पर Chrome)।"),
              ].map((x) => (
                <li key={x} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" /> {x}
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/tools/" className={btnPrimary}>
            {t("cta_explore")} <ArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/about/" className={btnGhost}>
            {t("about_title")}
          </Link>
        </div>
      </div>
    </div>
  );
}
