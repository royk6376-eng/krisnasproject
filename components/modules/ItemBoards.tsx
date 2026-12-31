"use client";

import { ItemBoard } from "@/components/ItemBoard";
import { useI18n } from "@/lib/i18n";

const SKILL_CATS = ["Music", "Language", "Education", "Coding", "Design", "Cooking", "Tailoring", "Photography", "Repair", "Sports", "Other"];
const LOST_CATS = ["Phone", "Wallet", "Documents", "Keys", "Bag", "Electronics", "Clothing", "Jewellery", "Other"];
const REUSE_CATS = ["Furniture", "Electronics", "Books", "Clothes", "Vehicles", "Household", "Scrap", "Other"];
const LOCAL_CATS = ["Grocery", "Hardware", "Electronics", "Pharmacy", "Clothing", "Food", "Repair", "Tuition", "Services", "Other"];

export function SkillSwapModule() {
  const { p } = useI18n();
  return (
    <ItemBoard
      module="skillswap"
      categories={SKILL_CATS}
      categoryLabel={p("Skill area", "দক্ষতার ক্ষেত্র", "कौशल क्षेत्र")}
      fields={[
        {
          name: "kind",
          label: p("Type", "ধরন", "प्रकार"),
          type: "select",
          required: true,
          inCard: true,
          options: [
            { value: "offer", label: p("Offer — I can teach", "দিচ্ছি — আমি শেখাতে পারি", "दे रहा/रही हूँ — सिखा सकता/सकती हूँ") },
            { value: "request", label: p("Request — I want to learn", "চাই — আমি শিখতে চাই", "चाहता/चाहती हूँ — सीखना है") },
          ],
        },
        { name: "want", label: p("In return / what I want", "বিনিময়ে / যা চাই", "बदले में / जो चाहिए"), type: "text", placeholder: p("e.g. Spoken English practice", "যেমন: ইংরেজি বলার অভ্যাস", "जैसे: अंग्रेज़ी बोलने का अभ्यास"), inCard: true },
        {
          name: "level",
          label: p("Level", "স্তর", "स्तर"),
          type: "select",
          inCard: true,
          options: [
            { value: "beginner", label: p("Beginner", "শুরুর ধাপ", "शुरुआती") },
            { value: "intermediate", label: p("Intermediate", "মাঝারি", "मध्यम") },
            { value: "advanced", label: p("Advanced", "উন্নত", "उन्नत") },
          ],
        },
      ]}
      defaultStatus="open"
      statusOptions={[
        { value: "open", label: p("Open", "খোলা", "खुला") },
        { value: "resolved", label: p("Matched", "মিল হয়েছে", "मिलान हुआ") },
      ]}
    />
  );
}

export function LostLinkModule() {
  const { p } = useI18n();
  return (
    <ItemBoard
      module="lostlink"
      categories={LOST_CATS}
      categoryLabel={p("Item category", "জিনিসের ধরন", "वस्तु की श्रेणी")}
      fields={[
        {
          name: "kind",
          label: p("Lost or found?", "হারানো না পাওয়া?", "खोया या पाया?"),
          type: "select",
          required: true,
          inCard: true,
          options: [
            { value: "lost", label: p("Lost item", "হারানো জিনিস", "खोई वस्तु") },
            { value: "found", label: p("Found item", "পাওয়া জিনিস", "मिली वस्तु") },
          ],
        },
        { name: "photo", label: p("Photo (optional)", "ছবি (ঐচ্ছিক)", "फ़ोटो (वैकल्पिक)"), type: "image" },
        { name: "when", label: p("When did it happen?", "কখন ঘটেছে?", "कब हुआ?"), type: "text", placeholder: p("e.g. today 6 pm, near gate 3", "যেমন: আজ সন্ধ্যা ৬টা, ৩ নম্বর গেটের কাছে", "जैसे: आज शाम 6 बजे, गेट 3 के पास"), inCard: true },
        { name: "identify", label: p("How can the owner verify? (keep a detail private)", "দাবিদার কীভাবে যাচাই করবে? (একটি বিশেষ চিহ্ন গোপন রাখুন)", "दावेदार कैसे पुष्टि करे? (एक ख़ास निशान गुप्त रखें)"), type: "textarea" },
      ]}
      defaultStatus="open"
      statusOptions={[
        { value: "open", label: p("Open", "খোলা", "खुला") },
        { value: "resolved", label: p("Returned", "ফেরত দেওয়া হয়েছে", "लौटा दिया") },
      ]}
    />
  );
}

export function KachraCashModule() {
  const { p } = useI18n();
  return (
    <ItemBoard
      module="kachracash"
      categories={REUSE_CATS}
      categoryLabel={p("Item category", "জিনিসের ধরন", "वस्तु की श्रेणी")}
      fields={[
        {
          name: "listing",
          label: p("Listing type", "তালিকার ধরন", "लिस्टिंग प्रकार"),
          type: "select",
          required: true,
          inCard: true,
          options: [
            { value: "sell", label: p("Sell", "বিক্রি", "बेचना") },
            { value: "buy", label: p("Buy (wanted)", "কিনতে চাই", "खरीदना") },
            { value: "repair", label: p("Repair service", "মেরামত", "मरम्मत") },
            { value: "donate", label: p("Donate / free", "দান / বিনামূল্যে", "दान / मुफ़्त") },
            { value: "recycle", label: p("Recycle / scrap pickup", "রিসাইকেল / স্ক্র্যাপ", "रीसाइक्लिंग / स्क्रैप") },
          ],
        },
        { name: "price", label: p("Price (if any)", "দাম (যদি থাকে)", "क़ीमत (अगर हो)"), type: "text", placeholder: p("e.g. ₹1,200 or Free", "যেমন: ₹১,২০০ বা ফ্রি", "जैसे: ₹1,200 या मुफ़्त"), inCard: true },
        {
          name: "condition",
          label: p("Condition", "অবস্থা", "हालत"),
          type: "select",
          inCard: true,
          options: [
            { value: "new", label: p("New", "নতুন", "नया") },
            { value: "like_new", label: p("Like new", "প্রায় নতুন", "लगभग नया") },
            { value: "good", label: p("Good", "ভালো", "अच्छा") },
            { value: "fair", label: p("Fair", "মাঝারি", "ठीक-ठाक") },
            { value: "needs_repair", label: p("Needs repair", "মেরামত দরকার", "मरम्मत चाहिए") },
          ],
        },
        { name: "photo", label: p("Photo (optional)", "ছবি (ঐচ্ছিক)", "फ़ोटो (वैकल्पिक)"), type: "image" },
      ]}
      defaultStatus="open"
      statusOptions={[
        { value: "open", label: p("Available", "উপলব্ধ", "उपलब्ध") },
        { value: "reserved", label: p("Reserved", "রিজার্ভ", "आरक्षित") },
        { value: "completed", label: p("Done", "সম্পন্ন", "पूरा") },
      ]}
    />
  );
}

export function AcheNakiModule() {
  const { p } = useI18n();
  return (
    <ItemBoard
      module="achenaki"
      categories={LOCAL_CATS}
      categoryLabel={p("Category", "ক্যাটাগরি", "श्रेणी")}
      fields={[
        {
          name: "kind",
          label: p("Listing kind", "তালিকার ধরন", "लिस्टिंग प्रकार"),
          type: "select",
          required: true,
          inCard: true,
          options: [
            { value: "shop", label: p("Shop / business", "দোকান / ব্যবসা", "दुकान / व्यवसाय") },
            { value: "product", label: p("Product", "পণ্য", "उत्पाद") },
            { value: "service", label: p("Service", "সেবা", "सेवा") },
          ],
        },
        { name: "business", label: p("Business name", "ব্যবসার নাম", "व्यवसाय का नाम"), type: "text", inCard: true },
        { name: "contact", label: p("Contact (phone / address)", "যোগাযোগ (ফোন / ঠিকানা)", "संपर्क (फ़ोन / पता)"), type: "text" },
        {
          name: "availability",
          label: p("Availability (business-provided)", "স্টকের অবস্থা (ব্যবসার দেওয়া তথ্য)", "उपलब्धता (व्यवसाय द्वारा)"),
          type: "select",
          inCard: true,
          options: [
            { value: "in_stock", label: p("In stock / available", "স্টকে আছে / উপলব্ধ", "स्टॉक में है / उपलब्ध") },
            { value: "ask", label: p("Ask before visiting", "যাওয়ার আগে জেনে নিন", "जाने से पहले पूछें") },
            { value: "out_of_stock", label: p("Out of stock", "স্টকে নেই", "स्टॉक में नहीं") },
          ],
        },
      ]}
      defaultStatus="open"
      statusOptions={[
        { value: "open", label: p("Listed", "তালিকাভুক্ত", "सूचीबद्ध") },
        { value: "closed", label: p("Closed", "বন্ধ", "बंद") },
      ]}
    />
  );
}
