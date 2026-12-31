"use client";

import { useCallback, useEffect, useState } from "react";
import { GitBranch, Save, Sparkles, Split, Trash2 } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import { aiComplete } from "@/lib/ai";
import { addItem, deleteItem, listItems, logActivity } from "@/lib/store";
import type { Item } from "@/lib/types";
import { Badge, Button, EmptyState, Notice, Spinner, cardCls, inputCls } from "@/components/ui";
import { clampText, cn, fmtDate } from "@/lib/utils";

function simLocal(scenario: string, horizon: string): string {
  const s = scenario.trim();
  return `SIMULATION — not a prediction\n\nScenario: ${s}\nTime horizon: ${horizon}\n\nPossible positive outcomes\n• You gain clarity by testing the idea on a small scale.\n• New skills, contacts or options can open up.\n• A short experiment gives real evidence instead of guesses.\n\nPossible risks / costs\n• Time and money spent may be higher than expected.\n• Results depend on factors you do not control.\n• Deciding too fast can skip important checks.\n\nWorth checking before deciding\n• What is the worst realistic outcome, and can you recover from it?\n• Can you test it smaller — one week, one person, one small cost?\n• Who already has experience with this? Ask them two questions.\n• What would make you stop or change the plan?\n\nA small next step\nPick the cheapest 7-day experiment that gives you real information about "${clampText(s, 60)}". Write down what you will measure before you start.`;
}

function parallelLocal(decision: string, a: string, b: string, priorities: string): string {
  const pr = priorities.trim()
    ? priorities.split(/[,\n]+/).map((x) => x.trim()).filter(Boolean)
    : ["Cost", "Time", "Risk", "Long-term benefit"];
  return `AI-STYLE ANALYSIS — possibilities only, not facts\n\nDecision: ${decision}\n\nOption A — ${a}\nPossible advantages:\n• Moves you toward the goal with a familiar path.\n• Easier to explain to family or employers.\nPossible disadvantages / risks:\n• May feel safe but slower.\n• Hidden costs or time commitment need checking.\n\nOption B — ${b}\nPossible advantages:\n• Could bring bigger upside or new opportunities.\n• May fit better if your priorities lean toward growth.\nPossible disadvantages / risks:\n• More uncertainty and a longer adjustment period.\n• Needs a backup plan if things do not go as hoped.\n\nCompare on your priorities\n${pr.map((p) => `• ${p}: score Option A and Option B from 1–5 and note why.`).join("\n")}\n\nQuestions to ask yourself\n• Which option would I regret NOT trying in 3 years?\n• Which choice is reversible? Can I test either option first?\n• What do people I trust with experience say?\n\nNext step\nWrite the 2 biggest unknowns for each option and check them before deciding.`;
}

export function WhatIfModule() {
  const { t, p } = useI18n();
  const { user } = useAuth();
  const { toast } = useToast();
  const [scenario, setScenario] = useState("");
  const [horizon, setHorizon] = useState("1 year");
  const [result, setResult] = useState("");
  const [source, setSource] = useState<"edge" | "local" | null>(null);
  const [busy, setBusy] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const all = await listItems("whatif");
    setItems(all);
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const mine = items.filter((i) => user && i.owner_id === user.id);

  async function run() {
    const s = scenario.trim();
    if (!s) {
      toast(p("Describe your scenario first.", "আগে পরিস্থিতি লিখুন।", "पहले परिदृश्य लिखें।"), "err");
      return;
    }
    setBusy(true);
    try {
      const res = await aiComplete(
        `Simulate possible outcomes for this "what if" scenario over a ${horizon} horizon: "${s}". Structure the answer as: positive possibilities, risks, what to check, and one small experiment. Start with "SIMULATION — not a prediction". Be balanced and never claim certainty.`,
        "You are WhatIf, an honest scenario simulator. You never predict the future or invent facts; you clearly label everything as possibilities and encourage small testable steps."
      );
      if (res) {
        setResult(res.text);
        setSource("edge");
      } else {
        setResult(simLocal(s, horizon));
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
    if (!result) return;
    try {
      await addItem(
        { module: "whatif", title: clampText(scenario.trim(), 90), description: "", category: horizon, data: { scenario: scenario.trim(), horizon, result } },
        { id: user.id, name: user.name }
      );
      logActivity(user.id, `WhatIf scenario saved: ${clampText(scenario.trim(), 50)}`);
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

  return (
    <div className="space-y-6">
      <div className={cn(cardCls, "space-y-3 p-5")}>
        <label className="block text-xs font-medium text-muted">{p("Your what-if question", "আপনার ‘যদি এমন হতো’ প্রশ্ন", "आपका ‘क्या होता अगर’ सवाल")} *</label>
        <textarea className={cn(inputCls, "min-h-[84px]")} value={scenario} onChange={(e) => setScenario(e.target.value)} placeholder={p("e.g. What if I start a small online business while studying?", "যেমন: পড়াশোনার পাশাপাশি ছোট অনলাইন ব্যবসা শুরু করলে কী হতে পারে?", "जैसे: पढ़ाई के साथ छोटा ऑनलाइन व्यवसाय शुरू करूँ तो क्या होगा?")} />
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted">{p("Time horizon", "সময়সীমা", "समय अवधि")}</label>
            <select className={cn(inputCls, "w-auto")} value={horizon} onChange={(e) => setHorizon(e.target.value)}>
              <option value="1 month">{p("1 month", "১ মাস", "1 महीना")}</option>
              <option value="6 months">{p("6 months", "৬ মাস", "6 महीने")}</option>
              <option value="1 year">{p("1 year", "১ বছর", "1 साल")}</option>
              <option value="5 years">{p("5 years", "৫ বছর", "5 साल")}</option>
            </select>
          </div>
          <Button onClick={run} disabled={busy}>
            {busy ? <Spinner /> : <Sparkles className="h-4 w-4" />}
            {p("Simulate", "সিমুলেশন চালান", "सिमुलेशन चलाएँ")}
          </Button>
        </div>
      </div>

      {result && (
        <div className={cn(cardCls, "anim-fade-up space-y-3 p-5")}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-semibold"><GitBranch className="h-4 w-4 text-cyan" /> {p("Simulation result", "সিমুলেশনের ফল", "सिमुलेशन परिणाम")}</h3>
            <div className="flex items-center gap-2">
              <Badge tone="amber">{p("Simulation, not prediction", "সিমুলেশন, ভবিষ্যদ্বাণী নয়", "सिमुलेशन, भविष्यवाणी नहीं")}</Badge>
              {source === "local" && <Badge tone="slate">{p("template helper", "টেমপ্লেট সহায়ক", "टेम्पलेट सहायक")}</Badge>}
            </div>
          </div>
          <textarea className={cn(inputCls, "min-h-[330px] text-xs leading-relaxed")} value={result} onChange={(e) => setResult(e.target.value)} />
          <Button size="sm" variant="ghost" onClick={save} disabled={!user}>
            <Save className="h-3.5 w-3.5" /> {p("Save scenario", "পরিস্থিতি সেভ করুন", "परिदृश्य सेव करें")}
          </Button>
        </div>
      )}

      <div className="space-y-3">
        <h2 className="text-lg font-bold">{p("Your saved scenarios", "আপনার সেভ করা পরিস্থিতি", "आपके सेव परिदृश्य")}</h2>
        {loading ? (
          <div className="flex items-center gap-2 text-sm text-muted"><Spinner /> {t("common_loading")}</div>
        ) : !user || mine.length === 0 ? (
          <EmptyState icon={GitBranch} title={t("module_no_items")} sub={!user ? t("common_login_required") : undefined} />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {mine.map((it) => {
              const open = openId === it.id;
              return (
                <article key={it.id} className={cn(cardCls, "p-5")}>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone="cyan">{it.category}</Badge>
                    <Badge tone="slate">{fmtDate(it.created_at)}</Badge>
                  </div>
                  <h3 className="mt-2 text-sm font-semibold">{it.title}</h3>
                  {open && <p className="mt-2 whitespace-pre-line rounded-xl border border-white/8 bg-white/[0.03] p-3 text-xs leading-relaxed text-slate-300">{String(it.data?.result || "")}</p>}
                  <div className="mt-3 flex items-center gap-2">
                    <button onClick={() => setOpenId(open ? null : it.id)} className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-slate-200 hover:bg-white/5">
                      {open ? p("Hide", "লুকান", "छिपाएँ") : p("View result", "ফল দেখুন", "परिणाम देखें")}
                    </button>
                    <button onClick={() => remove(it)} className="ml-auto rounded-lg border border-rose-500/25 px-2.5 py-1.5 text-xs text-rose-200 hover:bg-rose-500/15">
                      <Trash2 className="h-3 w-3" />
                    </button>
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

export function ParallelMeModule() {
  const { t, p } = useI18n();
  const { user } = useAuth();
  const { toast } = useToast();
  const [decision, setDecision] = useState("");
  const [optA, setOptA] = useState("");
  const [optB, setOptB] = useState("");
  const [priorities, setPriorities] = useState("");
  const [result, setResult] = useState<{ a: string; b: string; notes: string } | null>(null);
  const [raw, setRaw] = useState("");
  const [source, setSource] = useState<"edge" | "local" | null>(null);
  const [busy, setBusy] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setItems(await listItems("parallelme"));
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const mine = items.filter((i) => user && i.owner_id === user.id);

  function splitSections(text: string): { a: string; b: string; notes: string } {
    const idxA = text.indexOf("Option A");
    const idxB = text.indexOf("Option B");
    const idxC = text.indexOf("Compare on your priorities");
    if (idxA >= 0 && idxB > idxA) {
      const a = text.slice(idxA, idxB).replace(/^Option A[^\n]*\n?/, "").trim();
      const b = idxC > idxB ? text.slice(idxB, idxC).replace(/^Option B[^\n]*\n?/, "").trim() : text.slice(idxB).replace(/^Option B[^\n]*\n?/, "").trim();
      const notes = idxC >= 0 ? text.slice(idxC).trim() : "";
      return { a, b, notes };
    }
    return { a: text, b: "", notes: "" };
  }

  async function analyze() {
    if (!decision.trim() || !optA.trim() || !optB.trim()) {
      toast(p("Fill in the decision and both options.", "সিদ্ধান্ত ও দুটি বিকল্প লিখুন।", "निर्णय और दोनों विकल्प भरें।"), "err");
      return;
    }
    setBusy(true);
    try {
      const res = await aiComplete(
        `Compare two options for this decision: "${decision}". Option A: "${optA}". Option B: "${optB}". Priorities: ${priorities || "cost, time, risk, long-term benefit"}. Format with headings exactly: "Option A", "Option B", "Compare on your priorities". Under each option list possible advantages and possible disadvantages. Clearly state it is possibilities, not facts. Be concise.`,
        "You are ParallelMe, an honest decision-comparison assistant. Never pretend to know the future; present balanced possibilities and practical questions."
      );
      const text = res ? res.text : parallelLocal(decision, optA, optB, priorities);
      setSource(res ? "edge" : "local");
      setRaw(text);
      setResult(splitSections(text));
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    if (!user) {
      toast(t("common_login_required"), "err");
      return;
    }
    if (!raw) return;
    try {
      await addItem(
        {
          module: "parallelme",
          title: clampText(decision.trim(), 90),
          description: `${optA} ↔ ${optB}`,
          data: { decision: decision.trim(), optionA: optA.trim(), optionB: optB.trim(), result: raw },
        },
        { id: user.id, name: user.name }
      );
      logActivity(user.id, `ParallelMe comparison: ${clampText(decision.trim(), 50)}`);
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

  return (
    <div className="space-y-6">
      <div className={cn(cardCls, "grid gap-3 p-5 sm:grid-cols-2")}>
        <div className="sm:col-span-2">
          <label className="mb-1.5 block text-xs font-medium text-muted">{p("What decision are you making?", "কী সিদ্ধান্ত নিচ্ছেন?", "क्या फ़ैसला ले रहे हैं?")} *</label>
          <input className={inputCls} value={decision} onChange={(e) => setDecision(e.target.value)} placeholder={p("e.g. Which course should I choose after Class 12?", "যেমন: দ্বাদশের পর কোন কোর্স বেছে নেব?", "जैसे: 12वीं के बाद कौन सा कोर्स चुनूँ?")} />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-muted">{p("Option A", "বিকল্প ক", "विकल्प क")} *</label>
          <input className={inputCls} value={optA} onChange={(e) => setOptA(e.target.value)} />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-muted">{p("Option B", "বিকল্প খ", "विकल्प ख")} *</label>
          <input className={inputCls} value={optB} onChange={(e) => setOptB(e.target.value)} />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1.5 block text-xs font-medium text-muted">{p("What matters to you most? (comma separated, optional)", "আপনার কাছে কী সবচেয়ে গুরুত্বপূর্ণ? (কমা দিয়ে, ঐচ্ছিক)", "आपके लिए सबसे ज़रूरी क्या है? (कॉमा से, वैकल्पिक)")}</label>
          <input className={inputCls} value={priorities} onChange={(e) => setPriorities(e.target.value)} placeholder={p("e.g. low cost, job chances, family near home", "যেমন: কম খরচ, চাকরির সুযোগ, বাড়ির কাছে থাকা", "जैसे: कम ख़र्च, नौकरी की संभावना, घर के पास रहना")} />
        </div>
        <div className="sm:col-span-2">
          <Button onClick={analyze} disabled={busy}>
            {busy ? <Spinner /> : <Split className="h-4 w-4" />}
            {p("Compare options", "বিকল্প তুলনা করুন", "विकल्पों की तुलना करें")}
          </Button>
        </div>
      </div>

      {result && (
        <div className="anim-fade-up space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="amber">{p("Possibilities, not facts", "সম্ভাবনা, তথ্য নয়", "संभावनाएँ, तथ्य नहीं")}</Badge>
            {source === "local" && <Badge tone="slate">{p("template helper", "টেমপ্লেট সহায়ক", "टेम्पलेट सहायक")}</Badge>}
            <Button size="sm" variant="ghost" onClick={save} disabled={!user} className="ml-auto">
              <Save className="h-3.5 w-3.5" /> {p("Save comparison", "তুলনা সেভ করুন", "तुलना सेव करें")}
            </Button>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className={cn(cardCls, "border-cyan-400/20 p-5")}>
              <h3 className="flex items-center gap-2 text-sm font-bold text-cyan-200"><span className="grid h-6 w-6 place-items-center rounded-lg bg-cyan-400/15">A</span> {optA}</h3>
              <pre className="mt-3 whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-300">{result.a}</pre>
            </div>
            <div className={cn(cardCls, "border-violet-400/20 p-5")}>
              <h3 className="flex items-center gap-2 text-sm font-bold text-violet-200"><span className="grid h-6 w-6 place-items-center rounded-lg bg-violet-400/15">B</span> {optB}</h3>
              <pre className="mt-3 whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-300">{result.b}</pre>
            </div>
          </div>
          {result.notes && (
            <div className={cn(cardCls, "p-5")}>
              <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-300">{result.notes}</pre>
            </div>
          )}
        </div>
      )}

      <div className="space-y-3">
        <h2 className="text-lg font-bold">{p("Saved comparisons", "সেভ করা তুলনা", "सेव की गई तुलनाएँ")}</h2>
        {loading ? (
          <div className="flex items-center gap-2 text-sm text-muted"><Spinner /> {t("common_loading")}</div>
        ) : !user || mine.length === 0 ? (
          <EmptyState icon={Split} title={t("module_no_items")} sub={!user ? t("common_login_required") : undefined} />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {mine.map((it) => {
              const open = openId === it.id;
              return (
                <article key={it.id} className={cn(cardCls, "p-5")}>
                  <h3 className="text-sm font-semibold">{it.title}</h3>
                  <p className="mt-1 text-xs text-muted">{String(it.data?.optionA || "")} ↔ {String(it.data?.optionB || "")}</p>
                  {open && <pre className="mt-3 max-h-72 overflow-y-auto whitespace-pre-wrap rounded-xl border border-white/8 bg-white/[0.03] p-3 font-sans text-xs leading-relaxed text-slate-300">{String(it.data?.result || "")}</pre>}
                  <div className="mt-3 flex items-center gap-2">
                    <button onClick={() => setOpenId(open ? null : it.id)} className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-slate-200 hover:bg-white/5">
                      {open ? p("Hide", "লুকান", "छिपाएँ") : p("View analysis", "বিশ্লেষণ দেখুন", "विश्लेषण देखें")}
                    </button>
                    <button onClick={() => remove(it)} className="ml-auto rounded-lg border border-rose-500/25 px-2.5 py-1.5 text-xs text-rose-200 hover:bg-rose-500/15">
                      <Trash2 className="h-3 w-3" />
                    </button>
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
