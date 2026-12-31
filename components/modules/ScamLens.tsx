"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Save, ShieldAlert, ShieldCheck, Trash2 } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import { addItem, deleteItem, listItems, logActivity } from "@/lib/store";
import type { Item } from "@/lib/types";
import { Badge, Button, EmptyState, Notice, Spinner, cardCls, inputCls } from "@/components/ui";
import { clampText, cn, fmtDate } from "@/lib/utils";

type Level = "high" | "medium" | "low";
type Finding = { level: Level; text: string };
type Report = { score: number; verdict: Level; findings: Finding[]; urls: string[] };

const SHORTENERS = ["bit.ly", "tinyurl.com", "t.co", "rb.gy", "goo.gl", "is.gd", "cutt.ly", "shorturl.at", "tiny.cc", "ow.ly", "buff.ly", "rebrand.ly", "t.ly", "lnkd.in", "s.id", "clck.ru"];
const BAD_TLDS = ["xyz", "top", "click", "live", "loan", "work", "gq", "tk", "ml", "cf", "buzz", "icu", "rest", "fit", "monster", "link", "vip", "win", "bet", "pro", "cc", "shop", "site", "online"];
const BRANDS: Record<string, string[]> = {
  sbi: ["sbi.co.in", "onlinesbi.sbi", "sbicard.com"],
  paytm: ["paytm.com", "paytmbank.com"],
  phonepe: ["phonepe.com"],
  gpay: ["google.com", "pay.google.com"],
  amazon: ["amazon.in", "amazon.com"],
  flipkart: ["flipkart.com"],
  irctc: ["irctc.co.in", "irctc.gov.in"],
  uidai: ["uidai.gov.in"],
  aadhaar: ["uidai.gov.in"],
  incometax: ["incometax.gov.in"],
  epfo: ["epfindia.gov.in"],
  upi: ["npci.org.in"],
  rbi: ["rbi.org.in"],
  post: ["indiapost.gov.in"],
  bescom: ["bescom.karnataka.gov.in"],
  wbsedcl: ["wbsedcl.in"],
};

function hostOf(url: string): string | null {
  try {
    const u = new URL(url.includes("://") ? url : `https://${url}`);
    return u.hostname.toLowerCase();
  } catch {
    return null;
  }
}

function matchesDomain(host: string, allowed: string): boolean {
  return host === allowed || host.endsWith(`.${allowed}`);
}

export function scanScam(raw: string): Report {
  const text = raw.trim();
  const findings: Finding[] = [];
  const add = (level: Level, t: string) => {
    if (!findings.some((f) => f.text === t)) findings.push({ level, text: t });
  };
  const lower = text.toLowerCase();

  // Extract URLs / domains without opening them
  const urlRegex = /(?:https?:\/\/|www\.)[^\s<>"')]+|[a-z0-9-]+(?:\.[a-z0-9-]+)+\.(?:com|in|net|org|xyz|top|click|live|loan|work|gq|tk|ml|cf|buzz|icu|info|biz|club|vip|win|bet|shop|online|site|link|co|io|me|app)(?:\/[^\s<>"')]*)?/gi;
  const urls = Array.from(new Set((text.match(urlRegex) || []).filter((u) => !u.includes("@")))).slice(0, 8);

  for (const url of urls) {
    const host = hostOf(url);
    if (!host) continue;
    const bare = host.replace(/^www\./, "");
    if (/^https?:\/\//i.test(url) && url.toLowerCase().startsWith("http://")) add("medium", "A link uses insecure http:// instead of https://");
    if (SHORTENERS.some((s) => matchesDomain(bare, s))) add("high", "A shortened link hides its real destination");
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(bare)) add("high", "A link points directly to an IP address instead of a normal domain");
    if (bare.startsWith("xn--") || bare.includes(".xn--")) add("high", "A link uses punycode (look-alike characters)");
    const tld = bare.split(".").pop() || "";
    if (BAD_TLDS.includes(tld)) add("medium", `A link ends with a high-risk domain extension (.${tld})`);
    for (const [brand, official] of Object.entries(BRANDS)) {
      if (bare.includes(brand) && !official.some((d) => matchesDomain(bare, d))) {
        add("high", `A link looks like the official "${brand}" site but is not on its real domain (${official[0]})`);
      }
    }
    if (bare.includes("gov") && !bare.endsWith(".gov.in") && !bare.endsWith(".gov")) add("high", "A link pretends to be a government site but is not on a .gov.in domain");
    if (bare.includes("-") && Object.keys(BRANDS).some((b) => bare.includes(b))) add("medium", "A hyphens-and-brand style domain is a common phishing pattern");
  }

  // Content signals
  if (/\b(otp|upi\s*pin|pin|cvv|password|passcode)\b|ওটিপি|ও\.টি\.পি|পিন|पासवर्ड|पिन|ओटीपी/i.test(text)) add("high", "The message asks for an OTP, PIN, CVV or password — no genuine bank, company or government office asks for these");
  if (/(anydesk|teamviewer|quick\s*support|screen\s*shar|remote access|রিমোট|स्क्रीन शेयर)/i.test(lower)) add("high", "It mentions remote-access or screen-sharing apps — a common way scammers take over phones");
  if (/(you('| ha)?ve? won|lottery|jackpot|prize|reward|free gift|lucky draw|লটারি|ইনাম|পুরস্কার|जैकपॉट|इनाम|लॉटरी)/i.test(lower)) add("high", "It claims you won a prize or lottery — a classic scam lure");
  if (/(urgent|immediately|within 24|within 2 hours|last chance|account (will be )?(blocked|suspended|closed)|expire|তৎক্ষণাৎ|জরুরি|ব্লক|बंद हो जाएगा|तुरंत|जल्दी करें)/i.test(lower)) add("medium", "It creates urgency or threatens that your account will be blocked");
  if (/(processing fee|registration fee|security deposit|refund fee|advance|টাকা পাঠান|ফি দিন|शुल्क जमा|पैसे भेजें|एडवांस)/i.test(lower)) add("high", "It asks you to pay a fee or send money first");
  if (/(job offer|work from home|part[- ]?time earning|daily income|earn ₹|earn rs|ঘরে বসে আয়|रोज़ कमाएँ)/i.test(lower)) add("medium", "Easy-money or work-from-home offers often lead to fee scams");
  if (/(kyc|update your (account|details)|verify your (account|card)|identity confirm|কেওয়াইসি|केवाईसी)/i.test(lower)) add("medium", "It asks you to update KYC or account details through a link");
  if (/(click here|click this link|tap here|এই লিংকে|লিংকে ক্লিক|इस लिंक पर क्लिक)/i.test(lower)) add("medium", "It pushes you to click a link");
  if (/dear (customer|user|sir\/madam)|প্রিয় গ্রাহক|प्रिय ग्राहक/i.test(lower)) add("low", "It uses a generic greeting instead of your name");
  if (/(guaranteed return|double your money|investment plan|trading tip|crypto profit|নিশ্চিত লাভ|डबल)/i.test(lower)) add("medium", "Promise of guaranteed returns is a common investment scam sign");
  if (/\b\d{10}\b/.test(text) && /(call|whatsapp|phone|ফোন|কল|कॉल)/i.test(lower)) add("low", "It asks you to call or message a phone number — verify it from the official website");
  if (/(gift card|google play code| recharge code|amazon code)/i.test(lower)) add("high", "Gift-card or recharge-code payment requests are almost always scams");

  const weights: Record<Level, number> = { high: 24, medium: 12, low: 5 };
  const score = Math.min(100, findings.reduce((s, f) => s + weights[f.level], 0));
  const verdict: Level = score >= 50 ? "high" : score >= 20 ? "medium" : "low";
  return { score, verdict, findings, urls };
}

const SAMPLE = `Dear customer, your SBI account will be blocked within 24 hours because KYC is pending. Click here to update now: http://sbi-kyc-update.xyz/verify and share the OTP you receive. Pay ₹99 processing fee to keep your account active.`;

export function ScamLensModule() {
  const { t, p } = useI18n();
  const { user } = useAuth();
  const { toast } = useToast();
  const [text, setText] = useState("");
  const [report, setReport] = useState<Report | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setItems(await listItems("scamlens"));
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const mine = items.filter((i) => user && i.owner_id === user.id);

  function run() {
    if (!text.trim()) {
      toast(p("Paste the message or link first.", "আগে বার্তা বা লিংক পেস্ট করুন।", "पहले संदेश या लिंक पेस्ट करें।"), "err");
      return;
    }
    setReport(scanScam(text));
  }

  async function save() {
    if (!user) {
      toast(t("common_login_required"), "err");
      return;
    }
    if (!report) return;
    try {
      await addItem(
        {
          module: "scamlens",
          title: clampText(text.replace(/\s+/g, " "), 70),
          description: `${report.verdict.toUpperCase()} · score ${report.score}/100`,
          data: { score: report.score, verdict: report.verdict, findings: report.findings, snippet: clampText(text, 600) },
        },
        { id: user.id, name: user.name }
      );
      logActivity(user.id, `ScamLens check saved (${report.verdict})`);
      toast(t("common_saved"));
      await refresh();
    } catch (e: any) {
      toast(e?.message || t("common_error"), "err");
    }
  }

  async function remove(it: Item) {
    if (!window.confirm(t("common_confirm_delete"))) return;
    await deleteItem(it.id);
    await refresh();
  }

  const tone = report?.verdict === "high" ? "rose" : report?.verdict === "medium" ? "amber" : "green";
  const verdictText = report
    ? report.verdict === "high"
      ? p("High risk — likely scam", "উচ্চ ঝুঁকি — সম্ভবত প্রতারণা", "ज़्यादा जोखिम — संभवतः ठगी")
      : report.verdict === "medium"
      ? p("Be careful — suspicious signs", "সাবধান — সন্দেহজনক লক্ষণ", "सावधान — संदिग्ध संकेत")
      : p("No common scam signs found", "সাধারণ প্রতারণার চিহ্ন পাওয়া যায়নি", "आम ठगी के संकेत नहीं मिले")
    : "";

  return (
    <div className="space-y-6">
      <div className={cn(cardCls, "space-y-3 p-5")}>
        <div className="flex items-center gap-2 text-sm font-semibold">
          <ShieldAlert className="h-4 w-4 text-rose-300" /> {p("Paste a suspicious message, SMS, WhatsApp text or link", "সন্দেহজনক বার্তা, SMS, হোয়াটসঅ্যাপ লেখা বা লিংক পেস্ট করুন", "संदिग्ध संदेश, SMS, WhatsApp टेक्स्ट या लिंक पेस्ट करें")}
        </div>
        <textarea className={cn(inputCls, "min-h-[130px] text-sm leading-relaxed")} value={text} onChange={(e) => setText(e.target.value)} placeholder={p("Do not click the link — just paste the text here (never share real OTPs or passwords).", "লিংকে ক্লিক করবেন না — শুধু লেখাটি এখানে পেস্ট করুন (আসল ওটিপি বা পাসওয়ার্ড কখনো দেবেন না)।", "लिंक पर क्लिक न करें — सिर्फ़ टेक्स्ट यहाँ पेस्ट करें (असली OTP या पासवर्ड कभी न दें)।")} />
        <div className="flex flex-wrap gap-2">
          <Button onClick={run}><ShieldAlert className="h-4 w-4" /> {p("Check for scam signs", "প্রতারণার চিহ্ন যাচাই করুন", "ठगी के संकेत जाँचें")}</Button>
          <Button variant="ghost" onClick={() => { setText(""); setReport(null); }}>{t("common_clear")}</Button>
          <Button variant="ghost" onClick={() => { setText(SAMPLE); setReport(null); }}>{p("Try an example", "নমুনা দেখুন", "उदाहरण देखें")}</Button>
        </div>
        <Notice tone="info">
          {p(
            "ScamLens reads the text only. It never opens links, never downloads anything and never sends your message anywhere.",
            "স্ক্যামলেন্স শুধু লেখাটি পড়ে। লিংক কখনো খোলে না, কিছু ডাউনলোড করে না এবং আপনার বার্তা কোথাও পাঠায় না।",
            "स्कैमलेंस सिर्फ़ टेक्स्ट पढ़ता है। लिंक कभी नहीं खोलता, कुछ डाउनलोड नहीं करता और आपका संदेश कहीं नहीं भेजता।"
          )}
        </Notice>
      </div>

      {report && (
        <div className="anim-fade-up space-y-4">
          <div className={cn(cardCls, "flex flex-col gap-4 p-5 sm:flex-row sm:items-center")}>
            <div className={cn("grid h-24 w-24 shrink-0 place-items-center rounded-full border-4", report.verdict === "high" ? "border-rose-400/60 bg-rose-500/10" : report.verdict === "medium" ? "border-amber-400/60 bg-amber-500/10" : "border-emerald-400/60 bg-emerald-500/10")}>
              <div className="text-center">
                <p className="text-2xl font-extrabold">{report.score}</p>
                <p className="text-[10px] text-muted">/ 100</p>
              </div>
            </div>
            <div className="flex-1">
              <Badge tone={tone as any}>{verdictText}</Badge>
              <p className="mt-2 text-xs leading-relaxed text-muted">
                {p(
                  "This is a pattern-based check of the pasted text, not a guarantee. Scammers invent new tricks every day.",
                  "এটি পেস্ট করা লেখার ধাঁচ-ভিত্তিক যাচাই, নিশ্চয়তা নয়। প্রতারকেরা প্রতিদিন নতুন কৌশল বানায়।",
                  "यह पेस्ट किए टेक्स्ट की पैटर्न-आधारित जाँच है, गारंटी नहीं। ठग रोज़ नए तरीक़े बनाते हैं।"
                )}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button size="sm" variant="ghost" onClick={save} disabled={!user}><Save className="h-3.5 w-3.5" /> {p("Save to history", "হিস্ট্রিতে সেভ করুন", "इतिहास में सेव करें")}</Button>
              </div>
            </div>
          </div>

          <div className={cn(cardCls, "p-5")}>
            <h3 className="text-sm font-semibold">{p("Warning signs found", "পাওয়া সতর্কতার চিহ্ন", "मिले चेतावनी संकेत")}</h3>
            {report.findings.length === 0 ? (
              <p className="mt-2 flex items-center gap-2 text-xs text-emerald-300"><CheckCircle2 className="h-4 w-4" /> {p("None of the common scam patterns matched. Still verify the sender before acting.", "সাধারণ প্রতারণার কোনো ধাঁচ মেলেনি। তবু কিছু করার আগে প্রেরক যাচাই করুন।", "आम ठगी का कोई पैटर्न नहीं मिला। फिर भी कुछ करने से पहले भेजने वाले की पुष्टि करें।")}</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {report.findings.map((f, i) => (
                  <li key={i} className="flex gap-2.5 rounded-xl border border-white/8 bg-white/[0.03] px-3.5 py-2.5">
                    <AlertTriangle className={cn("mt-0.5 h-4 w-4 shrink-0", f.level === "high" ? "text-rose-400" : f.level === "medium" ? "text-amber-300" : "text-slate-400")} />
                    <div>
                      <Badge tone={f.level === "high" ? "rose" : f.level === "medium" ? "amber" : "slate"}>{f.level === "high" ? p("High", "উচ্চ", "ज़्यादा") : f.level === "medium" ? p("Medium", "মাঝারি", "मध्यम") : p("Low", "কম", "कम")}</Badge>
                      <p className="mt-1 text-xs leading-relaxed text-slate-200">{f.text}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {report.urls.length > 0 && (
              <div className="mt-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{p("Links found (shown as text, not clickable)", "পাওয়া লিংক (লেখা হিসেবে, ক্লিকযোগ্য নয়)", "मिले लिंक (टेक्स्ट के रूप में, क्लिक करने योग्य नहीं)")}</p>
                <ul className="mt-1.5 space-y-1">
                  {report.urls.map((u, i) => (
                    <li key={i} className="break-all rounded-lg border border-white/8 bg-black/25 px-2.5 py-1.5 font-mono text-[11px] text-slate-300">{u}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className={cn(cardCls, "space-y-2 p-5")}>
            <h3 className="flex items-center gap-2 text-sm font-semibold"><ShieldCheck className="h-4 w-4 text-cyan" /> {p("What to do now", "এখন কী করবেন", "अब क्या करें")}</h3>
            <ul className="space-y-1.5 text-xs leading-relaxed text-slate-300">
              <li>• {p("Never share OTP, UPI PIN, CVV, passwords or screen-sharing codes.", "ওটিপি, ইউপিআই পিন, সিভিভি, পাসওয়ার্ড বা স্ক্রিন-শেয়ার কোড কখনো দেবেন না।", "OTP, UPI PIN, CVV, पासवर्ड या स्क्रीन-शेयर कोड कभी साझा न करें।")}</li>
              <li>• {p("Do not open the link. Open the official app or type the official website address yourself.", "লিংক খুলবেন না। অফিসিয়াল অ্যাপ খুলুন বা নিজে অফিসিয়াল ওয়েবসাইটের ঠিকানা টাইপ করুন।", "लिंक न खोलें। आधिकारिक ऐप खोलें या ख़ुद आधिकारिक वेबसाइट का पता टाइप करें।")}</li>
              <li>• {p("If you already paid or shared details, call your bank's official helpline now and report on cybercrime.gov.in or 1930.", "টাকা দিয়ে ফেললে বা তথ্য দিয়ে ফেললে এখনই ব্যাংকের অফিসিয়াল হেল্পলাইনে ফোন করুন এবং cybercrime.gov.in বা ১৯৩০-এ জানান।", "अगर पैसे दे दिए या जानकारी साझा कर दी, तो अभी बैंक की आधिकारिक हेल्पलाइन पर कॉल करें और cybercrime.gov.in या 1930 पर रिपोर्ट करें।")}</li>
            </ul>
          </div>
        </div>
      )}

      <div className="space-y-3">
        <h2 className="text-lg font-bold">{p("Your check history", "আপনার যাচাইয়ের ইতিহাস", "आपका जाँच इतिहास")}</h2>
        {loading ? (
          <div className="flex items-center gap-2 text-sm text-muted"><Spinner /> {t("common_loading")}</div>
        ) : !user || mine.length === 0 ? (
          <EmptyState icon={ShieldAlert} title={t("module_no_items")} sub={!user ? t("common_login_required") : undefined} />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {mine.map((it) => {
              const open = openId === it.id;
              const verdict = String(it.data?.verdict || "low");
              return (
                <article key={it.id} className={cn(cardCls, "p-4")}>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={verdict === "high" ? "rose" : verdict === "medium" ? "amber" : "green"}>{verdict} · {String(it.data?.score ?? 0)}/100</Badge>
                    <span className="ml-auto text-[10px] text-slate-500">{fmtDate(it.created_at)}</span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">{open ? String(it.data?.snippet || "") : it.title}</p>
                  {open && Array.isArray(it.data?.findings) && (
                    <ul className="mt-2 space-y-1 text-[11px] text-slate-400">
                      {it.data.findings.map((f: any, i: number) => (
                        <li key={i}>• [{f.level}] {f.text}</li>
                      ))}
                    </ul>
                  )}
                  <div className="mt-2 flex items-center gap-2">
                    <button onClick={() => setOpenId(open ? null : it.id)} className="rounded-lg border border-white/10 px-2.5 py-1 text-xs text-slate-200 hover:bg-white/5">
                      {open ? p("Hide", "লুকান", "छिपाएँ") : p("View details", "বিস্তারিত দেখুন", "विवरण देखें")}
                    </button>
                    <button onClick={() => remove(it)} className="ml-auto text-slate-500 hover:text-rose-300"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
      <Notice tone="warn">{p("ScamLens is an educational helper, not legal or financial advice.", "স্ক্যামলেন্স একটি শিক্ষামূলক সহায়ক, আইনি বা আর্থিক পরামর্শ নয়।", "स्कैमलेंस एक शैक्षिक सहायक है, कानूनी या वित्तीय सलाह नहीं।")}</Notice>
    </div>
  );
}
