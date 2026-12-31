"use client";

import { useCallback, useEffect, useState } from "react";
import { Copy, Download, Save, Sparkles, Trash2, WandSparkles } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import { aiComplete } from "@/lib/ai";
import { addItem, deleteItem, listItems, logActivity } from "@/lib/store";
import type { Item } from "@/lib/types";
import { Badge, Button, EmptyState, Notice, Spinner, cardCls, inputCls } from "@/components/ui";
import { clampText, cn, downloadText, fmtDate } from "@/lib/utils";

const TYPES = [
  { value: "ebook_outline", en: "E-book outline", bn: "ই-বুক আউটলাইন", hi: "ई-बुक आउटलाइन" },
  { value: "product_desc", en: "Product description", bn: "প্রোডাক্ট বিবরণ", hi: "उत्पाद विवरण" },
  { value: "social_post", en: "Social media post", bn: "সোশ্যাল মিডিয়া পোস্ট", hi: "सोशल मीडिया पोस्ट" },
  { value: "study_notes", en: "Study notes", bn: "স্টাডি নোট", hi: "स्टडी नोट्स" },
  { value: "business_plan", en: "Mini business plan", bn: "ছোট বিজনেস প্ল্যান", hi: "छोटा बिज़नेस प्लान" },
];

function localGenerate(type: string, topic: string, audience: string, tone: string): string {
  const aud = audience || "general readers in India";
  const tn = tone || "friendly";
  if (type === "ebook_outline") {
    return `# ${topic}\n### A practical e-book outline for ${aud} (${tn} tone)\n\n## Chapter 1 — Why ${topic} matters\n- The everyday problem\n- Who this book helps\n- What you will learn\n\n## Chapter 2 — Getting started with ${topic}\n- Basic terms explained simply\n- Tools and resources you need\n- First small step\n\n## Chapter 3 — Common mistakes and fixes\n- Mistake 1: waiting for perfect conditions\n- Mistake 2: skipping the basics\n- A simple checklist\n\n## Chapter 4 — A step-by-step plan\n- Week-by-week actions\n- How to track progress\n- When to ask for help\n\n## Chapter 5 — Real-life examples\n- Example 1 from West Bengal\n- Example 2 from another part of India\n- Lessons learned\n\n## Chapter 6 — Next steps\n- 10-point summary\n- Free resources to explore\n- A final 7-day challenge`;
  }
  if (type === "product_desc") {
    return `**${topic}** — made simple.\n\nA clear, practical solution designed for ${aud}.\n\nWhy people like it:\n• Saves time on everyday tasks\n• Easy to understand and use\n• Fair, transparent price\n• Works on any smartphone\n\nWho it is for: ${aud} who want a simple way to get things done without complicated steps.\n\nWhat you get: ${topic} plus clear instructions and support.\n\n👉 Get started today and see the difference.`;
  }
  if (type === "social_post") {
    return `Hook: Stop scrolling — this ${topic} tip can save you time this week.\n\nBody: Most people make ${topic} harder than it needs to be. Here is a simple 3-step way:\n1. Start with the smallest step.\n2. Keep it visible in your daily routine.\n3. Check progress every week.\n\nFor ${aud}. Share this with someone who needs it.\n\nCall to action: Save this post and try step 1 today.\n\n#${topic.replace(/\s+/g, "").slice(0, 24)} #WestBengal #India`;
  }
  if (type === "study_notes") {
    return `# ${topic} — quick study notes\n\n**Overview:**\n${topic} explained in simple words for ${aud}.\n\n**Key points:**\n• Definition and basic idea\n• Important terms and formulas (write the correct ones from your textbook)\n• Common exam questions\n• A real-life example\n\n**Remember:**\n- Revise after 1 day, 3 days and 1 week\n- Explain it aloud to a friend\n\n**Practice questions:**\n1. Define ${topic}.\n2. Give one example of ${topic} from daily life.\n3. Short note: why ${topic} is important.`;
  }
  return `# ${topic} — mini business plan\n\n**Summary:**\n${topic} for ${aud} in West Bengal / India.\n\n**Problem it solves:**\nPeople currently face friction, high cost or lack of information.\n\n**Solution:**\nA simple, affordable offer built around ${topic}.\n\n**Target customer:**\n${aud} in nearby towns and cities; start local before expanding.\n\n**How it makes money:**\n• Direct sales\n• Monthly subscription or service fee\n• Partnerships with local shops\n\n**First 3 steps:**\n1. Talk to 10 potential customers about ${topic}.\n2. Prepare a small pilot offer with a fair price.\n3. Test for 2 weeks and note feedback.\n\n**Risks to watch:**\nCost control, marketing and consistent quality.`;
}

export function CloneCraftModule() {
  const { t, p } = useI18n();
  const { user } = useAuth();
  const { toast } = useToast();
  const [type, setType] = useState("ebook_outline");
  const [topic, setTopic] = useState("");
  const [audience, setAudience] = useState("");
  const [tone, setTone] = useState("friendly");
  const [result, setResult] = useState("");
  const [source, setSource] = useState<"edge" | "local" | null>(null);
  const [busy, setBusy] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState<string | null>(null);
  const [price, setPrice] = useState("");
  const [saving, setSaving] = useState(false);

  const refresh = useCallback(async () => {
    setItems(await listItems("clonecraft"));
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const { lang } = useI18n();
  const typeName = (v: string) => TYPES.find((x) => x.value === v)?.[lang] || v;

  async function generate() {
    const tp = topic.trim();
    if (!tp) {
      toast(p("Enter a topic first.", "আগে একটি বিষয় লিখুন।", "पहले विषय लिखें।"), "err");
      return;
    }
    setBusy(true);
    setSource(null);
    try {
      const label = TYPES.find((x) => x.value === type)?.en || type;
      const prompt = `Create a ${label} about "${tp}" for ${audience || "general readers in India"}. Tone: ${tone}. Write in English, clearly structured, practical and honest. Keep it under 450 words.`;
      const res = await aiComplete(prompt, "You are CloneCraft, an assistant that creates practical digital product content. Always produce well-structured markdown. Do not invent statistics or fake facts.");
      if (res) {
        setResult(res.text);
        setSource("edge");
      } else {
        setResult(localGenerate(type, tp, audience, tone));
        setSource("local");
      }
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    if (!user) {
      toast(t("common_login_required"), "err");
      return;
    }
    if (!result.trim()) return;
    setSaving(true);
    try {
      const title = clampText(`${topic.trim()} — ${TYPES.find((x) => x.value === type)?.en || type}`, 90);
      await addItem(
        {
          module: "clonecraft",
          title,
          description: clampText(result.replace(/\s+/g, " "), 220),
          category: TYPES.find((x) => x.value === type)?.en || type,
          status: "open",
          data: { type, content: result, price: price.trim(), topic: topic.trim() },
        },
        { id: user.id, name: user.name }
      );
      logActivity(user.id, `CloneCraft product created: ${title}`);
      toast(p("Saved to the marketplace.", "মার্কেটপ্লেসে সেভ হয়েছে।", "मार्केटप्लेस में सेव हो गया।"));
      await refresh();
    } catch (e: any) {
      toast(e?.message || t("common_error"), "err");
    } finally {
      setSaving(false);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(result);
      toast(t("common_copied"));
    } catch {
      toast(t("common_error"), "err");
    }
  }

  async function remove(it: Item) {
    if (!window.confirm(t("common_confirm_delete"))) return;
    await deleteItem(it.id);
    await refresh();
    toast(p("Deleted.", "মুছে ফেলা হয়েছে।", "हटा दिया गया।"));
  }

  return (
    <div className="space-y-8">
      <div className={cn(cardCls, "space-y-4 p-5")}>
        <div className="flex items-center gap-2 text-sm font-semibold">
          <WandSparkles className="h-4 w-4 text-violet-300" /> {p("AI creation workspace", "এআই ক্রিয়েশন ওয়ার্কস্পেস", "एआई क्रिएशन वर्कस्पेस")}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted">{p("What do you want to create?", "কী বানাতে চান?", "क्या बनाना है?")}</label>
            <select className={inputCls} value={type} onChange={(e) => setType(e.target.value)}>
              {TYPES.map((x) => (
                <option key={x.value} value={x.value}>
                  {x[lang]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted">{p("Topic", "বিষয়", "विषय")} *</label>
            <input className={inputCls} value={topic} onChange={(e) => setTopic(e.target.value)} placeholder={p("e.g. Smart savings for students", "যেমন: ছাত্রদের স্মার্ট সঞ্চয়", "जैसे: छात्रों की स्मार्ट बचत")} />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted">{p("Audience (optional)", "কাদের জন্য (ঐচ্ছিক)", "किसके लिए (वैकल्पिक)")}</label>
            <input className={inputCls} value={audience} onChange={(e) => setAudience(e.target.value)} placeholder={p("e.g. college students in Kolkata", "যেমন: কলকাতার কলেজ ছাত্রছাত্রী", "जैसे: कोलकाता के कॉलेज छात्र")} />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted">{p("Tone", "সুর", "लहजा")}</label>
            <select className={inputCls} value={tone} onChange={(e) => setTone(e.target.value)}>
              <option value="friendly">{p("Friendly", "বন্ধুসুলভ", "दोस्ताना")}</option>
              <option value="professional">{p("Professional", "পেশাদার", "पेशेवर")}</option>
              <option value="bold">{p("Bold & direct", "সরাসরি ও জোরালো", "सीधा और दमदार")}</option>
            </select>
          </div>
        </div>
        <Button onClick={generate} disabled={busy}>
          {busy ? <Spinner /> : <Sparkles className="h-4 w-4" />}
          {p("Generate content", "কনটেন্ট তৈরি করুন", "कंटेंट बनाएँ")}
        </Button>
      </div>

      {result && (
        <div className={cn(cardCls, "anim-fade-up space-y-3 p-5")}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">{p("Generated draft", "তৈরি হওয়া খসড়া", "बनाया गया ड्राफ़्ट")}</h3>
            {source && <Badge tone={source === "edge" ? "violet" : "amber"}>{source === "edge" ? p("AI", "এআই", "एआई") : p("template helper", "টেমপ্লেট সহায়ক", "टेम्पलेट सहायक")}</Badge>}
          </div>
          <textarea className={cn(inputCls, "min-h-[260px] font-mono text-xs leading-relaxed")} value={result} onChange={(e) => setResult(e.target.value)} />
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="ghost" size="sm" onClick={copy}>
              <Copy className="h-3.5 w-3.5" /> {t("common_copy")}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => downloadText(`${(topic || "product").replace(/\s+/g, "-").toLowerCase()}.md`, result, "text/markdown;charset=utf-8")}>
              <Download className="h-3.5 w-3.5" /> {t("common_download")}
            </Button>
            <input className={cn(inputCls, "w-32 py-1.5 text-xs")} value={price} onChange={(e) => setPrice(e.target.value)} placeholder={p("Price (opt.)", "দাম (ঐচ্ছিক)", "क़ीमत (वैकल्पिक)")} />
            <Button size="sm" onClick={save} disabled={saving || !user} title={!user ? t("common_login_required") : undefined}>
              <Save className="h-3.5 w-3.5" /> {p("Save to marketplace", "মার্কেটপ্লেসে সেভ করুন", "मार्केटप्लेस में सेव करें")}
            </Button>
          </div>
          {!user && <Notice tone="info">{t("module_login_to_post")}</Notice>}
        </div>
      )}

      <div className="space-y-3">
        <h2 className="text-lg font-bold">{p("Digital product marketplace", "ডিজিটাল পণ্যের মার্কেটপ্লেস", "डिजिटल उत्पाद मार्केटप्लेस")}</h2>
        {loading ? (
          <div className="flex items-center gap-2 py-6 text-sm text-muted"><Spinner /> {t("common_loading")}</div>
        ) : items.length === 0 ? (
          <EmptyState icon={WandSparkles} title={t("module_no_items")} />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {items.map((it) => {
              const mine = user && it.owner_id === user.id;
              const open = openId === it.id;
              const content = String(it.data?.content || "");
              return (
                <article key={it.id} className={cn(cardCls, "flex flex-col gap-2 p-5")}>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone="violet">{typeName(it.data?.type) }</Badge>
                    {it.data?.price && <Badge tone="green">{it.data.price}</Badge>}
                  </div>
                  <h3 className="text-base font-semibold">{it.title}</h3>
                  <p className="text-xs leading-relaxed text-muted">{open ? content : clampText(content, 180)}</p>
                  <div className="mt-auto flex flex-wrap items-center gap-2 pt-2 text-[11px] text-slate-400">
                    <span>{it.owner_name}</span>
                    <span>· {fmtDate(it.created_at)}</span>
                    <button onClick={() => setOpenId(open ? null : it.id)} className="ml-auto rounded-lg border border-white/10 px-2.5 py-1 text-xs text-slate-200 hover:bg-white/5">
                      {open ? p("Show less", "কম দেখান", "कम दिखाएँ") : p("Read all", "সব পড়ুন", "पूरा पढ़ें")}
                    </button>
                    <button onClick={() => downloadText(`${it.title.replace(/[^\w\u0980-\u09FF\u0900-\u097F -]/g, "").slice(0, 40) || "product"}.md`, content, "text/markdown;charset=utf-8")} className="rounded-lg border border-white/10 px-2.5 py-1 text-xs text-slate-200 hover:bg-white/5">
                      <Download className="mr-1 inline h-3 w-3" />
                      {t("common_download")}
                    </button>
                    {mine && (
                      <button onClick={() => remove(it)} className="rounded-lg border border-rose-500/25 px-2.5 py-1 text-xs text-rose-200 hover:bg-rose-500/15">
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
      <Notice tone="warn">{t("ai_disclaimer")}</Notice>
    </div>
  );
}
