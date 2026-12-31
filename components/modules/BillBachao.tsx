"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, FileText, ReceiptText, Save, Trash2 } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import { aiComplete } from "@/lib/ai";
import { addItem, deleteItem, listItems, logActivity } from "@/lib/store";
import type { Item } from "@/lib/types";
import { Badge, Button, EmptyState, Notice, Spinner, cardCls, inputCls } from "@/components/ui";
import { clampText, cn, fmtDate } from "@/lib/utils";

type Cat = "energy" | "fixed" | "tax" | "penalty" | "other" | "total" | "ignore";

const CAT_WORDS: Array<{ cat: Cat; words: string[] }> = [
  { cat: "total", words: ["total", "amount due", "net payable", "bill amount", "মোট", "দেয়", "कुल", "देय"] },
  { cat: "penalty", words: ["late", "penalty", "surcharge", "delay", "জরিমানা", "বিলম্ব", "विलंब", "जुर्माना"] },
  { cat: "tax", words: ["tax", "gst", "vat", "cess", "কর", "टैक्स"] },
  { cat: "fixed", words: ["fixed", "demand charge", "meter rent", "service charge", "ধার্য", "মিটার ভাড়া", "फ़िक्स्ड", "मीटर किराया"] },
  { cat: "energy", words: ["unit", "kwh", "energy charge", "consumption", "ইউনিট", "বিদ্যুৎ", "यूनिट", "बिजली"] },
  { cat: "other", words: ["other", "misc", "adjustment", "অন্যান্য", "अन्य"] },
];

const CAT_LABEL: Record<Cat, { en: string; bn: string; hi: string }> = {
  energy: { en: "Energy / usage", bn: "বিদ্যুৎ / ব্যবহার", hi: "ऊर्जा / खपत" },
  fixed: { en: "Fixed charges", bn: "নির্ধারিত চার্জ", hi: "फ़िक्स्ड शुल्क" },
  tax: { en: "Tax", bn: "কর", hi: "कर" },
  penalty: { en: "Late fee / penalty", bn: "দেরির জরিমানা", hi: "देर का जुर्माना" },
  other: { en: "Other / misc", bn: "অন্যান্য", hi: "अन्य" },
  total: { en: "Total", bn: "মোট", hi: "कुल" },
  ignore: { en: "Info", bn: "তথ্য", hi: "जानकारी" },
};

type Line = { label: string; amount: number; cat: Cat };
type Analysis = {
  lines: Line[];
  total: number;
  units: number | null;
  flags: string[];
  categories: Record<string, number>;
  hasExplicitTotal: boolean;
};

function extractAmount(line: string): number | null {
  const cleaned = line.replace(/(\d),(\d{2,3})/g, "$1$2");
  const matches = cleaned.match(/(?:₹|rs\.?|inr)?\s*\d+(?:\.\d{1,2})?/gi);
  if (!matches || matches.length === 0) return null;
  const nums = matches
    .map((m) => Number(m.replace(/[^\d.]/g, "")))
    .filter((n) => isFinite(n) && n > 0);
  if (nums.length === 0) return null;
  // pick the last number on the line (usually the amount column)
  return nums[nums.length - 1];
}

export function analyzeBill(text: string): Analysis {
  const rawLines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const lines: Line[] = [];
  const flags: string[] = [];
  let total = 0;
  let hasExplicitTotal = false;
  let units: number | null = null;

  const unitMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:units?|kwh|ইউনিট|यूनिट)/i);
  if (unitMatch) units = Number(unitMatch[1]);

  for (const raw of rawLines) {
    const lower = raw.toLowerCase();
    let cat: Cat = "ignore";
    for (const c of CAT_WORDS) {
      if (c.words.some((w) => lower.includes(w))) {
        cat = c.cat;
        break;
      }
    }
    const amount = extractAmount(raw);
    if (amount === null) continue;
    const label = raw.replace(/[₹]/g, "").slice(0, 90);
    if (cat === "total") {
      total = amount;
      hasExplicitTotal = true;
      lines.push({ label, amount, cat });
      continue;
    }
    if (cat === "ignore") {
      // lines that look like dates / meter readings are skipped unless they carry a currency or 2-decimal amount
      if (!/(₹|rs\.?|inr)/i.test(raw) && !/\.\d{2}\b/.test(raw)) continue;
      cat = "other";
    }
    lines.push({ label, amount, cat });
  }

  const chargeLines = lines.filter((l) => l.cat !== "total" && l.cat !== "ignore");
  if (!hasExplicitTotal) total = chargeLines.reduce((s, l) => s + l.amount, 0);

  const categories: Record<string, number> = {};
  for (const l of chargeLines) categories[l.cat] = (categories[l.cat] || 0) + l.amount;

  if (!hasExplicitTotal && chargeLines.length > 0) flags.push("No clear 'Total' line was found — the total shown is only the sum of detected amounts.");
  if (!unitMatch) flags.push("Could not detect units (kWh) — check the usage section of the bill.");
  if (/estimated|anumanit|আনুমানিক|अनुमानित/i.test(text)) flags.push("This bill may use an estimated reading. Check the meter reading yourself.");
  const penalty = lines.find((l) => l.cat === "penalty");
  if (penalty) flags.push(`A late fee / surcharge of about ${penalty.amount} was detected — check the due date and whether it applies.`);
  const other = lines.find((l) => l.cat === "other");
  if (other) flags.push(`An 'other/misc' charge was detected (${other.amount}) — ask the provider what it is for.`);
  // duplicate detection
  const seen = new Map<string, number>();
  for (const l of chargeLines) {
    const key = `${l.cat}|${l.amount}`;
    if (seen.has(key)) {
      flags.push(`Two lines have the same category and amount (${l.amount}) — check for a duplicate charge.`);
      break;
    }
    seen.set(key, 1);
  }
  if (chargeLines.length === 0) flags.push("Could not read any charge amounts. Paste the bill text with numbers on separate lines.");
  return { lines, total, units, flags, categories, hasExplicitTotal };
}

const SAMPLE = `West Bengal Electricity Bill — Sample
Consumer: 123456789
Billing Month: December 2026
Meter Reading: 15420
Units Consumed: 180 kWh
Energy Charge 180 units      ₹ 1,215.00
Fixed Charge                 ₹ 110.00
Meter Rent                   ₹ 25.00
Electricity Tax              ₹ 85.50
Late Payment Surcharge       ₹ 50.00
Total Amount Due             ₹ 1,485.50
Due Date: 15 Jan 2027`;

export function BillBachaoModule() {
  const { t, p, lang } = useI18n();
  const { user } = useAuth();
  const { toast } = useToast();
  const [text, setText] = useState("");
  const [prevText, setPrevText] = useState("");
  const [showPrev, setShowPrev] = useState(false);
  const [res, setRes] = useState<Analysis | null>(null);
  const [prevRes, setPrevRes] = useState<Analysis | null>(null);
  const [aiNote, setAiNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setItems(await listItems("billbachao"));
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const mine = items.filter((i) => user && i.owner_id === user.id);

  function run() {
    if (!text.trim()) {
      toast(p("Paste the bill text first.", "আগে বিলের লেখা পেস্ট করুন।", "पहले बिल का टेक्स्ट पेस्ट करें।"), "err");
      return;
    }
    const cur = analyzeBill(text);
    setRes(cur);
    setPrevRes(prevText.trim() ? analyzeBill(prevText) : null);
    setAiNote("");
    if (cur.lines.length === 0) {
      toast(p("No amounts found — paste numeric lines from the bill.", "কোনো টাকা দেখানো অঙ্ক পাওয়া যায়নি — বিলের সংখ্যাযুক্ত লাইন পেস্ট করুন।", "कोई रक़म नहीं मिली — बिल की संख्या वाली लाइनें पेस्ट करें।"), "err");
    }
  }

  async function explainWithAI() {
    if (!res) return;
    setBusy(true);
    try {
      const r = await aiComplete(
        `Explain this bill analysis in simple ${lang === "bn" ? "Bengali" : lang === "hi" ? "Hindi" : "English"}. Total: ${res.total}, units: ${res.units ?? "unknown"}, flags: ${res.flags.join("; ") || "none"}. Lines: ${res.lines.map((l) => `${l.label} (${l.cat})`).join(" | ")}. Do not promise savings or claim fraud. Suggest 3 practical questions to ask the provider.`,
        "You are BillBachao, a careful bill-explanation assistant. Never promise savings, never declare fraud; only point out what to verify."
      );
      if (r) setAiNote(r.text);
      else toast(p("AI explanation is not configured yet — local analysis is shown above.", "এআই ব্যাখ্যা এখনো চালু হয়নি — উপরে স্থানীয় বিশ্লেষণ দেখানো হয়েছে।", "एआई व्याख्या अभी चालू नहीं है — ऊपर स्थानीय विश्लेषण दिखाया गया है।"), "err");
    } finally {
      setBusy(false);
    }
  }

  async function saveReport() {
    if (!user) {
      toast(t("common_login_required"), "err");
      return;
    }
    if (!res) return;
    try {
      const title = `Bill report — ${new Date().toLocaleDateString("en-IN")}`;
      await addItem(
        {
          module: "billbachao",
          title,
          description: `Total ≈ ${res.total.toFixed(2)}${res.units ? ` · ${res.units} units` : ""} · ${res.flags.length} flag(s)`,
          data: {
            total: res.total,
            units: res.units,
            flags: res.flags,
            lines: res.lines.slice(0, 30),
            categories: res.categories,
            prevTotal: prevRes?.total ?? null,
            prevUnits: prevRes?.units ?? null,
          },
        },
        { id: user.id, name: user.name }
      );
      logActivity(user.id, `BillBachao report saved (total ≈ ${res.total.toFixed(0)})`);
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

  const catEntries = res ? Object.entries(res.categories).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]) : [];

  return (
    <div className="space-y-6">
      <div className={cn(cardCls, "space-y-3 p-5")}>
        <div className="flex items-center gap-2 text-sm font-semibold">
          <ReceiptText className="h-4 w-4 text-violet-300" /> {p("Paste your bill text", "আপনার বিলের লেখা পেস্ট করুন", "अपने बिल का टेक्स्ट पेस्ट करें")}
        </div>
        <textarea className={cn(inputCls, "min-h-[150px] font-mono text-xs leading-relaxed")} value={text} onChange={(e) => setText(e.target.value)} placeholder={p("Copy the numbers and charge names from your bill and paste here…", "বিল থেকে সংখ্যা ও চার্জের নাম কপি করে এখানে পেস্ট করুন…", "बिल से संख्याएँ और शुल्क के नाम कॉपी कर यहाँ पेस्ट करें…")} />
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.03] px-3 py-1.5 text-xs text-slate-200 hover:bg-white/[0.06]">
            <FileText className="h-3.5 w-3.5" /> {p("Upload .txt", ".txt আপলোড", ".txt अपलोड")}
            <input
              type="file"
              accept=".txt,text/plain"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                if (f.size > 200 * 1024) { toast(p("File too large (max 200 KB).", "ফাইল অনেক বড় (সর্বোচ্চ ২০০ KB)।", "फ़ाइल बहुत बड़ी (अधिकतम 200 KB)।"), "err"); return; }
                f.text().then((tx) => setText(tx)).catch(() => toast(t("common_error"), "err"));
              }}
            />
          </label>
          <button onClick={() => setText(SAMPLE)} className="rounded-lg border border-white/12 bg-white/[0.03] px-3 py-1.5 text-xs text-slate-300 hover:bg-white/[0.06]">
            {p("Try a sample bill", "নমুনা বিল দেখুন", "नमूना बिल आज़माएँ")}
          </button>
          <button onClick={() => setShowPrev((v) => !v)} className="rounded-lg border border-white/12 bg-white/[0.03] px-3 py-1.5 text-xs text-slate-300 hover:bg-white/[0.06]">
            {showPrev ? p("Hide previous bill", "আগের বিল লুকান", "पिछला बिल छिपाएँ") : p("+ Compare previous bill", "+ আগের বিলের সঙ্গে তুলনা", "+ पिछले बिल से तुलना")}
          </button>
        </div>
        {showPrev && (
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted">{p("Previous bill text (optional, for comparison)", "আগের বিলের লেখা (ঐচ্ছিক, তুলনার জন্য)", "पिछले बिल का टेक्स्ट (वैकल्पिक, तुलना हेतु)")}</label>
            <textarea className={cn(inputCls, "min-h-[110px] font-mono text-xs leading-relaxed")} value={prevText} onChange={(e) => setPrevText(e.target.value)} />
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <Button onClick={run} disabled={busy}>{busy ? <Spinner /> : <ReceiptText className="h-4 w-4" />} {t("common_analyze")}</Button>
          <Button variant="ghost" onClick={() => { setText(""); setPrevText(""); setRes(null); setPrevRes(null); setAiNote(""); }}>{t("common_clear")}</Button>
        </div>
        <p className="text-[11px] text-slate-500">
          {p(
            "Works on copied text (not photos/PDFs). The analysis is an estimate to help you ask better questions — it is not proof of fraud and does not guarantee savings.",
            "কপি করা লেখায় কাজ করে (ছবি/PDF নয়)। বিশ্লেষণ একটি অনুমান, ভালো প্রশ্ন করতে সাহায্য করে — প্রতারণার প্রমাণ নয়, সঞ্চয়ের নিশ্চয়তাও নয়।",
            "कॉपी किए टेक्स्ट पर चलता है (फ़ोटो/PDF पर नहीं)। विश्लेषण एक अनुमान है — ठगी का सबूत नहीं और बचत की गारंटी नहीं।"
          )}
        </p>
      </div>

      {res && (
        <div className="anim-fade-up space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className={cn(cardCls, "p-4")}>
              <p className="text-[11px] text-muted">{p("Estimated total", "আনুমানিক মোট", "अनुमानित कुल")}</p>
              <p className="mt-1 text-2xl font-extrabold">₹{res.total.toFixed(2)}</p>
            </div>
            <div className={cn(cardCls, "p-4")}>
              <p className="text-[11px] text-muted">{p("Units detected", "শনাক্ত ইউনিট", "पहचानी यूनिट")}</p>
              <p className="mt-1 text-2xl font-extrabold">{res.units ?? "—"}</p>
            </div>
            <div className={cn(cardCls, "p-4")}>
              <p className="text-[11px] text-muted">{p("Charge lines read", "পড়া চার্জ লাইন", "पढ़ी गई शुल्क लाइनें")}</p>
              <p className="mt-1 text-2xl font-extrabold">{res.lines.filter((l) => l.cat !== "total").length}</p>
            </div>
          </div>

          {prevRes && (
            <div className={cn(cardCls, "p-4")}>
              <h3 className="text-sm font-semibold">{p("Comparison with previous bill", "আগের বিলের সঙ্গে তুলনা", "पिछले बिल से तुलना")}</h3>
              <div className="mt-2 flex flex-wrap gap-x-8 gap-y-1 text-sm">
                <span>
                  {p("Total", "মোট", "कुल")}: {prevRes.total.toFixed(2)} → {res.total.toFixed(2)}{" "}
                  <span className={res.total > prevRes.total ? "text-amber-300" : "text-emerald-300"}>
                    ({res.total >= prevRes.total ? "+" : ""}{(res.total - prevRes.total).toFixed(2)})
                  </span>
                </span>
                {res.units != null && prevRes.units != null && (
                  <span>
                    {p("Units", "ইউনিট", "यूनिट")}: {prevRes.units} → {res.units} ({res.units >= prevRes.units ? "+" : ""}{(res.units - prevRes.units).toFixed(1)})
                  </span>
                )}
              </div>
            </div>
          )}

          {catEntries.length > 0 && (
            <div className={cn(cardCls, "p-5")}>
              <h3 className="text-sm font-semibold">{p("Where the money goes", "টাকা কোথায় যাচ্ছে", "पैसा कहाँ जा रहा है")}</h3>
              <div className="mt-3 space-y-2.5">
                {catEntries.map(([cat, val]) => (
                  <div key={cat}>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="text-slate-200">{CAT_LABEL[cat as Cat]?.[lang] || cat}</span>
                      <span className="text-muted">₹{val.toFixed(2)} · {res.total > 0 ? Math.round((val / res.total) * 100) : 0}%</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-white/8">
                      <div className="h-full rounded-full bg-gradient-to-r from-violet to-brand" style={{ width: `${res.total > 0 ? Math.min(100, (val / res.total) * 100) : 0}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className={cn(cardCls, "p-5")}>
            <h3 className="text-sm font-semibold">{p("Flags to check", "যাচাই করার বিষয়", "जाँचने वाली बातें")}</h3>
            {res.flags.length === 0 ? (
              <p className="mt-2 flex items-center gap-2 text-xs text-emerald-300"><CheckCircle2 className="h-4 w-4" /> {p("No unusual pattern detected in the text you pasted.", "আপনার পেস্ট করা লেখায় অস্বাভাবিক কিছু ধরা পড়েনি।", "आपके पेस्ट किए टेक्स्ट में असामान्य कुछ नहीं मिला।")}</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {res.flags.map((f, i) => (
                  <li key={i} className="flex gap-2 rounded-lg border border-amber-400/20 bg-amber-500/[0.07] px-3 py-2 text-xs leading-relaxed text-amber-100">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {f}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {res.lines.length > 0 && (
            <div className={cn(cardCls, "overflow-hidden")}>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-white/8 bg-white/[0.03] text-[11px] uppercase tracking-wider text-slate-400">
                    <tr>
                      <th className="px-4 py-2.5">{p("Line from bill", "বিলের লাইন", "बिल की लाइन")}</th>
                      <th className="px-4 py-2.5">{t("common_category")}</th>
                      <th className="px-4 py-2.5 text-right">{p("Amount", "টাকা", "रक़म")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {res.lines.map((l, i) => (
                      <tr key={i} className="border-b border-white/5 last:border-0">
                        <td className="max-w-[280px] truncate px-4 py-2 text-slate-200">{l.label}</td>
                        <td className="px-4 py-2"><Badge tone={l.cat === "penalty" ? "amber" : l.cat === "total" ? "green" : "slate"}>{CAT_LABEL[l.cat][lang]}</Badge></td>
                        <td className="px-4 py-2 text-right font-medium text-slate-100">₹{l.amount.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="ghost" size="sm" onClick={explainWithAI} disabled={busy}>
              {busy ? <Spinner /> : null} {p("Explain in simple words (AI)", "সহজ ভাষায় ব্যাখ্যা (এআই)", "आसान शब्दों में समझाएँ (एआई)")}
            </Button>
            <Button size="sm" onClick={saveReport} disabled={!user}>{!user ? t("common_signin") : <><Save className="h-3.5 w-3.5" /> {p("Save report", "রিপোর্ট সেভ করুন", "रिपोर्ट सेव करें")}</>}</Button>
          </div>
          {aiNote && <div className={cn(cardCls, "p-5")}><pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-200">{aiNote}</pre></div>}
        </div>
      )}

      <div className="space-y-3">
        <h2 className="text-lg font-bold">{p("Saved bill reports", "সেভ করা বিল রিপোর্ট", "सेव बिल रिपोर्ट")}</h2>
        {loading ? (
          <div className="flex items-center gap-2 text-sm text-muted"><Spinner /> {t("common_loading")}</div>
        ) : !user || mine.length === 0 ? (
          <EmptyState icon={ReceiptText} title={t("module_no_items")} sub={!user ? t("common_login_required") : undefined} />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {mine.map((it) => {
              const open = openId === it.id;
              return (
                <article key={it.id} className={cn(cardCls, "p-4")}>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold">{it.title}</h3>
                    <button onClick={() => remove(it)} className="text-slate-500 hover:text-rose-300"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                  <p className="mt-1 text-xs text-muted">{it.description}</p>
                  {open && (
                    <ul className="mt-2 space-y-1 text-[11px] text-amber-100/90">
                      {(Array.isArray(it.data?.flags) ? it.data.flags : []).map((f: string, i: number) => (
                        <li key={i}>• {f}</li>
                      ))}
                      {(!it.data?.flags || it.data.flags.length === 0) && <li>• {p("No flags.", "কোনো সতর্কতা নেই।", "कोई चेतावनी नहीं।")}</li>}
                    </ul>
                  )}
                  <div className="mt-2 flex items-center gap-2">
                    <button onClick={() => setOpenId(open ? null : it.id)} className="rounded-lg border border-white/10 px-2.5 py-1 text-xs text-slate-200 hover:bg-white/5">
                      {open ? p("Hide flags", "সতর্কতা লুকান", "चेतावनियाँ छिपाएँ") : p("View flags", "সতর্কতা দেখুন", "चेतावनियाँ देखें")}
                    </button>
                    <span className="ml-auto text-[10px] text-slate-500">{fmtDate(it.created_at)}</span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
