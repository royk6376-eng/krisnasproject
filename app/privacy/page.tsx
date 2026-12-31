"use client";

import Link from "next/link";
import { Lock, ShieldCheck } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { Notice, PageHero, cardCls } from "@/components/ui";
import { cn } from "@/lib/utils";

export default function PrivacyPage() {
  const { t, p } = useI18n();

  const sections: Array<{ title: string; body: string[]; list?: string[] }> = [
    {
      title: p("1. The short version", "১. সংক্ষিপ্ত কথা", "1. छोटी बात"),
      body: [
        p(
          "BengalAssist has no advertising, no tracking scripts and no data selling. When Supabase is not connected (“demo mode”), everything you create is stored only in this browser on this device. When Supabase is connected, your account and content are stored in the project's Supabase database so they work across devices.",
          "বেঙ্গলঅ্যাসিস্টে বিজ্ঞাপন নেই, ট্র্যাকিং স্ক্রিপ্ট নেই, তথ্য বিক্রি নেই। Supabase যুক্ত না থাকলে (“ডেমো মোড”) আপনার তৈরি সবকিছু শুধু এই ডিভাইসের এই ব্রাউজারে থাকে। Supabase যুক্ত হলে অ্যাকাউন্ট ও কনটেন্ট প্রজেক্টের Supabase ডেটাবেসে থাকে, যাতে সব ডিভাইসে কাজ করে।",
          "बेंगलअसिस्ट में विज्ञापन नहीं, ट्रैकिंग स्क्रिप्ट नहीं, डेटा की बिक्री नहीं। Supabase न जुड़ा हो (“डेमो मोड”) तो आपकी बनाई हर चीज़ केवल इसी डिवाइस के इसी ब्राउज़र में रहती है। Supabase जुड़ने पर खाता और कंटेंट प्रोजेक्ट के Supabase डेटाबेस में रहते हैं, ताकि सभी डिवाइस पर काम करें।"
        ),
      ],
    },
    {
      title: p("2. What we store", "২. আমরা কী সংরক্ষণ করি", "2. हम क्या संग्रहीत करते हैं"),
      body: [p("Only what is needed for the features you use:", "আপনি যে ফিচার ব্যবহার করেন তার জন্য যতটুকু দরকার শুধু তাই:", "आप जो सुविधाएँ उपयोग करते हैं, उनके लिए जितना ज़रूरी है केवल उतना:")],
      list: [
        p("Account: display name, email address and password (handled by Supabase Auth — we never see your plain password).", "অ্যাকাউন্ট: দেখানোর নাম, ইমেইল ঠিকানা ও পাসওয়ার্ড (Supabase Auth সামলায় — আপনার আসল পাসওয়ার্ড আমরা দেখি না)।", "खाता: दिखाने का नाम, ईमेल पता और पासवर्ड (Supabase Auth संभालता है — आपका असली पासवर्ड हम नहीं देखते)।"),
        p("Content you post: titles, descriptions, categories, locations, status and module-specific details (such as queue tokens, checklist steps, or dream milestones).", "আপনি যা পোস্ট করেন: শিরোনাম, বিবরণ, ক্যাটাগরি, জায়গা, অবস্থা এবং মডিউল-নির্দিষ্ট তথ্য (যেমন লাইনের টোকেন, চেকলিস্টের ধাপ বা স্বপ্নের মাইলফলক)।", "आप जो पोस्ट करते हैं: शीर्षक, विवरण, श्रेणी, स्थान, स्थिति और मॉड्यूल-विशिष्ट जानकारी (जैसे कतार टोकन, चेकलिस्ट कदम या सपने के पड़ाव)।"),
        p("Bookmarks, notifications, contact requests, votes, your profile bio and a short activity log shown on your dashboard.", "বুকমার্ক, নোটিফিকেশন, যোগাযোগের অনুরোধ, ভোট, প্রোফাইল পরিচয় ও ড্যাশবোর্ডে দেখানো সংক্ষিপ্ত কাজের ইতিহাস।", "बुकमार्क, सूचनाएँ, संपर्क अनुरोध, वोट, प्रोफ़ाइल परिचय और डैशबोर्ड पर दिखने वाला संक्षिप्त गतिविधि लॉग।"),
        p("Language choice and newsletter email (if you type one) are saved in this browser only. The newsletter form currently does not send your email anywhere.", "ভাষার পছন্দ ও নিউজলেটার ইমেইল (যদি লেখেন) শুধু এই ব্রাউজারে সেভ হয়। নিউজলেটার ফর্ম এখন আপনার ইমেইল কোথাও পাঠায় না।", "भाषा का चुनाव और न्यूज़लेटर ईमेल (अगर लिखें) केवल इसी ब्राउज़र में सेव होते हैं। न्यूज़लेटर फ़ॉर्म अभी आपका ईमेल कहीं नहीं भेजता।"),
      ],
    },
    {
      title: p("3. What we never ask for", "৩. যা আমরা কখনো চাই না", "3. जो हम कभी नहीं माँगते"),
      body: [
        p(
          "BengalAssist will never ask for your OTP, UPI PIN, CVV, debit/credit card number, net-banking password, Aadhaar number or PAN. Do not type them into any field, post, chat, form checklist or TimeCapsule letter. Proofly requests are reviewed without identity numbers.",
          "বেঙ্গলঅ্যাসিস্ট কখনো আপনার ওটিপি, ইউপিআই পিন, সিভিভি, ডেবিট/ক্রেডিট কার্ড নম্বর, নেট-ব্যাংকিং পাসওয়ার্ড, আধার নম্বর বা প্যান চাইবে না। কোনো ঘর, পোস্ট, চ্যাট, ফর্ম চেকলিস্ট বা টাইমক্যাপসুল চিঠিতে সেগুলো লিখবেন না। প্রুফলির অনুরোধ পরিচয়পত্রের নম্বর ছাড়াই দেখা হয়।",
          "बेंगलअसिस्ट कभी आपका OTP, UPI PIN, CVV, डेबिट/क्रेडिट कार्ड नंबर, नेट-बैंकिंग पासवर्ड, आधार नंबर या PAN नहीं माँगेगा। उन्हें किसी खाने, पोस्ट, चैट, फ़ॉर्म चेकलिस्ट या टाइमकैप्सूल पत्र में न लिखें। प्रूफली अनुरोध पहचान नंबरों के बिना देखे जाते हैं।"
        ),
      ],
    },
    {
      title: p("4. Photos and files", "৪. ছবি ও ফাইল", "4. तस्वीरें और फ़ाइलें"),
      body: [
        p(
          "FormRakshak image checks run entirely in your browser using the canvas API — the photo or signature is never uploaded. ObjectIQ loads a public image-recognition model from a CDN and also processes your selected image locally; the image itself is not sent to our servers. Some modules let you attach a small photo to a post; that image becomes part of the public post, so do not attach ID cards, bank papers or private photos.",
          "ফর্মরক্ষকের ছবি যাচাই সম্পূর্ণ আপনার ব্রাউজারে canvas API দিয়ে চলে — ছবি বা সই কোথাও আপলোড হয় না। ObjectIQ একটি প্রকাশ্য ইমেজ-রিকগনিশন মডেল CDN থেকে লোড করে এবং আপনার বেছে নেওয়া ছবিও স্থানীয়ভাবে প্রসেস করে; ছবিটি আমাদের সার্ভারে যায় না। কিছু মডিউলে পোস্টের সঙ্গে ছোট ছবি দেওয়া যায়; সেটি প্রকাশ্য পোস্টের অংশ হয়ে যায়, তাই পরিচয়পত্র, ব্যাংকের কাগজ বা ব্যক্তিগত ছবি দেবেন না।",
          "फ़ॉर्मरक्षक की तस्वीर जाँच पूरी तरह आपके ब्राउज़र में canvas API से चलती है — तस्वीर या हस्ताक्षर कहीं अपलोड नहीं होते। ObjectIQ एक सार्वजनिक इमेज-पहचान मॉडल CDN से लोड करता है और आपकी चुनी तस्वीर भी स्थानीय रूप से प्रोसेस करता है; तस्वीर हमारे सर्वर पर नहीं जाती। कुछ मॉड्यूल में पोस्ट के साथ छोटी तस्वीर जोड़ी जा सकती है; वह सार्वजनिक पोस्ट का हिस्सा बन जाती है, इसलिए पहचान पत्र, बैंक कागज़ या निजी तस्वीरें न जोड़ें।"
        ),
      ],
    },
    {
      title: p("5. Cookies and local storage", "৫. কুকি ও লোকাল স্টোরেজ", "5. कुकी और लोकल स्टोरेज"),
      body: [
        p(
          "We do not use advertising or analytics cookies. The app stores a small number of preferences and (in demo mode) your data in localStorage, including: language, your demo account list and session, items, bookmarks, notifications and activity. Clearing site data in your browser deletes all of it in demo mode.",
          "আমরা বিজ্ঞাপন বা অ্যানালিটিক্স কুকি ব্যবহার করি না। অ্যাপটি অল্প কিছু পছন্দ এবং (ডেমো মোডে) আপনার তথ্য localStorage-এ রাখে: ভাষা, ডেমো অ্যাকাউন্টের তালিকা ও সেশন, আইটেম, বুকমার্ক, নোটিফিকেশন ও অ্যাক্টিভিটি। ব্রাউজারে সাইট ডেটা মুছলে ডেমো মোডের সবকিছু মুছে যায়।",
          "हम विज्ञापन या एनालिटिक्स कुकी इस्तेमाल नहीं करते। ऐप कुछ चुनाव और (डेमो मोड में) आपका डेटा localStorage में रखता है: भाषा, डेमो खातों की सूची व सत्र, आइटम, बुकमार्क, सूचनाएँ और गतिविधि। ब्राउज़र में साइट डेटा साफ़ करने पर डेमो मोड का सब कुछ मिट जाता है।"
        ),
      ],
    },
    {
      title: p("6. Who processes data", "৬. কারা তথ্য প্রক্রিয়া করে", "6. डेटा कौन प्रोसेस करता है"),
      body: [p("Depending on which parts are switched on, these services may be involved:", "কোন অংশ চালু আছে তার উপর নির্ভর করে এই সেবাগুলো জড়িত থাকতে পারে:", "कौन से हिस्से चालू हैं उसके अनुसार ये सेवाएँ शामिल हो सकती हैं:")],
      list: [
        p("GitHub Pages — serves the static website files and logs standard web server requests (such as IP address and browser) under GitHub's privacy statement.", "GitHub Pages — স্ট্যাটিক ওয়েবসাইট ফাইল পরিবেশন করে এবং GitHub-এর গোপনীয়তা নীতির অধীনে সাধারণ ওয়েব সার্ভার অনুরোধ (যেমন আইপি ঠিকানা ও ব্রাউজার) লগ করে।", "GitHub Pages — स्टैटिक वेबसाइट फ़ाइलें परोसता है और GitHub की गोपनीयता नीति के तहत सामान्य वेब सर्वर अनुरोध (जैसे IP पता व ब्राउज़र) लॉग करता है।"),
        p("Supabase (when connected) — stores accounts, content, bookmarks, notifications and votes in the project database, with Row Level Security.", "Supabase (যুক্ত হলে) — অ্যাকাউন্ট, কনটেন্ট, বুকমার্ক, নোটিফিকেশন ও ভোট Row Level Security-সহ প্রজেক্ট ডেটাবেসে রাখে।", "Supabase (जुड़ने पर) — खाते, कंटेंट, बुकमार्क, सूचनाएँ और वोट Row Level Security के साथ प्रोजेक्ट डेटाबेस में रखता है।"),
        p("AI provider (only if the project owner configures the AI Edge Function) — receives the text of your assistant question to create a reply. Never include personal or financial secrets in questions.", "এআই প্রদানকারী (শুধু যদি প্রকল্পের মালিক এআই Edge Function চালু করেন) — উত্তর বানাতে আপনার সহায়ক প্রশ্নের লেখা পায়। প্রশ্নে কখনো ব্যক্তিগত বা আর্থিক গোপন তথ্য দেবেন না।", "एआई प्रदाता (केवल अगर प्रोजेक्ट मालिक एआई Edge Function सेट करे) — जवाब बनाने के लिए आपके सहायक सवाल का टेक्स्ट पाता है। सवालों में कभी निजी या वित्तीय राज़ न डालें।"),
        p("External links (official portals, GitHub, cybercrime.gov.in) have their own privacy policies once you leave BengalAssist.", "বাহ্যিক লিংক (সরকারি পোর্টাল, GitHub, cybercrime.gov.in) থেকে বেরিয়ে গেলে তাদের নিজস্ব গোপনীয়তা নীতি প্রযোজ্য।", "बाहरी लिंक (आधिकारिक पोर्टल, GitHub, cybercrime.gov.in) पर जाने के बाद उनकी अपनी गोपनीयता नीति लागू होती है।"),
      ],
    },
    {
      title: p("7. Visibility of what you post", "৭. আপনার পোস্টের প্রকাশ্যতা", "7. आपकी पोस्ट की दृश्यता"),
      body: [
        p(
          "Items you create in SkillSwap, LostLink, NeedRadar, KachraCash, AcheNaki, ReverseWorld, LineFree, Proofly requests, DreamMap public content (if any) and other boards are visible to other users of the platform — treat them as public. Contact details are not shown publicly by default; a contact request notifies the owner. When Supabase is connected, the database enforces who can edit or delete each row.",
          "SkillSwap, LostLink, NeedRadar, KachraCash, AcheNaki, ReverseWorld, LineFree, Proofly অনুরোধ, DreamMap-এর প্রকাশ্য কনটেন্ট (যদি থাকে) ও অন্য বোর্ডে তৈরি করা আইটেম প্ল্যাটফর্মের অন্য ব্যবহারকারীরা দেখতে পান — সেগুলো প্রকাশ্য ভাবুন। যোগাযোগের তথ্য ডিফল্টে প্রকাশ্যে দেখানো হয় না; যোগাযোগের অনুরোধ মালিককে জানায়। Supabase যুক্ত হলে ডেটাবেস নিয়ন্ত্রণ করে কে কোন সারি সম্পাদনা বা মুছতে পারবে।",
          "SkillSwap, LostLink, NeedRadar, KachraCash, AcheNaki, ReverseWorld, LineFree, Proofly अनुरोध, DreamMap का सार्वजनिक कंटेंट (यदि हो) और अन्य बोर्ड की आइटम प्लेटफ़ॉर्म के दूसरे उपयोगकर्ता देख सकते हैं — उन्हें सार्वजनिक मानें। संपर्क जानकारी डिफ़ॉल्ट रूप से सार्वजनिक नहीं दिखती; संपर्क अनुरोध मालिक को सूचित करता है। Supabase जुड़ने पर डेटाबेस तय करता है कौन कौन सी पंक्ति बदल या हटा सकता है।"
        ),
      ],
    },
    {
      title: p("8. Your choices and deletion", "৮. আপনার পছন্দ ও মুছে ফেলা", "8. आपके विकल्प और हटाना"),
      body: [
        p(
          "You can delete your own entries from the module or from Dashboard → My posts, remove bookmarks, and in demo mode clear all data by clearing this site's browser storage. To request deletion of your Supabase account and rows, open an issue at github.com/royk6376-eng/krisnasproject with the email you used (never send your password). We aim to act on such requests within a reasonable time.",
          "মডিউল বা ড্যাশবোর্ড → আমার পোস্ট থেকে নিজের এন্ট্রি মুছতে পারেন, বুকমার্ক সরাতে পারেন, আর ডেমো মোডে ব্রাউজার স্টোরেজ মুছলে সব ডেটা মুছে যায়। Supabase অ্যাকাউন্ট ও সারি মুছতে চাইলে যে ইমেইল ব্যবহার করেছিলেন তা লিখে github.com/royk6376-eng/krisnasproject-এ একটি ইস্যু খুলুন (পাসওয়ার্ড কখনো পাঠাবেন না)। যুক্তিসঙ্গত সময়ের মধ্যে অনুরোধ নিষ্পত্তির চেষ্টা করি।",
          "आप अपनी एंट्री मॉड्यूल या डैशबोर्ड → मेरी पोस्ट से हटा सकते हैं, बुकमार्क हटा सकते हैं, और डेमो मोड में ब्राउज़र स्टोरेज साफ़ करने पर सारा डेटा मिट जाता है। Supabase खाता और पंक्तियाँ हटाने का अनुरोध करने के लिए जिस ईमेल का उपयोग किया था उसे लिखकर github.com/royk6376-eng/krisnasproject पर इशू खोलें (पासवर्ड कभी न भेजें)। उचित समय में अनुरोध निपटाने का प्रयास करते हैं।"
        ),
      ],
    },
    {
      title: p("9. Children and safety", "৯. শিশু ও নিরাপত্তা", "9. बच्चे और सुरक्षा"),
      body: [
        p(
          "The platform is intended for people aged 13 and above; if you are under 18, use it with a parent or guardian's guidance, especially for meetings with strangers from SkillSwap or marketplaces. Meet in public places. Central and state cybercrime helplines: dial 1930 for financial fraud or 112 for emergencies; report online at cybercrime.gov.in.",
          "প্ল্যাটফর্মটি ১৩ বছর ও তার উপরের বয়সীদের জন্য; ১৮-এর কম হলে অভিভাবকের পরামর্শে ব্যবহার করুন, বিশেষত SkillSwap বা মার্কেটপ্লেসের অপরিচিত মানুষের সঙ্গে দেখা করার সময়। প্রকাশ্য জায়গায় দেখা করুন। কেন্দ্রীয় ও রাজ্য সাইবার ক্রাইম হেল্পলাইন: আর্থিক প্রতারণায় ১৯৩০, জরুরি অবস্থায় ১১২; অনলাইনে cybercrime.gov.in-এ জানান।",
          "प्लेटफ़ॉर्म 13 वर्ष और उससे अधिक आयु के लिए है; 18 से कम हैं तो अभिभावक की सलाह से उपयोग करें, विशेषकर SkillSwap या मार्केटप्लेस के अनजान लोगों से मिलते समय। सार्वजनिक जगह पर मिलें। केंद्रीय व राज्य साइबर अपराध हेल्पलाइन: वित्तीय ठगी पर 1930, आपात स्थिति में 112; ऑनलाइन cybercrime.gov.in पर रिपोर्ट करें।"
        ),
      ],
    },
    {
      title: p("10. Changes to this policy", "১০. নীতির পরিবর্তন", "10. नीति में बदलाव"),
      body: [
        p(
          "If the way data is handled changes — for example when Supabase or an AI provider is switched on — this page will be updated with a new date before or when the change takes effect. Continued use after an update means you accept the revised policy.",
          "তথ্য সামলানোর নিয়ম বদলালে — যেমন Supabase বা এআই প্রদানকারী চালু হলে — পরিবর্তন কার্যকর হওয়ার আগে বা সময় এই পৃষ্ঠা নতুন তারিখসহ আপডেট হবে। আপডেটের পর ব্যবহার চালিয়ে যাওয়া মানে সংশোধিত নীতিতে সম্মতি।",
          "डेटा संभालने का तरीक़ा बदलने पर — जैसे Supabase या एआई प्रदाता चालू होने पर — बदलाव लागू होने से पहले या उस समय यह पृष्ठ नई तिथि के साथ अपडेट होगा। अपडेट के बाद उपयोग जारी रखने का अर्थ है संशोधित नीति की स्वीकृति।"
        ),
      ],
    },
  ];

  return (
    <div>
      <PageHero
        eyebrow={p("Legal", "আইনি", "कानूनी")}
        icon={Lock}
        title={t("legal_privacy_title")}
        sub={p(
          "Plain-language explanation of what BengalAssist stores, why, and the control you have.",
          "বেঙ্গলঅ্যাসিস্ট কী সংরক্ষণ করে, কেন, এবং আপনার হাতে কী নিয়ন্ত্রণ আছে তার সহজ ভাষার ব্যাখ্যা।",
          "बेंगलअसिस्ट क्या संग्रहीत करता है, क्यों, और आपके पास क्या नियंत्रण है — आसान भाषा में।"
        )}
      />

      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <p className="mb-6 text-xs text-slate-500">{t("legal_updated")}</p>

        <Notice tone="ok" className="mb-8 flex items-start gap-2">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            {p(
              "Privacy-first defaults: no ads, no analytics trackers, no selling of data. Demo mode keeps your data on your device.",
              "নিজস্বতা-প্রথম ডিফল্ট: বিজ্ঞাপন নেই, অ্যানালিটিক্স ট্র্যাকার নেই, তথ্য বিক্রি নেই। ডেমো মোডে আপনার তথ্য আপনার ডিভাইসেই থাকে।",
              "निजता-पहले डिफ़ॉल्ट: विज्ञापन नहीं, एनालिटिक्स ट्रैकर नहीं, डेटा की बिक्री नहीं। डेमो मोड में आपका डेटा आपके डिवाइस पर ही रहता है।"
            )}
          </span>
        </Notice>

        <div className="space-y-5">
          {sections.map((s) => (
            <section key={s.title} className={cn(cardCls, "p-5 sm:p-6")}>
              <h2 className="text-base font-bold text-ink sm:text-lg">{s.title}</h2>
              <div className="mt-3 space-y-3 text-sm leading-relaxed text-slate-300">
                {s.body.map((b, i) => (
                  <p key={i}>{b}</p>
                ))}
                {s.list && (
                  <ul className="space-y-2">
                    {s.list.map((li, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan" />
                        <span>{li}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          ))}
        </div>

        <p className="mt-8 text-center text-xs text-muted">
          {p("Questions about privacy?", "গোপনীয়তা নিয়ে প্রশ্ন?", "गोपनीयता के बारे में सवाल?")}{" "}
          <Link href="/contact/" className="font-semibold text-cyan hover:underline">{t("footer_contact")}</Link>
        </p>
      </div>
    </div>
  );
}
