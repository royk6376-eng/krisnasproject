import { MODULES, MODULE_BY_SLUG } from "./modules";
import { supabase } from "./supabase";
import type { Item } from "./types";

export type AIResult = { text: string; source: "edge" | "local" };

/** Calls the Supabase Edge Function `ai` when available; never throws. */
export async function aiComplete(prompt: string, system?: string): Promise<AIResult | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.functions.invoke("ai", { body: { prompt, system } });
    if (!error && data && typeof data.text === "string" && data.text.trim()) {
      return { text: data.text.trim(), source: "edge" };
    }
  } catch {
    /* edge function not deployed yet */
  }
  return null;
}

export function detectLang(text: string): "en" | "bn" | "hi" {
  if (/[\u0980-\u09FF]/.test(text)) return "bn";
  if (/[\u0900-\u097F]/.test(text)) return "hi";
  return "en";
}

type Topic = "scheme" | "job" | "scholarship" | "form" | "scam" | "bill" | "refund" | "lost" | "skill" | "goal" | "whatif" | "greeting" | "overview";

const TOPIC_WORDS: Record<Exclude<Topic, "greeting" | "overview">, string[]> = {
  scheme: ["scheme", "yojana", "subsidy", "govt", "government", "ayushman", "kisan", "lakshmir", "krishak", "ration", "pension", "যোজনা", "প্রকল্প", "সরকারি", "সরকার", "ভাতা", "योजना", "सरकारी", "सरकार", "सब्सिडी"],
  job: ["job", "vacancy", "recruitment", "ssc", "railway", "employment", "career", "চাকরি", "চাকরির", "নিয়োগ", "নিযোগ", "नौकरी", "भर्ती", "रोज़गार"],
  scholarship: ["scholarship", "stipend", "svmcm", "kanyashree", "student", "বৃত্তি", "স্কলারশিপ", "শিক্ষাবৃত্তি", "ছাত্র", "छात्रवृत्ति", "स्कॉलरशिप", "छात्र"],
  form: ["form", "photo", "signature", "document", "aadhaar", "apply", "application", "deadline", "ফর্ম", "ছবি", "সই", "স্বাক্ষর", "নথি", "আবেদন", "आवेदन", "फॉर्म", "फोटो", "हस्ताक्षर", "दस्तावेज़"],
  scam: ["scam", "fraud", "phishing", "otp", "upi", "lottery", "prize", "link", "suspicious", "প্রতারণা", "স্ক্যাম", "লিংক", "ভুয়া", "ठगी", "फ्रॉड", "लिंक", "संदिग्ध"],
  bill: ["bill", "electricity", "recharge", "charges", "fee", "বিল", "বিদ্যুৎ", "চার্জ", "बिल", "बिजली", "शुल्क"],
  refund: ["refund", "complaint", "রিফান্ড", "অভিযোগ", "রিফंड", "शिकायत"],
  lost: ["lost", "found", "হারানো", "পাওয়া", "खोया", "पाया"],
  skill: ["skill", "learn", "teach", "swap", "দক্ষতা", "শেখা", "শেখানো", "कौशल", "सीखना", "सिखाना"],
  goal: ["goal", "plan", "milestone", "habit", "লক্ষ্য", "পরিকল্পনা", "लक्ष्य", "योजना", "planning"],
  whatif: ["what if", "whatif", "decision", "choose", "option", "যদি", "সিদ্ধান্ত", "विकल्प", "फ़ैसला"],
};

const ANSWERS: Record<"en" | "bn" | "hi", Record<Topic, string>> = {
  en: {
    greeting: "Namaskar! I'm the BengalAssist assistant. Ask me about government schemes, jobs, scholarships, application forms, scam checking, bills, or any of the 21 tools on this platform.",
    overview: "BengalAssist is one platform with 21 modules: an AI assistant, SkillSwap (skill exchange), Proofly (platform verification), NeedRadar (local demand), CloneCraft (AI digital products), TimeCapsule (future messages), LostLink (lost & found), ReverseWorld (community questions), WhatIf (scenario simulator), DreamMap (goal planner), ParallelMe (compare decisions), ObjectIQ (object identification), ThenAndNow (photo comparisons), BillBachao (bill analysis), ScamLens (scam checks), RefundRadar (refund tracking), AcheNaki (local discovery), LineFree (digital queues), KachraCash/AgainBazar (reuse marketplace), FormRakshak (application form checks) and the Smart Services Hub. Open \"All services\" to try any of them.",
    scheme: "Government schemes — simple steps:\n1) Find the scheme page on the official state or central portal (for West Bengal: wb.gov.in / myScheme portal).\n2) Check eligibility (age, income, residence, category) before applying.\n3) Keep scanned copies ready: Aadhaar, bank passbook, income certificate, residence proof, photo.\n4) Apply only on the official website or at the concerned office; never pay an agent for a free scheme.\n5) Save the application/reference number and track status.\nPopular schemes to look up: Krishak Bandhu, Lakshmir Bhandar, Ayushman Bharat (PM-JAY), PM-Kisan, old-age/widow pension. This is general guidance — always verify current rules on the official portal.",
    job: "Job search tips:\n1) Check official sources first: WB Employment Bank, SSC (ssc.gov.in), RRB, state PSC, and official company career pages.\n2) Never pay money for a job offer, \"registration fee\" or \"training deposit\" — genuine employers do not ask for it.\n3) Keep a one-page resume with clear contact details and true qualifications.\n4) Prepare for the exact post: read the official notification PDF for eligibility, age limit and last date.\n5) Use FormRakshak to avoid photo/signature mistakes in the application.",
    scholarship: "Scholarships — how to prepare:\n1) Identify the scheme: for West Bengal students, look up SVMCM, Kanyashree and OBC/EBC scholarships; for national ones, check the National Scholarship Portal (scholarships.gov.in).\n2) Match your eligibility: family income limit, marks, category and course.\n3) Documents usually needed: Aadhaar, bank passbook in the student's name, income certificate, marksheet, admission proof, passport photo.\n4) Apply before the deadline and keep the application ID.\n5) Check the official portal for the current year's dates — rules change. This is general guidance, not an official approval.",
    form: "Avoiding application form mistakes:\n• Match your name and date of birth exactly with Aadhaar / Matric certificate.\n• Photo: recent passport-style, plain background, face clearly visible; check the exact pixels and file size asked by the portal.\n• Signature: sign on white paper with black/blue pen, crop neatly; keep the size within limits.\n• Upload documents in the required format (usually PDF/JPG) and under the max size.\n• Fill the form carefully, preview before submit, and save the confirmation page.\nUse FormRakshak to check photo/signature dimensions, keep a checklist and set deadline reminders. It reduces mistakes but cannot guarantee acceptance.",
    scam: "If something looks suspicious:\n1) Never share OTP, UPI PIN, CVV, passwords or screen-sharing codes.\n2) Do not click unknown links — type the official website address yourself.\n3) Check the sender and domain carefully (look-alike spellings like sbi-online-help.xyz are red flags).\n4) Urgency, threats, lottery winnings, \"refund processing fees\" and job fees are common scam signs.\n5) If money was taken, call your bank's official helpline immediately and report on cybercrime.gov.in / 1930.\nPaste the message in ScamLens to see the risk indicators — it never opens the link automatically.",
    bill: "Understanding a bill:\n1) Compare the current bill with the previous 2–3 months: units consumed, fixed charges, and taxes.\n2) Check for sudden jumps in per-unit charges or new line items.\n3) Look for estimated readings, late-payment surcharge and duplicate charges.\n4) For wrong charges, contact the official customer care and note the complaint number.\nPaste the bill text into BillBachao for a plain-language breakdown and unusual-fee flags. It gives an estimate, not a guaranteed saving or proof of fraud.",
    refund: "Tracking a refund or complaint:\n1) Save the order/transaction ID, date, amount and payment method.\n2) Note the complaint/reference number every time you contact support.\n3) Create a case in RefundRadar, set a reminder and keep screenshots.\n4) Use RefundRadar's complaint draft to write a clear email/message.\n5) If unresolved, escalate through the official grievance channels (for banking: RBI Ombudsman; consumer: National Consumer Helpline 1915). RefundRadar does not connect directly to banks or merchants.",
    lost: "Lost or found item:\n1) Post it on LostLink with category, location, date and a clear photo.\n2) Describe unique marks rather than everything, so you can verify an owner's claim.\n3) For documents (Aadhaar/PAN/bank), also inform the issuing office or bank.\n4) For theft, file a police complaint (e.g., online FIR where available).\n5) Meet in a public place and verify before handing anything over.",
    skill: "SkillSwap lets you exchange skills without money: post an offer (what you can teach) or a request (what you want to learn), add your location and category, then connect with nearby people, message, and leave a review after the exchange. For example: guitar lessons for spoken English practice.",
    goal: "Planning a goal with DreamMap:\n1) Write one clear goal with a target date.\n2) Break it into 3–6 milestones.\n3) Turn the next milestone into small daily or weekly tasks.\n4) Track progress regularly and tick off completed tasks.\n5) Review weekly and adjust. Open DreamMap to create your own plan with progress rings.",
    whatif: "For hypothetical questions, use WhatIf or ParallelMe: enter the scenario or two options and you'll get a structured list of possible outcomes, pros and cons. Remember these are simulations and possibilities, not predictions or facts.",
  },
  bn: {
    greeting: "নমস্কার! আমি বেঙ্গলঅ্যাসিস্ট সহায়ক। সরকারি প্রকল্প, চাকরি, বৃত্তি, আবেদনের ফর্ম, প্রতারণা যাচাই, বিল বা এই প্ল্যাটফর্মের ২১টি টুল — যেকোনো বিষয়ে জিজ্ঞাসা করুন।",
    overview: "বেঙ্গলঅ্যাসিস্টে ২১টি মডিউল আছে: এআই সহায়ক, স্কিলসোয়াপ (দক্ষতা বিনিময়), প্রুফলি (প্ল্যাটফর্ম যাচাই), নিডরাডার (স্থানীয় চাহিদা), ক্লোনক্রাফট (এআই ডিজিটাল পণ্য), টাইমক্যাপসুল (ভবিষ্যতের বার্তা), লস্টলিংক (হারানো ও পাওয়া), রিভার্সওয়ার্ল্ড (কমিউনিটির প্রশ্ন), হোয়াটইফ (সিমুলেশন), ড্রিমম্যাপ (লক্ষ্য পরিকল্পনা), প্যারালেলমি (সিদ্ধান্ত তুলনা), অবজেক্টআইকিউ (জিনিস চেনা), দেনঅ্যান্ডনাউ (ছবি তুলনা), বিলবাঁচাও (বিল বিশ্লেষণ), স্ক্যামলেন্স (প্রতারণা যাচাই), রিফান্ডরাডার (রিফান্ড ট্র্যাকিং), আছে নাকি (স্থানীয় খোঁজ), লাইনফ্রি (ডিজিটাল লাইন), কচরাক্যাশ/অ্যাগেইনবাজার (পুনঃব্যবহারের বাজার), ফর্মরক্ষক (ফর্ম যাচাই) আর স্মার্ট সার্ভিস হাব। যেকোনোটি খুলতে ‘সব সার্ভিস’ দেখুন।",
    scheme: "সরকারি প্রকল্প — সহজ ধাপ:\n১) সরকারি ওয়েবসাইটে (পশ্চিমবঙ্গ: wb.gov.in বা myScheme পোর্টাল) প্রকল্পের পাতা দেখুন।\n২) যোগ্যতা (বয়স, আয়, বাসস্থান, শ্রেণি) আগে যাচাই করুন।\n৩) নথি তৈরি রাখুন: আধার, ব্যাংক পাসবই, আয়ের শংসাপত্র, বাসস্থানের প্রমাণ, ছবি।\n৪) শুধু সরকারি ওয়েবসাইট বা দপ্তরে আবেদন করুন; বিনামূল্যের প্রকল্পে এজেন্টকে টাকা দেবেন না।\n৫) আবেদন/রেফারেন্স নম্বর সংরক্ষণ করুন ও অবস্থা দেখুন।\nদেখে নিতে পারেন: কৃষক বন্ধু, লক্ষ্মীর ভাণ্ডার, আয়ুষ্মান ভারত (PM-JAY), পিএম-কিষাণ, বার্ধক্য/বিধবা ভাতা। এটি সাধারণ নির্দেশনা — সর্বশেষ নিয়ম সরকারি পোর্টালে যাচাই করুন।",
    job: "চাকরি খোঁজার পরামর্শ:\n১) আগে সরকারি সূত্র দেখুন: ডব্লিউবি এমপ্লয়মেন্ট ব্যাংক, এসএসসি (ssc.gov.in), রেলওয়ে, রাজ্য পিএসসি ও কোম্পানির অফিসিয়াল ক্যারিয়ার পাতা।\n২) চাকরির জন্য টাকা, ‘রেজিস্ট্রেশন ফি’ বা ‘ট্রেনিং ডিপোজিট’ চাইলে সাবধান — আসল নিয়োগকর্তা টাকা চায় না।\n৩) এক পাতার রিজুমে স্পষ্ট যোগাযোগ ও সত্য তথ্য রাখুন।\n৪) সরকারি নোটিফিকেশন পড়ে যোগ্যতা, বয়সসীমা ও শেষ তারিখ মিলিয়ে নিন।\n৫) ছবি-সইয়ের ভুল এড়াতে ফর্মরক্ষক ব্যবহার করুন।",
    scholarship: "বৃত্তির প্রস্তুতি:\n১) প্রকল্প ঠিক করুন: পশ্চিমবঙ্গের জন্য SVMCM, কন্যাশ্রী, OBC/EBC বৃত্তি; কেন্দ্রীয় বৃত্তির জন্য scholarships.gov.in (NSP) দেখুন।\n২) যোগ্যতা মিলিয়ে নিন: পারিবারিক আয়ের সীমা, নম্বর, শ্রেণি ও কোর্স।\n৩) সাধারণত দরকার: আধার, ছাত্রের নামে ব্যাংক পাসবই, আয়ের শংসাপত্র, মার্কশিট, ভর্তির প্রমাণ, পাসপোর্ট ছবি।\n৪) শেষ তারিখের আগেই আবেদন করুন ও আবেদন আইডি রাখুন।\n৫) চলতি বছরের তারিখ ও নিয়ম সরকারি পোর্টালে যাচাই করুন। এটি সাধারণ নির্দেশনা, সরকারি অনুমোদন নয়।",
    form: "আবেদনের ফর্মে ভুল এড়াতে:\n• নাম ও জন্মতারিখ আধার/ম্যাট্রিক সার্টিফিকেটের সঙ্গে হুবহু মিলান।\n• ছবি: সাম্প্রতিক পাসপোর্ট স্টাইল, সাদা ব্যাকগ্রাউন্ড, মুখ স্পষ্ট; পোর্টালের মাপ ও ফাইলের সাইজ মেনে চলুন।\n• সই: সাদা কাগজে কালো/নীল কলমে সই করে পরিষ্কার করে ক্রপ করুন; সাইজের সীমা রাখুন।\n• নথি নির্দিষ্ট ফরম্যাটে (সাধারণত PDF/JPG) ও সর্বোচ্চ সাইজের মধ্যে আপলোড করুন।\n• জমা দেওয়ার আগে প্রিভিউ দেখুন এবং কনফার্মেশন পেজ সেভ করুন।\nছবি-সইয়ের মাপ, চেকলিস্ট ও শেষ তারিখের রিমাইন্ডারের জন্য ফর্মরক্ষক ব্যবহার করুন। এতে ভুল কমে, তবে আবেদন গ্রহণ নিশ্চিত নয়।",
    scam: "সন্দেহজনক কিছু হলে:\n১) ওটিপি, ইউপিআই পিন, সিভিভি, পাসওয়ার্ড বা স্ক্রিন-শেয়ার কোড কাউকে দেবেন না।\n২) অজানা লিংকে ক্লিক করবেন না — অফিসিয়াল ঠিকানা নিজে টাইপ করুন।\n৩) প্রেরক ও ডোমেইন ভালো করে দেখুন (sbi-online-help.xyz-এর মতো মিলিয়ে বানানো নাম বিপদসংকেত)।\n৪) তাড়াহুড়ো, ভয় দেখানো, লটারি, ‘রিফান্ড প্রসেসিং ফি’ বা চাকরির ফি — সাধারণ প্রতারণার চিহ্ন।\n৫) টাকা গেলে সঙ্গে সঙ্গে ব্যাংকের অফিসিয়াল হেল্পলাইনে ফোন করুন ও cybercrime.gov.in / ১৯৩০-এ জানান।\nবার্তাটি স্ক্যামলেন্সে পেস্ট করলে ঝুঁকির চিহ্ন দেখতে পাবেন — এটি লিংক নিজে থেকে খোলে না।",
    bill: "বিল বোঝার উপায়:\n১) আগের ২–৩ মাসের বিলের সঙ্গে তুলনা করুন: ইউনিট, ফিক্সড চার্জ ও ট্যাক্স।\n২) হঠাৎ ইউনিট রেট বাড়া বা নতুন লাইন আইটেম খুঁজুন।\n৩) আনুমানিক রিডিং, দেরির জরিমানা ও দ্বিগুণ চার্জ দেখুন।\n৪) ভুল থাকলে অফিসিয়াল কাস্টমার কেয়ারে জানান ও অভিযোগ নম্বর রাখুন।\nবিলের লেখা বিলবাঁচাও-তে পেস্ট করলে সহজ ব্যাখ্যা ও অস্বাভাবিক ফির সংকেত পাবেন। এটি অনুমান, নিশ্চিত সঞ্চয় বা প্রতারণার প্রমাণ নয়।",
    refund: "রিফান্ড বা অভিযোগ ট্র্যাক করা:\n১) অর্ডার/লেনদেন আইডি, তারিখ, টাকা ও পেমেন্ট পদ্ধতি লিখে রাখুন।\n২) প্রতিবার যোগাযোগে অভিযোগ/রেফারেন্স নম্বর নোট করুন।\n৩) রিফান্ডরাডারে কেস বানান, রিমাইন্ডার দিন ও স্ক্রিনশট রাখুন।\n৪) পরিষ্কার ইমেইল/বার্তার জন্য রিফান্ডরাডারের খসড়া ব্যবহার করুন।\n৫) সমাধান না হলে সরকারি অভিযোগ ব্যবস্থায় জানান (ব্যাংক: RBI ওম্বুডসম্যান; ভোক্তা: ১৯১৫)। রিফান্ডরাডার সরাসরি ব্যাংক বা বিক্রেতার সঙ্গে যুক্ত নয়।",
    lost: "হারানো বা পাওয়া জিনিস:\n১) লস্টলিংকে ক্যাটাগরি, জায়গা, তারিখ ও স্পষ্ট ছবিসহ পোস্ট করুন।\n২) দাবি যাচাই করতে কিছু বিশেষ চিহ্ন গোপন রাখুন।\n৩) আধার/প্যান/ব্যাংক কার্ড হারালে সংশ্লিষ্ট দপ্তর বা ব্যাংককেও জানান।\n৪) চুরি হলে পুলিশে অভিযোগ করুন (যেখানে আছে অনলাইন এফআইআর)।\n৫) প্রকাশ্য জায়গায় দেখা করুন এবং হস্তান্তরের আগে যাচাই করুন।",
    skill: "স্কিলসোয়াপে টাকা ছাড়াই দক্ষতা বিনিময় করা যায়: আপনি কী শেখাতে পারেন (offer) বা কী শিখতে চান (request) পোস্ট করুন, জায়গা ও ক্যাটাগরি দিন, কাছের মানুষের সঙ্গে যোগাযোগ করুন, বার্তা পাঠান ও বিনিময়ের পর রিভিউ দিন। যেমন: গিটার শেখানোর বদলে ইংরেজি বলার অভ্যাস।",
    goal: "ড্রিমম্যাপ দিয়ে লক্ষ্য পরিকল্পনা:\n১) একটি স্পষ্ট লক্ষ্য ও তারিখ লিখুন।\n২) ৩–৬টি মাইলফলকে ভাগ করুন।\n৩) পরের মাইলফলককে ছোট দৈনিক/সাপ্তাহিক কাজে বদলান।\n৪) নিয়মিত অগ্রগতি ট্র্যাক করুন ও কাজ শেষ হলে টিক দিন।\n৫) সপ্তাহে একবার পর্যালোচনা করে পরিকল্পনা বদলান। নিজের পরিকল্পনা বানাতে ড্রিমম্যাপ খুলুন।",
    whatif: "‘যদি এমন হতো’ ধরনের প্রশ্নের জন্য হোয়াটইফ বা প্যারালেলমি ব্যবহার করুন: পরিস্থিতি বা দুটি বিকল্প লিখলে সম্ভাব্য ফলাফল, সুবিধা ও অসুবিধার তালিকা পাবেন। মনে রাখবেন এগুলো সিমুলেশন ও সম্ভাবনা, নিশ্চিত ভবিষ্যদ্বাণী বা তথ্য নয়।",
  },
  hi: {
    greeting: "नमस्कार! मैं बेंगलअसिस्ट सहायक हूँ। सरकारी योजनाएँ, नौकरी, छात्रवृत्ति, आवेदन फ़ॉर्म, ठगी की जाँच, बिल या इस प्लेटफ़ॉर्म के 21 टूल — कुछ भी पूछें।",
    overview: "बेंगलअसिस्ट में 21 मॉड्यूल हैं: एआई सहायक, स्किलस्वैप (कौशल आदान-प्रदान), प्रूफली (प्लेटफ़ॉर्म सत्यापन), नीडरडार (स्थानीय माँग), क्लोनक्राफ्ट (एआई डिजिटल उत्पाद), टाइमकैप्सूल (भविष्य के संदेश), लॉस्टलिंक (खोया-पाया), रिवर्सवर्ल्ड (समुदाय के सवाल), व्हाटइफ (सिमुलेशन), ड्रीममैप (लक्ष्य योजना), पैरेललमी (फ़ैसलों की तुलना), ऑब्जेक्टआईक्यू (वस्तु पहचान), देनएंडनाउ (फ़ोटो तुलना), बिलबचाओ (बिल विश्लेषण), स्कैमलेंस (ठगी जाँच), रिफंडरडार (रिफंड ट्रैकिंग), आचे नाकी (स्थानीय खोज), लाइनफ़्री (डिजिटल कतार), कचराकैश/अगेनबाज़ार (पुनः उपयोग बाज़ार), फ़ॉर्मरक्षक (फ़ॉर्म जाँच) और स्मार्ट सर्विस हब। कोई भी खोलने के लिए ‘सभी सेवाएँ’ देखें।",
    scheme: "सरकारी योजनाएँ — आसान कदम:\n1) सरकारी वेबसाइट (पश्चिम बंगाल: wb.gov.in या myScheme पोर्टल) पर योजना का पेज देखें।\n2) पात्रता (उम्र, आय, निवास, श्रेणी) पहले जाँचें।\n3) दस्तावेज़ तैयार रखें: आधार, बैंक पासबुक, आय प्रमाणपत्र, निवास प्रमाण, फ़ोटो।\n4) सिर्फ़ सरकारी वेबसाइट या दफ़्तर में आवेदन करें; मुफ़्त योजना के लिए एजेंट को पैसे न दें।\n5) आवेदन/संदर्भ नंबर संभालकर रखें और स्थिति देखें।\nदेख सकते हैं: कृषक बंधु, लक्ष्मीर भंडार, आयुष्मान भारत (PM-JAY), पीएम-किसान, वृद्धावस्था/विधवा पेंशन। यह सामान्य जानकारी है — ताज़ा नियम सरकारी पोर्टल पर जाँचें।",
    job: "नौकरी खोजने की सलाह:\n1) पहले सरकारी स्रोत देखें: WB एम्प्लॉयमेंट बैंक, SSC (ssc.gov.in), रेलवे, राज्य PSC और कंपनी के आधिकारिक करियर पेज।\n2) नौकरी के लिए पैसे, ‘रजिस्ट्रेशन फ़ीस’ या ‘ट्रेनिंग डिपॉज़िट’ माँगे तो सावधान रहें — असली नियोक्ता पैसे नहीं माँगते।\n3) एक पेज का रिज़्यूमे साफ़ संपर्क और सच्ची जानकारी के साथ रखें।\n4) आधिकारिक नोटिफ़िकेशन पढ़कर पात्रता, उम्र सीमा और आख़िरी तारीख़ मिलाएँ।\n5) फ़ोटो-हस्ताक्षर की गलतियों से बचने के लिए फ़ॉर्मरक्षक इस्तेमाल करें।",
    scholarship: "छात्रवृत्ति की तैयारी:\n1) योजना तय करें: पश्चिम बंगाल के लिए SVMCM, कन्याश्री, OBC/EBC छात्रवृत्ति; केंद्रीय के लिए scholarships.gov.in (NSP) देखें।\n2) पात्रता मिलाएँ: पारिवारिक आय सीमा, अंक, श्रेणी और कोर्स।\n3) आम तौर पर ज़रूरी: आधार, छात्र के नाम बैंक पासबुक, आय प्रमाणपत्र, मार्कशीट, प्रवेश प्रमाण, पासपोर्ट फ़ोटो।\n4) समय-सीमा से पहले आवेदन करें और आवेदन आईडी रखें।\n5) इस साल की तारीख़ें और नियम सरकारी पोर्टल पर जाँचें। यह सामान्य जानकारी है, सरकारी मंज़ूरी नहीं।",
    form: "आवेदन फ़ॉर्म में गलतियाँ टालने के लिए:\n• नाम और जन्मतिथि आधार/मैट्रिक प्रमाणपत्र से हूबहू मिलाएँ।\n• फ़ोटो: हाल की पासपोर्ट स्टाइल, सादा बैकग्राउंड, चेहरा साफ़; पोर्टल का आकार और फ़ाइल साइज़ मानें।\n• हस्ताक्षर: सफ़ेद कागज़ पर काले/नीले पेन से हस्ताक्षर कर साफ़ क्रॉप करें; साइज़ सीमा रखें।\n• दस्तावेज़ तय फ़ॉर्मैट (आम तौर पर PDF/JPG) में और अधिकतम साइज़ के अंदर अपलोड करें।\n• जमा करने से पहले प्रीव्यू देखें और पुष्टि पेज सेव करें।\nफ़ोटो-हस्ताक्षर माप, चेकलिस्ट और समय-सीमा रिमाइंडर के लिए फ़ॉर्मरक्षक इस्तेमाल करें। इससे गलतियाँ घटती हैं, पर स्वीकृति की गारंटी नहीं।",
    scam: "कुछ संदिग्ध लगे तो:\n1) OTP, UPI PIN, CVV, पासवर्ड या स्क्रीन-शेयर कोड किसी को न दें।\n2) अनजान लिंक पर क्लिक न करें — आधिकारिक पता ख़ुद टाइप करें।\n3) भेजने वाले और डोमेन को ध्यान से देखें (sbi-online-help.xyz जैसे मिलते-जुलते नाम ख़तरे की निशानी हैं)।\n4) जल्दबाज़ी, डराना, लॉटरी, ‘रिफंड प्रोसेसिंग फ़ीस’ या नौकरी की फ़ीस — आम ठगी के संकेत।\n5) पैसे चले जाएँ तो तुरंत बैंक की आधिकारिक हेल्पलाइन पर कॉल करें और cybercrime.gov.in / 1930 पर बताएँ।\nसंदेश को स्कैमलेंस में पेस्ट करें — यह लिंक अपने आप नहीं खोलता।",
    bill: "बिल समझने के तरीके:\n1) पिछले 2–3 महीनों के बिल से तुलना करें: यूनिट, फ़िक्स्ड चार्ज और टैक्स।\n2) यूनिट रेट में अचानक बढ़ोतरी या नए लाइन आइटम देखें।\n3) अनुमानित रीडिंग, देर से भुगतान का जुर्माना और दोहरा शुल्क देखें।\n4) गड़बड़ी हो तो आधिकारिक कस्टमर केयर से संपर्क करें और शिकायत नंबर रखें।\nबिल का टेक्स्ट बिलबचाओ में पेस्ट करें — आसान भाषा में विवरण और असामान्य फ़ीस के संकेत मिलेंगे। यह अनुमान है, पक्की बचत या ठगी का सबूत नहीं।",
    refund: "रिफंड या शिकायत ट्रैक करना:\n1) ऑर्डर/लेन-देन आईडी, तारीख़, रक़म और भुगतान का तरीक़ा लिखें।\n2) हर बार संपर्क पर शिकायत/संदर्भ नंबर नोट करें।\n3) रिफंडरडार में केस बनाएँ, रिमाइंडर लगाएँ और स्क्रीनशॉट रखें।\n4) साफ़ ईमेल/संदेश के लिए रिफंडरडार का ड्राफ़्ट इस्तेमाल करें।\n5) हल न होने पर आधिकारिक शिकायत माध्यम से आगे बढ़ें (बैंक: RBI ऑम्बुड्समैन; उपभोक्ता: 1915)। रिफंडरडार सीधे बैंक या विक्रेता से जुड़ा नहीं है।",
    lost: "खोई या मिली चीज़:\n1) लॉस्टलिंक पर श्रेणी, जगह, तारीख़ और साफ़ फ़ोटो के साथ पोस्ट करें।\n2) दावा जाँचने के लिए कुछ ख़ास निशान गुप्त रखें।\n3) आधार/पैन/बैंक कार्ड खो जाए तो संबंधित दफ़्तर या बैंक को भी बताएँ।\n4) चोरी हो तो पुलिस शिकायत करें (जहाँ हो, ऑनलाइन FIR)।\n5) सार्वजनिक जगह पर मिलें और सौंपने से पहले पुष्टि करें।",
    skill: "स्किलस्वैप में बिना पैसे के कौशल बाँटे जाते हैं: आप क्या सिखा सकते हैं (offer) या क्या सीखना चाहते हैं (request) पोस्ट करें, जगह और श्रेणी जोड़ें, आस-पास के लोगों से जुड़ें, संदेश भेजें और अनुभव के बाद समीक्षा दें। जैसे: गिटार सिखाने के बदले अंग्रेज़ी बोलने का अभ्यास।",
    goal: "ड्रीममैप से लक्ष्य की योजना:\n1) एक साफ़ लक्ष्य और तारीख़ लिखें।\n2) 3–6 पड़ावों में बाँटें।\n3) अगले पड़ाव को छोटे दैनिक/साप्ताहिक कामों में बदलें।\n4) नियमित प्रगति ट्रैक करें और पूरे काम टिक करें।\n5) हफ़्ते में एक बार समीक्षा कर योजना बदलें। अपनी योजना बनाने के लिए ड्रीममैप खोलें।",
    whatif: "‘क्या होता अगर’ जैसे सवालों के लिए व्हाटइफ या पैरेललमी इस्तेमाल करें: परिस्थिति या दो विकल्प लिखें और संभावित परिणाम, फ़ायदे-नुक़सान की सूची पाएँ। याद रखें ये सिमुलेशन और संभावनाएँ हैं, पक्की भविष्यवाणी या तथ्य नहीं।",
  },
};

function matchModule(q: string) {
  const s = q.toLowerCase();
  return MODULES.find((m) => {
    if (s.includes(m.slug)) return true;
    return (Object.keys(m.name) as Array<"en" | "bn" | "hi">).some((l) => s.includes(m.name[l].toLowerCase()));
  });
}

/**
 * Offline helper: deterministic, keyword-based guidance in the user's language.
 * No network request, no fabricated live data.
 */
export function localAnswer(question: string, items?: Item[]): string {
  const lang = detectLang(question);
  const q = question.toLowerCase().trim();

  if (!q || /^(hi|hello|hey|hii+|namaskar|নমস্কার|হাই|नमस्ते|हेलो)/.test(q)) {
    return ANSWERS[lang].greeting;
  }

  const mod = matchModule(q);
  if (mod) {
    const base = `**${mod.name[lang]}** — ${mod.tagline[lang]}\n\n${mod.desc[lang]}\n\n→ /tools/${mod.slug}/`;
    const list = (items || []).filter((i) => i.module === mod.slug).slice(0, 3);
    if (list.length && lang === "en") {
      return `${base}\n\nLatest public entries:\n${list.map((i) => `• ${i.title}${i.location ? ` (${i.location})` : ""}`).join("\n")}`;
    }
    return base;
  }

  let topic: Topic = "overview";
  const order: Array<Exclude<Topic, "greeting" | "overview">> = ["scam", "refund", "scholarship", "scheme", "job", "form", "bill", "lost", "whatif", "goal", "skill"];
  for (const tp of order) {
    if (TOPIC_WORDS[tp].some((w) => q.includes(w))) {
      topic = tp;
      break;
    }
  }
  const tail =
    lang === "bn"
      ? "\n\n(সহায়ক মোড: উত্তর প্ল্যাটফর্মের বিল্ট-ইন নির্দেশনা থেকে; জরুরি তথ্য অফিসিয়াল সূত্রে যাচাই করুন।)"
      : lang === "hi"
      ? "\n\n(सहायक मोड: जवाब प्लेटफ़ॉर्म की अंतर्निहित जानकारी से; अहम जानकारी आधिकारिक स्रोत से जाँचें।)"
      : "\n\n(Helper mode: built-in platform guidance. Verify important details on official sources.)";
  return ANSWERS[lang][topic] + tail;
}

export function findModule(slug: string) {
  return MODULE_BY_SLUG[slug];
}
