"use client";

import Link from "next/link";
import { FileText, Scale } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { Notice, PageHero, cardCls } from "@/components/ui";
import { cn } from "@/lib/utils";

export default function TermsPage() {
  const { t, p } = useI18n();

  const sections: Array<{ title: string; body?: string[]; list?: string[] }> = [
    {
      title: p("1. Acceptance of these terms", "১. শর্তাবলিতে সম্মতি", "1. इन शर्तों की स्वीकृति"),
      body: [
        p(
          "By opening or using BengalAssist (the “platform”, available at krisnasproject.omnexlab.site and its GitHub Pages mirror), you agree to these Terms of Use and the Privacy Policy. If you do not agree, please do not use the platform.",
          "বেঙ্গলঅ্যাসিস্ট (the “প্ল্যাটফর্ম”, krisnasproject.omnexlab.site ও তার GitHub Pages মিররে উপলব্ধ) খুললে বা ব্যবহার করলে আপনি এই ব্যবহারের শর্তাবলি ও গোপনীয়তা নীতিতে সম্মত হচ্ছেন। সম্মত না হলে প্ল্যাটফর্ম ব্যবহার করবেন না।",
          "बेंगलअसिस्ट (the “प्लेटफ़ॉर्म”, krisnasproject.omnexlab.site और उसके GitHub Pages मिरर पर उपलब्ध) खोलने या उपयोग करने पर आप इन उपयोग शर्तों और गोपनीयता नीति से सहमत होते हैं। सहमत न हों तो प्लेटफ़ॉर्म का उपयोग न करें।"
        ),
      ],
    },
    {
      title: p("2. What BengalAssist is", "২. বেঙ্গলঅ্যাসিস্ট কী", "2. बेंगलअसिस्ट क्या है"),
      body: [
        p(
          "BengalAssist is a free collection of 21 self-help tools: an AI assistant, notice and bill explainers, goal planning, community boards for skills, lost items, local needs, reuse listings, queues and verification requests, and document/image checkers. It is an independent open-source project, not a government portal, bank, employer, recruitment agency or law firm.",
          "বেঙ্গলঅ্যাসিস্ট ২১টি বিনামূল্যের স্ব-সহায়ক টুলের সংগ্রহ: এআই সহায়ক, নোটিশ ও বিল ব্যাখ্যা, লক্ষ্য পরিকল্পনা, দক্ষতা-হারানো জিনিস-স্থানীয় চাহিদা-পুনর্ব্যবহার-লাইন-যাচাইয়ের কমিউনিটি বোর্ড এবং নথি/ছবি যাচাই। এটি একটি স্বাধীন ওপেন-সোর্স প্রকল্প — সরকারি পোর্টাল, ব্যাংক, নিয়োগকর্তা, নিয়োগ সংস্থা বা আইনি প্রতিষ্ঠান নয়।",
          "बेंगलअसिस्ट 21 मुफ़्त स्व-सहायता टूल का संग्रह है: एआई सहायक, नोटिस व बिल व्याख्या, लक्ष्य योजना, कौशल-खोई चीज़ें-स्थानीय ज़रूरतें-पुनःउपयोग-कतार-सत्यापन के समुदाय बोर्ड और दस्तावेज़/तस्वीर जाँच। यह एक स्वतंत्र ओपन-सोर्स प्रोजेक्ट है — सरकारी पोर्टल, बैंक, नियोक्ता, भर्ती एजेंसी या विधि फ़र्म नहीं।"
        ),
      ],
    },
    {
      title: p("3. No professional advice", "৩. পেশাদার পরামর্শ নয়", "3. पेशेवर सलाह नहीं"),
      body: [
        p(
          "Nothing on BengalAssist is legal, financial, tax, medical, engineering or career advice. Scheme names, eligibility, fees, deadlines, bill calculations, refund guidance and scam verdicts are educational helpers and may be incomplete or out of date. Always verify on the official government or company website, or consult a qualified professional, before acting or paying money.",
          "বেঙ্গলঅ্যাসিস্টের কিছুই আইনি, আর্থিক, কর, চিকিৎসা, প্রযুক্তিগত বা কর্মজীবনের পরামর্শ নয়। প্রকল্পের নাম, যোগ্যতা, ফি, শেষ তারিখ, বিলের হিসাব, রিফান্ড নির্দেশনা ও প্রতারণার সিদ্ধান্ত শিক্ষামূলক সহায়ক এবং অসম্পূর্ণ বা পুরোনো হতে পারে। কিছু করার বা টাকা দেওয়ার আগে সর্বদা সরকারি বা কোম্পানির অফিসিয়াল ওয়েবসাইটে যাচাই করুন, বা যোগ্য পেশাদারের পরামর্শ নিন।",
          "बेंगलअसिस्ट पर कुछ भी कानूनी, वित्तीय, कर, चिकित्सा, तकनीकी या करियर सलाह नहीं है। योजनाओं के नाम, पात्रता, शुल्क, समय-सीमा, बिल गणना, रिफ़ंड मार्गदर्शन और ठगी के निर्णय शैक्षिक सहायक हैं और अधूरे या पुराने हो सकते हैं। कुछ करने या पैसा देने से पहले हमेशा आधिकारिक सरकारी या कंपनी वेबसाइट पर पुष्टि करें, या योग्य पेशेवर से सलाह लें।"
        ),
      ],
    },
    {
      title: p("4. AI, estimates and simulations", "৪. এআই, অনুমান ও সিমুলেশন", "4. एआई, अनुमान और सिमुलेशन"),
      body: [
        p(
          "AI assistant replies, BillBachao findings, ScamLens risk scores, RefundRadar outcomes, DreamMap projections, WhatIf comparisons, TimeCapsule prompts, CloneCraft drafts, ReverseWorld summaries and ObjectIQ labels are generated or estimated automatically. They can be wrong, biased or incomplete. Treat them as a starting point, never as a guarantee or final decision.",
          "এআই সহায়কের উত্তর, BillBachao-র ফল, ScamLens-এর ঝুঁকির স্কোর, RefundRadar-এর সম্ভাবনা, DreamMap-এর অনুমান, WhatIf তুলনা, TimeCapsule প্রশ্ন, CloneCraft খসড়া, ReverseWorld সারসংক্ষেপ ও ObjectIQ লেবেল স্বয়ংক্রিয়ভাবে তৈরি বা অনুমিত। সেগুলো ভুল, পক্ষপাতদুষ্ট বা অসম্পূর্ণ হতে পারে। শুরু হিসেবে দেখুন, কখনো নিশ্চয়তা বা চূড়ান্ত সিদ্ধান্ত হিসেবে নয়।",
          "एआई सहायक के जवाब, BillBachao के निष्कर्ष, ScamLens के जोखिम स्कोर, RefundRadar की संभावनाएँ, DreamMap के अनुमान, WhatIf तुलना, TimeCapsule प्रश्न, CloneCraft ड्राफ़्ट, ReverseWorld सारांश और ObjectIQ लेबल अपने आप बनाए या अनुमानित होते हैं। वे ग़लत, पक्षपाती या अधूरे हो सकते हैं। उन्हें शुरुआत मानें, कभी गारंटी या अंतिम निर्णय नहीं।"
        ),
      ],
    },
    {
      title: p("5. Specific module limits", "৫. নির্দিষ্ট মডিউলের সীমা", "5. विशिष्ट मॉड्यूल की सीमाएँ"),
      list: [
        p("Proofly: a badge means the platform reviewed the submitted details. It is not a government, legal, identity or business registration certificate, and it creates no legal warranty.", "প্রুফলি: ব্যাজ মানে প্ল্যাটফর্ম জমা দেওয়া তথ্য দেখেছে। এটি সরকারি, আইনি, পরিচয় বা ব্যবসা নিবন্ধনের সার্টিফিকেট নয় এবং কোনো আইনি ওয়ারেন্টি দেয় না।", "प्रूफली: बैज का अर्थ प्लेटफ़ॉर्म ने जमा जानकारी देखी। यह सरकारी, कानूनी, पहचान या व्यवसाय पंजीकरण प्रमाणपत्र नहीं है और कोई कानूनी वारंटी नहीं देता।"),
        p("LineFree: queues, tokens, slots and wait times are managed by the businesses or users who create them. The platform does not verify the business and wait times are estimates from an average set by the creator.", "লাইনফ্রি: লাইন, টোকেন, স্লট ও অপেক্ষার সময় যিনি তৈরি করেন সেই ব্যবসা বা ব্যবহারকারী পরিচালনা করেন। প্ল্যাটফর্ম ব্যবসা যাচাই করে না এবং অপেক্ষার সময় স্রষ্টার দেওয়া গড় থেকে অনুমান।", "लाइनफ़्री: कतार, टोकन, स्लॉट और प्रतीक्षा समय बनाने वाला व्यवसाय या उपयोगकर्ता संभालता है। प्लेटफ़ॉर्म व्यवसाय सत्यापित नहीं करता और प्रतीक्षा समय निर्माता के औसत से अनुमान है।"),
        p("NeedRadar: demand signals are community opinions, not market research or investment advice.", "নিডরাডার: চাহিদার সংকেত কমিউনিটির মত, বাজার গবেষণা বা বিনিয়োগ পরামর্শ নয়।", "नीडरडार: माँग के संकेत समुदाय की राय हैं, बाज़ार शोध या निवेश सलाह नहीं।"),
        p("SkillSwap, LostLink, KachraCash / AgainBazar, AcheNaki: listings are posted by users. We do not inspect goods, guarantee ownership or mediate payments. Meet in safe public places and pay only after checking.", "স্কিলসোয়াপ, লস্টলিংক, কাচরাক্যাশ / অ্যাগেইনবাজার, আচে নাকি: বিজ্ঞাপন ব্যবহারকারীরা দেন। আমরা জিনিস পরীক্ষা করি না, মালিকানা নিশ্চিত করি না, পেমেন্ট মধ্যস্থতা করি না। নিরাপদ প্রকাশ্য জায়গায় দেখা করুন ও দেখে তবেই টাকা দিন।", "स्किलस्वैप, लॉस्टलिंक, कचराकैश / अगेनबाज़ार, आचे नाकी: लिस्टिंग उपयोगकर्ता डालते हैं। हम सामान जाँचते नहीं, मालिकाना हक़ की गारंटी नहीं देते, भुगतान में मध्यस्थता नहीं करते। सुरक्षित सार्वजनिक जगह पर मिलें और देखकर ही भुगतान करें।"),
        p("FormRakshak: image checks are based on presets and the numbers you enter. Always compare with the official notification; acceptance of a form is decided only by the concerned authority.", "ফর্মরক্ষক: ছবি যাচাই প্রিসেট ও আপনার দেওয়া সংখ্যার ভিত্তিতে। সর্বদা অফিসিয়াল নোটিফিকেশনের সঙ্গে মিলিয়ে নিন; ফর্ম গৃহীত হওয়ার সিদ্ধান্ত শুধু সংশ্লিষ্ট কর্তৃপক্ষ নেয়।", "फ़ॉर्मरक्षक: तस्वीर जाँच प्रीसेट और आपकी दी संख्याओं पर आधारित है। हमेशा आधिकारिक नोटिफ़िकेशन से मिलाएँ; फ़ॉर्म स्वीकार होने का निर्णय केवल संबंधित प्राधिकरण करता है।"),
        p("ObjectIQ: image labels are machine guesses from a general model and may misidentify people, plants, medicines or objects. Never rely on it for medical, safety or legal decisions.", "ObjectIQ: ছবির লেবেল সাধারণ মডেলের যান্ত্রিক অনুমান, যা মানুষ, গাছ, ওষুধ বা জিনিস ভুল চিনতে পারে। চিকিৎসা, নিরাপত্তা বা আইনি সিদ্ধান্তে এর উপর নির্ভর করবেন না।", "ObjectIQ: तस्वीर के लेबल सामान्य मॉडल के मशीनी अनुमान हैं, जो लोग, पौधे, दवाएँ या चीज़ें ग़लत पहचान सकते हैं। चिकित्सा, सुरक्षा या कानूनी निर्णयों में इस पर भरोसा न करें।"),
      ],
    },
    {
      title: p("6. Your account and content", "৬. আপনার অ্যাকাউন্ট ও কনটেন্ট", "6. आपका खाता और कंटेंट"),
      body: [
        p(
          "You are responsible for your account and for what you post. Keep your password private and do not reuse your bank password. You keep ownership of content you create; by posting publicly you give BengalAssist a non-exclusive licence to display and store it so the module works. You confirm your posts are lawful, truthful to the best of your knowledge, and do not violate anyone's privacy or intellectual property.",
          "আপনার অ্যাকাউন্ট ও আপনার পোস্টের দায়িত্ব আপনার। পাসওয়ার্ড গোপন রাখুন এবং ব্যাংকের পাসওয়ার্ড পুনর্ব্যবহার করবেন না। আপনি যা বানান তার মালিকানা আপনারই থাকে; প্রকাশ্যে পোস্ট করলে বেঙ্গলঅ্যাসিস্টকে তা দেখানো ও সংরক্ষণের অ-একচেটিয়া অনুমতি দেন যাতে মডিউলটি কাজ করে। আপনি নিশ্চিত করছেন আপনার পোস্ট আইনসম্মত, আপনার জানামতে সত্য এবং কারো গোপনীয়তা বা মেধাস্বত্ব লঙ্ঘন করে না।",
          "अपने खाते और अपनी पोस्ट की ज़िम्मेदारी आपकी है। पासवर्ड निजी रखें और बैंक पासवर्ड दोबारा इस्तेमाल न करें। आप जो बनाते हैं उसका स्वामित्व आपका रहता है; सार्वजनिक रूप से पोस्ट करने पर आप बेंगलअसिस्ट को उसे दिखाने व संग्रहीत करने का गैर-विशिष्ट लाइसेंस देते हैं ताकि मॉड्यूल काम करे। आप पुष्टि करते हैं कि आपकी पोस्ट कानूनी है, आपकी जानकारी में सच्ची है और किसी की निजता या बौद्धिक संपदा का उल्लंघन नहीं करती।"
        ),
        p(
          "You can delete your entries at any time from the module or Dashboard. Deleting removes them from the active listing; copies may remain in backups for a limited period.",
          "যেকোনো সময় মডিউল বা ড্যাশবোর্ড থেকে আপনার এন্ট্রি মুছতে পারেন। মুছলে সক্রিয় তালিকা থেকে সরে যায়; সীমিত সময়ের জন্য ব্যাকআপে কপি থাকতে পারে।",
          "अपनी एंट्री कभी भी मॉड्यूल या डैशबोर्ड से हटा सकते हैं। हटाने पर वे सक्रिय सूची से चली जाती हैं; सीमित समय के लिए बैकअप में प्रतियाँ रह सकती हैं।"
        ),
      ],
    },
    {
      title: p("7. Acceptable use", "৭. গ্রহণযোগ্য ব্যবহার", "7. स्वीकार्य उपयोग"),
      body: [p("You must not:", "আপনি অবশ্যই করবেন না:", "आपको नहीं करना चाहिए:")],
      list: [
        p("Post fake jobs, loan offers, phishing links, scams or misleading scheme claims.", "ভুয়া চাকরি, ঋণের প্রস্তাব, ফিশিং লিংক, প্রতারণা বা বিভ্রান্তিকর প্রকল্পের দাবি পোস্ট করা।", "नक़ली नौकरी, ऋण प्रस्ताव, फ़िशिंग लिंक, ठगी या भ्रामक योजना दावे पोस्ट करना।"),
        p("Upload or type anyone's OTP, PIN, password, card number, Aadhaar/PAN or private documents.", "কারো ওটিপি, পিন, পাসওয়ার্ড, কার্ড নম্বর, আধার/প্যান বা ব্যক্তিগত নথি আপলোড বা লেখা।", "किसी का OTP, PIN, पासवर्ड, कार्ड नंबर, आधार/PAN या निजी दस्तावेज़ अपलोड या लिखना।"),
        p("Harass, threaten, impersonate, dox, spam, scrape, or attempt to break the platform's security or other users' data.", "হয়রানি, হুমকি, ছদ্মবেশ, ডক্সিং, স্প্যাম, স্ক্র্যাপিং, বা প্ল্যাটফর্মের নিরাপত্তা বা অন্যের তথ্য ভাঙার চেষ্টা।", "परेशान करना, धमकाना, नक़ल करना, डॉक्सिंग, स्पैम, स्क्रैपिंग, या प्लेटफ़ॉर्म की सुरक्षा या दूसरों का डेटा तोड़ने की कोशिश।"),
        p("Post illegal goods, weapons, drugs, gambling, adult content, hate speech or anything barred by Indian law.", "অবৈধ পণ্য, অস্ত্র, মাদক, জুয়া, প্রাপ্তবয়স্ক কনটেন্ট, ঘৃণামূলক বক্তব্য বা ভারতীয় আইনে নিষিদ্ধ কিছু পোস্ট করা।", "अवैध सामान, हथियार, नशा, जुआ, वयस्क सामग्री, घृणा भाषण या भारतीय कानून में वर्जित कुछ भी पोस्ट करना।"),
        p("Use bots or scripts to mass-create accounts, inflate votes or overload the service.", "বট বা স্ক্রিপ্ট দিয়ে দলবেঁধে অ্যাকাউন্ট বানানো, ভোট বাড়ানো বা সেবা চাপে ফেলা।", "बॉट या स्क्रिप्ट से बड़ी संख्या में खाते बनाना, वोट बढ़ाना या सेवा पर बोझ डालना।"),
      ],
    },
    {
      title: p("8. Moderation and removal", "৮. নিয়ন্ত্রণ ও অপসারণ", "8. नियंत्रण और हटाना"),
      body: [
        p(
          "Admins may remove content or verification badges that break these terms, look fraudulent, or expose personal data. Verification badges are reviewed manually; rejection does not create a right to appeal beyond submitting a new, clearer request. In demo mode, moderation tools act only on this browser's storage.",
          "এই শর্ত ভাঙা, প্রতারণামূলক দেখানো বা ব্যক্তিগত তথ্য ফাঁস করা কনটেন্ট বা যাচাই ব্যাজ অ্যাডমিনরা সরিয়ে দিতে পারেন। যাচাই ব্যাজ হাতে পর্যালোচনা হয়; প্রত্যাখ্যান হলে নতুন স্পষ্ট অনুরোধ ছাড়া আপিলের অধিকার তৈরি হয় না। ডেমো মোডে নিয়ন্ত্রণ সরঞ্জাম শুধু এই ব্রাউজারের স্টোরেজে কাজ করে।",
          "इन शर्तों का उल्लंघन करने, ठगी जैसी दिखने या निजी डेटा उजागर करने वाला कंटेंट या सत्यापन बैज एडमिन हटा सकते हैं। सत्यापन बैज हाथ से देखे जाते हैं; अस्वीकृति पर नए साफ़ अनुरोध से आगे अपील का अधिकार नहीं बनता। डेमो मोड में नियंत्रण उपकरण केवल इसी ब्राउज़र के स्टोरेज पर काम करते हैं।"
        ),
      ],
    },
    {
      title: p("9. Availability and third-party links", "৯. প্রাপ্যতা ও তৃতীয় পক্ষের লিংক", "9. उपलब्धता और तृतीय-पक्ष लिंक"),
      body: [
        p(
          "The platform is provided “as is” and “as available”. It may be unavailable during maintenance, hosting outages or GitHub Pages limits. Features may change or be added. Links to official portals, GitHub, TensorFlow model CDNs or other sites are for convenience; we do not control them and are not responsible for their content, availability or privacy practices.",
          "প্ল্যাটফর্ম “যেমন আছে” ও “যতটা পাওয়া যায়” ভিত্তিতে দেওয়া। রক্ষণাবেক্ষণ, হোস্টিং বিভ্রাট বা GitHub Pages সীমার কারণে অনুপলব্ধ থাকতে পারে। ফিচার বদলাতে বা যোগ হতে পারে। সরকারি পোর্টাল, GitHub, TensorFlow মডেল CDN বা অন্য সাইটের লিংক সুবিধার জন্য; আমরা সেগুলো নিয়ন্ত্রণ করি না এবং তাদের কনটেন্ট, প্রাপ্যতা বা গোপনীয়তা নীতির দায় নিই না।",
          "प्लेटफ़ॉर्म “जैसा है” और “जितना उपलब्ध है” के आधार पर दिया गया है। रखरखाव, होस्टिंग बाधा या GitHub Pages सीमा के कारण अनुपलब्ध हो सकता है। सुविधाएँ बदल या जुड़ सकती हैं। आधिकारिक पोर्टल, GitHub, TensorFlow मॉडल CDN या अन्य साइटों के लिंक सुविधा के लिए हैं; हम उन्हें नियंत्रित नहीं करते और उनके कंटेंट, उपलब्धता या गोपनीयता प्रथाओं के ज़िम्मेदार नहीं हैं।"
        ),
      ],
    },
    {
      title: p("10. Limitation of liability", "১০. দায়ের সীমা", "10. दायित्व की सीमा"),
      body: [
        p(
          "To the maximum extent permitted by law, BengalAssist, its maintainer and contributors are not liable for any direct, indirect, incidental or consequential loss — including missed deadlines, rejected forms, lost money, fraud losses, or decisions based on AI output, estimates, user posts or unavailable features. Your sole remedy is to stop using the platform.",
          "আইন যতটা অনুমোদন করে, বেঙ্গলঅ্যাসিস্ট, এর রক্ষণাবেক্ষক ও অবদানকারীরা কোনো প্রত্যক্ষ, পরোক্ষ, আকস্মিক বা ফলাফলজনিত ক্ষতির দায় নন — যেমন শেষ তারিখ হাতছাড়া, ফর্ম প্রত্যাখ্যাত, টাকার ক্ষতি, প্রতারণার ক্ষতি, বা এআই ফল, অনুমান, ব্যবহারকারীর পোস্ট বা অনুপলব্ধ ফিচারের ভিত্তিতে নেওয়া সিদ্ধান্ত। একমাত্র প্রতিকার হলো প্ল্যাটফর্ম ব্যবহার বন্ধ করা।",
          "कानून जितना अनुमति देता है, बेंगलअसिस्ट, उसके संचालक और योगदानकर्ता किसी प्रत्यक्ष, अप्रत्यक्ष, आकस्मिक या परिणामी नुक़सान के उत्तरदायी नहीं हैं — जैसे समय-सीमा चूकना, फ़ॉर्म अस्वीकार, पैसे का नुक़सान, ठगी का नुक़सान, या एआई नतीजे, अनुमान, उपयोगकर्ता पोस्ट या अनुपलब्ध सुविधाओं पर आधारित फ़ैसले। एकमात्र उपाय प्लेटफ़ॉर्म का उपयोग बंद करना है।"
        ),
      ],
    },
    {
      title: p("11. Intellectual property", "১১. মেধাস্বত্ব", "11. बौद्धिक संपदा"),
      body: [
        p(
          "The BengalAssist name, design and original code are part of the open repository github.com/royk6376-eng/krisnasproject; you may reuse code under the licence stated in that repository. Third-party libraries (Next.js, React, Tailwind CSS, Lucide, TensorFlow.js, MobileNet, Supabase) remain under their own licences. Brand names, scheme names and logos mentioned belong to their respective owners.",
          "বেঙ্গলঅ্যাসিস্ট নাম, ডিজাইন ও মৌলিক কোড খোলা রিপোজিটরি github.com/royk6376-eng/krisnasproject-এর অংশ; রিপোজিটরিতে লেখা লাইসেন্স অনুযায়ী কোড পুনর্ব্যবহার করতে পারেন। তৃতীয় পক্ষের লাইব্রেরি (Next.js, React, Tailwind CSS, Lucide, TensorFlow.js, MobileNet, Supabase) তাদের নিজস্ব লাইসেন্সে থাকে। উল্লিখিত ব্র্যান্ড, প্রকল্পের নাম ও লোগো তাদের নিজ নিজ মালিকের।",
          "बेंगलअसिस्ट नाम, डिज़ाइन और मूल कोड खुले रिपॉज़िटरी github.com/royk6376-eng/krisnasproject का हिस्सा हैं; रिपॉज़िटरी में बताए लाइसेंस के तहत कोड दोबारा इस्तेमाल कर सकते हैं। तृतीय-पक्ष लाइब्रेरी (Next.js, React, Tailwind CSS, Lucide, TensorFlow.js, MobileNet, Supabase) अपने-अपने लाइसेंस में रहती हैं। उल्लिखित ब्रांड, योजना नाम व लोगो उनके अपने मालिकों के हैं।"
        ),
      ],
    },
    {
      title: p("12. Changes, termination and governing law", "১২. পরিবর্তন, বন্ধকরণ ও প্রযোজ্য আইন", "12. बदलाव, समाप्ति और लागू कानून"),
      body: [
        p(
          "These terms may be updated when features change; the updated date appears on this page. Continued use after changes means acceptance. We may suspend or stop the platform or any module at any time. These terms are governed by the laws of India, and disputes are subject to the exclusive jurisdiction of courts in Kolkata, West Bengal. If any provision is unenforceable, the rest stays in force.",
          "ফিচার বদলালে এই শর্ত আপডেট হতে পারে; আপডেটের তারিখ এই পৃষ্ঠায় দেখা যায়। পরিবর্তনের পর ব্যবহার চালিয়ে যাওয়া মানে সম্মতি। যেকোনো সময় প্ল্যাটফর্ম বা কোনো মডিউল স্থগিত বা বন্ধ করা হতে পারে। এই শর্ত ভারতের আইনে পরিচালিত এবং বিরোধ পশ্চিমবঙ্গের কলকাতার আদালতের একচেটিয়া এখতিয়ারে। কোনো ধারা অকার্যকর হলে বাকিগুলি বহাল থাকে।",
          "सुविधाएँ बदलने पर ये शर्तें अपडेट हो सकती हैं; अपडेट की तिथि इस पृष्ठ पर दिखती है। बदलाव के बाद उपयोग जारी रखने का अर्थ स्वीकृति है। हम कभी भी प्लेटफ़ॉर्म या कोई मॉड्यूल निलंबित या बंद कर सकते हैं। ये शर्तें भारत के कानूनों से संचालित हैं और विवाद पश्चिम बंगाल के कोलकाता की अदालतों के अनन्य क्षेत्राधिकार में हैं। कोई प्रावधान अप्रवर्तनीय हो तो बाकी लागू रहते हैं।"
        ),
      ],
    },
  ];

  return (
    <div>
      <PageHero
        eyebrow={p("Legal", "আইনি", "कानूनी")}
        icon={Scale}
        title={t("legal_terms_title")}
        sub={p(
          "The rules for using BengalAssist — written to be read, not hidden.",
          "বেঙ্গলঅ্যাসিস্ট ব্যবহারের নিয়ম — পড়ার জন্য লেখা, লুকানোর জন্য নয়।",
          "बेंगलअसिस्ट उपयोग के नियम — पढ़ने के लिए लिखे, छिपाने के लिए नहीं।"
        )}
      />

      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <p className="mb-6 text-xs text-slate-500">{t("legal_updated")}</p>

        <Notice tone="warn" className="mb-8 flex items-start gap-2">
          <FileText className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            {p(
              "Short version: free helper tools, honest limits, no professional advice, be respectful, never share secrets.",
              "সংক্ষেপে: বিনামূল্যের সহায়ক টুল, সৎ সীমা, পেশাদার পরামর্শ নয়, সম্মান রাখুন, কখনো গোপন তথ্য দেবেন না।",
              "संक्षेप में: मुफ़्त सहायक टूल, ईमानदार सीमाएँ, पेशेवर सलाह नहीं, सम्मान रखें, कभी राज़ न बाँटें।"
            )}
          </span>
        </Notice>

        <div className="space-y-5">
          {sections.map((s) => (
            <section key={s.title} className={cn(cardCls, "p-5 sm:p-6")}>
              <h2 className="text-base font-bold text-ink sm:text-lg">{s.title}</h2>
              {s.body && (
                <div className="mt-3 space-y-3 text-sm leading-relaxed text-slate-300">
                  {s.body.map((b, i) => (
                    <p key={i}>{b}</p>
                  ))}
                </div>
              )}
              {s.list && (
                <ul className={cn("space-y-2 text-sm leading-relaxed text-slate-300", s.body ? "mt-3" : "mt-4")}>
                  {s.list.map((li, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-300" />
                      <span>{li}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        <p className="mt-8 text-center text-xs text-muted">
          <Link href="/privacy/" className="font-semibold text-cyan hover:underline">{t("footer_privacy")}</Link>
          {" · "}
          <Link href="/contact/" className="font-semibold text-cyan hover:underline">{t("footer_contact")}</Link>
        </p>
      </div>
    </div>
  );
}
