import type { LucideIcon } from "lucide-react";
import {
  Handshake,
  ShieldCheck,
  Radar,
  WandSparkles,
  Clock,
  PackageSearch,
  Network,
  GitBranch,
  Route,
  Split,
  ScanSearch,
  Images,
  ReceiptText,
  ShieldAlert,
  Wallet,
  MapPin,
  Ticket,
  Recycle,
  FileCheck,
  LayoutDashboard,
  Bot,
} from "lucide-react";

export type Lang = "en" | "bn" | "hi";
export type Localized = Record<Lang, string>;

export type ModuleDef = {
  slug: string;
  num: number;
  icon: LucideIcon;
  name: Localized;
  tagline: Localized;
  desc: Localized;
  category: "assistant" | "community" | "ai" | "local" | "finance" | "utility";
  accent: string;
};

export const MODULES: ModuleDef[] = [
  {
    slug: "bengalassist", num: 1, icon: Bot, category: "assistant", accent: "#4F8CFF",
    name: { en: "BengalAssist AI Assistant", bn: "বেঙ্গলঅ্যাসিস্ট এআই সহায়ক", hi: "बेंगलअसिस्ट एआई सहायक" },
    tagline: { en: "Your everyday digital life assistant", bn: "দৈনন্দিন জীবনের ডিজিটাল সহায়ক", hi: "रोज़मर्रा की ज़िंदगी का डिजिटल सहायक" },
    desc: {
      en: "Ask about government schemes, jobs, scholarships and application steps. Searches platform modules and your saved data.",
      bn: "সরকারি প্রকল্প, চাকরি, বৃত্তি ও আবেদনের নিয়ম জানতে জিজ্ঞাসা করুন। প্ল্যাটফর্মের সব মডিউল ও আপনার সংরক্ষিত তথ্য খুঁজে দেখে।",
      hi: "सरकारी योजनाओं, नौकरियों, छात्रवृत्ति और आवेदन प्रक्रिया के बारे में पूछें। प्लेटफ़ॉर्म के सभी मॉड्यूल और आपका सेव किया डेटा खोजता है।",
    },
  },
  {
    slug: "skillswap", num: 2, icon: Handshake, category: "community", accent: "#22D3EE",
    name: { en: "SkillSwap", bn: "স্কিলসোয়াপ", hi: "स्किलस्वैप" },
    tagline: { en: "Exchange skills with people nearby", bn: "কাছের মানুষের সঙ্গে দক্ষতা বিনিময় করুন", hi: "आस-पास के लोगों से कौशल का आदान-प्रदान करें" },
    desc: {
      en: "Offer a skill you know, request one you want to learn, match with nearby people, message and review each other.",
      bn: "আপনি যে দক্ষতা জানেন তা দিন, নতুন কিছু শিখতে চাইলে অনুরোধ করুন, কাছের মানুষের সঙ্গে মিলিয়ে নিন, বার্তা পাঠান ও রিভিউ দিন।",
      hi: "जो कौशल आप जानते हैं उसे दें, नया सीखने के लिए अनुरोध करें, आस-पास के लोगों से मिलान करें, संदेश भेजें और समीक्षा दें।",
    },
  },
  {
    slug: "proofly", num: 3, icon: ShieldCheck, category: "utility", accent: "#8B5CF6",
    name: { en: "Proofly", bn: "প্রুফলি", hi: "प्रूफली" },
    tagline: { en: "Digital trust and verification", bn: "ডিজিটাল বিশ্বাস ও যাচাই", hi: "डिजिटल भरोसा और सत्यापन" },
    desc: {
      en: "Request profile or business verification, track your requests and see trust badges. Platform checks only — never a legal or government certificate.",
      bn: "প্রোফাইল বা ব্যবসার যাচাইয়ের অনুরোধ করুন, অবস্থা দেখুন ও বিশ্বাস ব্যাজ পান। এটি শুধু প্ল্যাটফর্মের যাচাই — সরকারি বা আইনি সার্টিফিকেট নয়।",
      hi: "प्रोफ़ाइल या व्यवसाय सत्यापन का अनुरोध करें, स्थिति देखें और भरोसा बैज पाएँ। यह केवल प्लेटफ़ॉर्म जाँच है — सरकारी या कानूनी प्रमाणपत्र नहीं।",
    },
  },
  {
    slug: "needradar", num: 4, icon: Radar, category: "local", accent: "#4F8CFF",
    name: { en: "NeedRadar", bn: "নিডরাডার", hi: "नीडरडार" },
    tagline: { en: "Discover what people nearby need", bn: "কাছের মানুষের কী দরকার তা খুঁজে নিন", hi: "आस-पास के लोगों को क्या चाहिए, खोजें" },
    desc: {
      en: "Post a requirement, explore local demand by category and location, vote on needs and spot business opportunities.",
      bn: "আপনার প্রয়োজন লিখুন, এলাকা ও ক্যাটাগরি অনুযায়ী চাহিদা দেখুন, ভোট দিন এবং ব্যবসার সুযোগ খুঁজে নিন।",
      hi: "अपनी आवश्यकता लिखें, क्षेत्र और श्रेणी के अनुसार माँग देखें, वोट दें और व्यवसाय के अवसर पहचानें।",
    },
  },
  {
    slug: "clonecraft", num: 5, icon: WandSparkles, category: "ai", accent: "#8B5CF6",
    name: { en: "CloneCraft", bn: "ক্লোনক্রাফট", hi: "क्लोनक्राफ्ट" },
    tagline: { en: "Create digital products with AI", bn: "এআই দিয়ে ডিজিটাল পণ্য বানান", hi: "एआई से डिजिटल उत्पाद बनाएँ" },
    desc: {
      en: "Generate e-book outlines, product descriptions, marketing copy and downloadable templates, then list them in the marketplace.",
      bn: "ই-বুক আউটলাইন, প্রোডাক্ট বিবরণ, মার্কেটিং লেখা ও ডাউনলোডযোগ্য টেমপ্লেট তৈরি করুন এবং মার্কেটপ্লেসে তালিকা করুন।",
      hi: "ई-बुक आउटलाइन, प्रोडक्ट विवरण, मार्केटिंग कॉपी और डाउनलोड करने योग्य टेम्पलेट बनाएँ और मार्केटप्लेस में सूचीबद्ध करें।",
    },
  },
  {
    slug: "timecapsule", num: 6, icon: Clock, category: "utility", accent: "#22D3EE",
    name: { en: "TimeCapsule", bn: "টাইমক্যাপসুল", hi: "टाइमकैप्सूल" },
    tagline: { en: "Messages and memories for the future", bn: "ভবিষ্যতের জন্য বার্তা ও স্মৃতি", hi: "भविष्य के लिए संदेश और यादें" },
    desc: {
      en: "Write a message or memory, set an unlock date and keep it private. Share it optionally, or get reminded on the day.",
      bn: "একটি বার্তা বা স্মৃতি লিখুন, খোলার তারিখ ঠিক করুন এবং ব্যক্তিগত রাখুন। চাইলে শেয়ার করুন বা সেদিন মনে করিয়ে দেওয়ার ব্যবস্থা করুন।",
      hi: "एक संदेश या याद लिखें, खोलने की तारीख तय करें और निजी रखें। चाहें तो साझा करें या उस दिन याद दिलाएँ।",
    },
  },
  {
    slug: "lostlink", num: 7, icon: PackageSearch, category: "community", accent: "#4F8CFF",
    name: { en: "LostLink", bn: "লস্টলিংক", hi: "लॉस्टलिंक" },
    tagline: { en: "Lost and found, connected", bn: "হারানো ও পাওয়া জিনিসের ঠিকানা", hi: "खोया-पाया, जुड़ा हुआ" },
    desc: {
      en: "Report lost items or found items with a photo, category and location, get matched and verify claims before handing over.",
      bn: "ছবি, ক্যাটাগরি ও জায়গাসহ হারানো বা পাওয়া জিনিস রিপোর্ট করুন, মিলিয়ে নিন এবং হস্তান্তরের আগে দাবি যাচাই করুন।",
      hi: "फ़ोटो, श्रेणी और स्थान के साथ खोई या मिली वस्तु की रिपोर्ट करें, मिलान करें और सौंपने से पहले दावा जाँचें।",
    },
  },
  {
    slug: "reverseworld", num: 8, icon: Network, category: "community", accent: "#8B5CF6",
    name: { en: "ReverseWorld", bn: "রিভার্সওয়ার্ল্ড", hi: "रिवर्सवर्ल्ड" },
    tagline: { en: "Investigate questions together", bn: "প্রশ্নের উত্তর একসঙ্গে খুঁজুন", hi: "सवालों की पड़ताल मिलकर करें" },
    desc: {
      en: "Publish questions and investigation topics, collect community answers, evidence, sources and votes with moderation.",
      bn: "প্রশ্ন ও তদন্তের বিষয় প্রকাশ করুন, সম্প্রদায়ের উত্তর, প্রমাণ, সূত্র ও ভোট সংগ্রহ করুন — মডারেশনসহ।",
      hi: "प्रश्न और जाँच के विषय प्रकाशित करें, समुदाय से उत्तर, प्रमाण, स्रोत और वोट इकट्ठा करें — मॉडरेशन के साथ।",
    },
  },
  {
    slug: "whatif", num: 9, icon: GitBranch, category: "ai", accent: "#22D3EE",
    name: { en: "WhatIf", bn: "হোয়াটইফ", hi: "व्हाटइफ" },
    tagline: { en: "Explore hypothetical scenarios", bn: "কল্পিত পরিস্থিতি ঘেঁটে দেখুন", hi: "काल्पनिक परिदृश्य जाँचें" },
    desc: {
      en: "Ask a what-if question, compare possible outcomes and explore decision paths. Results are simulations, not predictions.",
      bn: "‘যদি এমন হতো’ প্রশ্ন করুন, সম্ভাব্য ফলাফল তুলনা করুন ও সিদ্ধান্তের পথ দেখুন। ফলাফল অনুমানভিত্তিক সিমুলেশন, নিশ্চিত ভবিষ্যদ্বাণী নয়।",
      hi: "‘क्या होता अगर’ पूछें, संभावित परिणामों की तुलना करें और निर्णय के रास्ते देखें। परिणाम अनुमानित सिमुलेशन हैं, पक्की भविष्यवाणी नहीं।",
    },
  },
  {
    slug: "dreammap", num: 10, icon: Route, category: "utility", accent: "#4F8CFF",
    name: { en: "DreamMap", bn: "ড্রিমম্যাপ", hi: "ड्रीममैप" },
    tagline: { en: "Turn goals into step-by-step plans", bn: "লক্ষ্যকে ধাপে ধাপে পরিকল্পনায় বদলান", hi: "लक्ष्यों को कदम-दर-कदम योजना बनाएँ" },
    desc: {
      en: "Create goals, break them into milestones and daily tasks, track progress rings and see completion statistics.",
      bn: "লক্ষ্য তৈরি করুন, মাইলফলক ও দৈনিক কাজে ভাগ করুন, অগ্রগতি ট্র্যাক করুন ও পরিসংখ্যান দেখুন।",
      hi: "लक्ष्य बनाएँ, पड़ाव और दैनिक कार्यों में बाँटें, प्रगति ट्रैक करें और आँकड़े देखें।",
    },
  },
  {
    slug: "parallelme", num: 11, icon: Split, category: "ai", accent: "#8B5CF6",
    name: { en: "ParallelMe", bn: "প্যারালেলমি", hi: "पैरेललमी" },
    tagline: { en: "Compare two decisions side by side", bn: "দুটি সিদ্ধান্ত পাশাপাশি তুলনা করুন", hi: "दो निर्णयों की आमने-सामने तुलना करें" },
    desc: {
      en: "Enter a decision and two options, see advantages, disadvantages and AI-style analysis side by side. Clearly marked as possibilities.",
      bn: "একটি সিদ্ধান্ত ও দুটি বিকল্প লিখুন, সুবিধা-অসুবিধা ও বিশ্লেষণ পাশাপাশি দেখুন। এটি সম্ভাব্য বিশ্লেষণ, চূড়ান্ত সত্য নয়।",
      hi: "एक निर्णय और दो विकल्प लिखें, फ़ायदे-नुक़सान और विश्लेषण आमने-सामने देखें। यह संभावित विश्लेषण है, अंतिम सत्य नहीं।",
    },
  },
  {
    slug: "objectiq", num: 12, icon: ScanSearch, category: "ai", accent: "#22D3EE",
    name: { en: "ObjectIQ", bn: "অবজেক্টআইকিউ", hi: "ऑब्जेक्टआईक्यू" },
    tagline: { en: "Identify objects from photos", bn: "ছবি থেকে জিনিস চিনে নিন", hi: "फ़ोटो से वस्तु पहचानें" },
    desc: {
      en: "Upload a photo to identify an object, its possible uses and category. Confidence may vary — verify important decisions.",
      bn: "জিনিস চেনার জন্য ছবি আপলোড করুন, সম্ভাব্য ব্যবহার ও ক্যাটাগরি জানুন। শনাক্তকরণ সবসময় নিখুঁত নয় — গুরুত্বপূর্ণ সিদ্ধান্তে যাচাই করুন।",
      hi: "वस्तु पहचानने के लिए फ़ोटो अपलोड करें, संभावित उपयोग और श्रेणी जानें। पहचान हमेशा सटीक नहीं होती — अहम फ़ैसलों में जाँच करें।",
    },
  },
  {
    slug: "thenandnow", num: 13, icon: Images, category: "community", accent: "#4F8CFF",
    name: { en: "ThenAndNow", bn: "দেনঅ্যান্ডনাউ", hi: "देनएंडनाउ" },
    tagline: { en: "See how places changed over time", bn: "সময়ের সঙ্গে জায়গা কতটা বদলেছে দেখুন", hi: "समय के साथ जगहें कितनी बदलीं देखें" },
    desc: {
      en: "Upload an old photo and a current photo of the same place, compare with a slider, add location and history notes.",
      bn: "একই জায়গার পুরোনো ও বর্তমান ছবি আপলোড করুন, স্লাইডার দিয়ে তুলনা করুন, জায়গা ও ইতিহাসের নোট যোগ করুন।",
      hi: "एक ही जगह की पुरानी और मौजूदा फ़ोटो अपलोड करें, स्लाइडर से तुलना करें, स्थान और इतिहास के नोट जोड़ें।",
    },
  },
  {
    slug: "billbachao", num: 14, icon: ReceiptText, category: "finance", accent: "#8B5CF6",
    name: { en: "BillBachao", bn: "বিলবাঁচাও", hi: "बिलबचाओ" },
    tagline: { en: "Understand bills and spot odd charges", bn: "বিল বুঝুন, অস্বাভাবিক খরচ খুঁজুন", hi: "बिल समझें, असामान्य शुल्क पहचानें" },
    desc: {
      en: "Paste or upload bill text, get charges explained, compare periods and flag possible unusual fees. No guaranteed savings.",
      bn: "বিলের লেখা পেস্ট বা আপলোড করুন, খরচের ব্যাখ্যা নিন, সময়কাল তুলনা করুন ও সন্দেহজনক ফি চিহ্নিত করুন। সঞ্চয়ের নিশ্চয়তা নেই।",
      hi: "बिल का टेक्स्ट पेस्ट या अपलोड करें, शुल्क की व्याख्या पाएँ, अवधि की तुलना करें और संदिग्ध फ़ीस चिह्नित करें। बचत की गारंटी नहीं।",
    },
  },
  {
    slug: "scamlens", num: 15, icon: ShieldAlert, category: "finance", accent: "#4F8CFF",
    name: { en: "ScamLens", bn: "স্ক্যামলেন্স", hi: "स्कैमलेंस" },
    tagline: { en: "Check messages and links for scam signs", bn: "বার্তা ও লিংকে প্রতারণার চিহ্ন খুঁজুন", hi: "संदेशों और लिंक में ठगी के संकेत जाँचें" },
    desc: {
      en: "Paste suspicious text or a URL. ScamLens checks patterns safely — links are never opened automatically — and explains risk signs.",
      bn: "সন্দেহজনক লেখা বা লিংক পেস্ট করুন। স্ক্যামলেন্স নিরাপদে যাচাই করে — লিংক নিজে থেকে খোলে না — এবং ঝুঁকির কারণ ব্যাখ্যা করে।",
      hi: "संदिग्ध टेक्स्ट या URL पेस्ट करें। स्कैमलेंस सुरक्षित रूप से जाँचता है — लिंक अपने आप नहीं खुलता — और जोखिम के संकेत समझाता है।",
    },
  },
  {
    slug: "refundradar", num: 16, icon: Wallet, category: "finance", accent: "#22D3EE",
    name: { en: "RefundRadar", bn: "রিফান্ডরাডার", hi: "रिफंडरडार" },
    tagline: { en: "Track refunds and complaints", bn: "রিফান্ড ও অভিযোগের হিসাব রাখুন", hi: "रिफंड और शिकायत का हिसाब रखें" },
    desc: {
      en: "Record a refund case, transaction details and complaint numbers, track status, set reminders and generate complaint drafts.",
      bn: "রিফান্ডের কেস, লেনদেনের তথ্য ও অভিযোগ নম্বর লিখে রাখুন, অবস্থা ট্র্যাক করুন, রিমাইন্ডার দিন ও অভিযোগের খসড়া বানান।",
      hi: "रिफंड केस, लेन-देन विवरण और शिकायत नंबर दर्ज करें, स्थिति ट्रैक करें, रिमाइंडर लगाएँ और शिकायत का ड्राफ़्ट बनाएँ।",
    },
  },
  {
    slug: "achenaki", num: 17, icon: MapPin, category: "local", accent: "#4F8CFF",
    name: { en: "AcheNaki", bn: "আছে নাকি", hi: "आचे नाकी" },
    tagline: { en: "Find local products and services", bn: "কাছের দোকান ও সার্ভিস খুঁজুন", hi: "आस-पास के उत्पाद और सेवाएँ खोजें" },
    desc: {
      en: "Search products and services by location, view business profiles and contact details, request availability and mark listings as verified.",
      bn: "জায়গা অনুযায়ী পণ্য ও সেবা খুঁজুন, ব্যবসার প্রোফাইল ও যোগাযোগ দেখুন, স্টক আছে কিনা জানতে অনুরোধ করুন ও যাচাইকৃত তালিকা দেখুন।",
      hi: "स्थान के अनुसार उत्पाद और सेवाएँ खोजें, व्यवसाय प्रोफ़ाइल और संपर्क देखें, उपलब्धता पूछें और सत्यापित लिस्टिंग देखें।",
    },
  },
  {
    slug: "linefree", num: 18, icon: Ticket, category: "local", accent: "#8B5CF6",
    name: { en: "LineFree", bn: "লাইনফ্রি", hi: "लाइनफ़्री" },
    tagline: { en: "Digital queue and appointments", bn: "ডিজিটাল লাইন ও অ্যাপয়েন্টমেন্ট", hi: "डिजिटल कतार और अपॉइंटमेंट" },
    desc: {
      en: "Join a shop's or clinic's queue from your phone, get a token, see position and appointment slots. No fake live wait times.",
      bn: "ফোন থেকেই দোকান বা ক্লিনিকের লাইনে ঢুকুন, টোকেন নিন, অবস্থান ও অ্যাপয়েন্টমেন্টের সময় দেখুন। ভুয়া অপেক্ষার সময় দেখানো হয় না।",
      hi: "फ़ोन से ही दुकान या क्लिनिक की कतार में लगें, टोकन लें, स्थिति और अपॉइंटमेंट स्लॉट देखें। नकली प्रतीक्षा समय नहीं दिखाया जाता।",
    },
  },
  {
    slug: "kachracash", num: 19, icon: Recycle, category: "local", accent: "#22D3EE",
    name: { en: "KachraCash / AgainBazar", bn: "কচরাক্যাশ / অ্যাগেইনবাজার", hi: "कचराकैश / अगेनबाज़ार" },
    tagline: { en: "Buy, sell, repair, donate and recycle", bn: "কিনুন, বেচুন, সারিয়ে নিন, দান করুন, রিসাইকেল করুন", hi: "खरीदें, बेचें, ठीक कराएँ, दान करें, रीसायकल करें" },
    desc: {
      en: "One reuse marketplace for second-hand items, repair services, donations and recycling requests with safe-deal guidance.",
      bn: "পুরোনো জিনিস, মেরামত, দান ও রিসাইকেলের এক জায়গা — নিরাপদ লেনদেনের পরামর্শসহ।",
      hi: "पुरानी चीज़ें, मरम्मत, दान और रीसाइक्लिंग के लिए एक बाज़ार — सुरक्षित सौदे की सलाह के साथ।",
    },
  },
  {
    slug: "formrakshak", num: 20, icon: FileCheck, category: "utility", accent: "#4F8CFF",
    name: { en: "FormRakshak", bn: "ফর্মরক্ষক", hi: "फ़ॉर्मरक्षक" },
    tagline: { en: "Avoid common application form mistakes", bn: "আবেদনের ফর্মের সাধারণ ভুল এড়ান", hi: "आवेदन फ़ॉर्म की आम गलतियाँ टालें" },
    desc: {
      en: "Check photo and signature dimensions, document size and format, follow a checklist, set deadline reminders and track application status.",
      bn: "ছবি ও সইয়ের মাপ, নথির সাইজ ও ফরম্যাট যাচাই করুন, চেকলিস্ট মেনে চলুন, শেষ তারিখের রিমাইন্ডার দিন ও আবেদনের অবস্থা ট্র্যাক করুন।",
      hi: "फ़ोटो और हस्ताक्षर का आकार, दस्तावेज़ का साइज़ और फ़ॉर्मैट जाँचें, चेकलिस्ट अपनाएँ, समय-सीमा रिमाइंडर लगाएँ और आवेदन की स्थिति देखें।",
    },
  },
  {
    slug: "smartservices", num: 21, icon: LayoutDashboard, category: "assistant", accent: "#8B5CF6",
    name: { en: "Smart Services Hub", bn: "স্মার্ট সার্ভিস হাব", hi: "स्मार्ट सर्विस हब" },
    tagline: { en: "One dashboard for every module", bn: "সব মডিউলের জন্য এক ড্যাশবোর্ড", hi: "हर मॉड्यूल के लिए एक डैशबोर्ड" },
    desc: {
      en: "The integration layer: global search, AI assistant, unified profile, notifications, bookmarks, activity history, help centre and recommendations.",
      bn: "সবকিছুর সংযোগস্থল: গ্লোবাল সার্চ, এআই সহায়ক, এক প্রোফাইল, নোটিফিকেশন, বুকমার্ক, অ্যাক্টিভিটি হিস্ট্রি, সহায়তা কেন্দ্র ও সুপারিশ।",
      hi: "सब कुछ जोड़ने वाली परत: ग्लोबल खोज, एआई सहायक, एक प्रोफ़ाइल, सूचनाएँ, बुकमार्क, गतिविधि इतिहास, सहायता केंद्र और सुझाव।",
    },
  },
];

export const MODULE_BY_SLUG: Record<string, ModuleDef> = Object.fromEntries(MODULES.map((m) => [m.slug, m]));

export const CATEGORIES: Record<string, Localized> = {
  assistant: { en: "Assistant", bn: "সহায়ক", hi: "सहायक" },
  community: { en: "Community", bn: "কমিউনিটি", hi: "समुदाय" },
  ai: { en: "AI tools", bn: "এআই টুল", hi: "एआई टूल" },
  local: { en: "Local", bn: "স্থানীয়", hi: "स्थानीय" },
  finance: { en: "Money & safety", bn: "টাকা ও নিরাপত্তা", hi: "पैसा और सुरक्षा" },
  utility: { en: "Productivity", bn: "উৎপাদনশীলতা", hi: "उत्पादकता" },
};
