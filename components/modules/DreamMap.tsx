"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircle2, Circle, Plus, Route, Target, Trash2 } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import { addItem, deleteItem, listItems, logActivity, updateItem } from "@/lib/store";
import type { Item } from "@/lib/types";
import { Badge, Button, EmptyState, Notice, Spinner, btnGhost, btnPrimary, cardCls, inputCls } from "@/components/ui";
import { cn, fmtDate, uid } from "@/lib/utils";

type Milestone = { id: string; title: string; done: boolean };
type Task = { id: string; text: string; done: boolean };

export function DreamMapModule() {
  const { t, p, lang } = useI18n();
  const { user } = useAuth();
  const { toast } = useToast();
  const [goals, setGoals] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [why, setWhy] = useState("");
  const [target, setTarget] = useState("");
  const [steps, setSteps] = useState("");
  const [busy, setBusy] = useState(false);
  const [msInput, setMsInput] = useState<Record<string, string>>({});
  const [taskInput, setTaskInput] = useState<Record<string, string>>({});

  const refresh = useCallback(async () => {
    const all = await listItems("dreammap");
    setGoals(user ? all.filter((g) => g.owner_id === user.id) : []);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const stats = useMemo(() => {
    const total = goals.length;
    let completed = 0;
    let sum = 0;
    for (const g of goals) {
      const ms: Milestone[] = Array.isArray(g.data?.milestones) ? g.data.milestones : [];
      const done = ms.filter((m) => m.done).length;
      const pct = ms.length ? Math.round((done / ms.length) * 100) : 0;
      sum += pct;
      if (ms.length > 0 && done === ms.length) completed += 1;
    }
    return { total, completed, avg: total ? Math.round(sum / total) : 0 };
  }, [goals]);

  async function addGoal(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      toast(t("common_login_required"), "err");
      return;
    }
    if (!title.trim()) {
      toast(p("Add a goal title.", "লক্ষ্যের নাম দিন।", "लक्ष्य का नाम जोड़ें।"), "err");
      return;
    }
    const milestones: Milestone[] = steps
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => ({ id: uid("ms"), title: s, done: false }));
    setBusy(true);
    try {
      await addItem(
        {
          module: "dreammap",
          title: title.trim(),
          description: why.trim(),
          category: "goal",
          status: "open",
          data: { target_date: target, milestones, tasks: [] },
        },
        { id: user.id, name: user.name }
      );
      logActivity(user.id, `DreamMap goal created: ${title.trim()}`);
      setTitle("");
      setWhy("");
      setTarget("");
      setSteps("");
      setShowForm(false);
      toast(p("Goal created!", "লক্ষ্য তৈরি হয়েছে!", "लक्ष्य बन गया!"));
      await refresh();
    } catch (e: any) {
      toast(e?.message || t("common_error"), "err");
    } finally {
      setBusy(false);
    }
  }

  async function patchGoal(g: Item, data: Record<string, any>, status?: string) {
    try {
      await updateItem(g.id, { data: { ...g.data, ...data }, ...(status ? { status } : {}) });
      await refresh();
    } catch (e: any) {
      toast(e?.message || t("common_error"), "err");
    }
  }

  function toggleMilestone(g: Item, id: string) {
    const ms: Milestone[] = Array.isArray(g.data?.milestones) ? g.data.milestones : [];
    const next = ms.map((m) => (m.id === id ? { ...m, done: !m.done } : m));
    const complete = next.length > 0 && next.every((m) => m.done);
    return patchGoal(g, { milestones: next }, complete ? "resolved" : "open");
  }

  function addMilestone(g: Item) {
    const text = (msInput[g.id] || "").trim();
    if (!text) return;
    const ms: Milestone[] = Array.isArray(g.data?.milestones) ? g.data.milestones : [];
    setMsInput((s) => ({ ...s, [g.id]: "" }));
    return patchGoal(g, { milestones: [...ms, { id: uid("ms"), title: text, done: false }] });
  }

  function removeMilestone(g: Item, id: string) {
    const ms: Milestone[] = Array.isArray(g.data?.milestones) ? g.data.milestones : [];
    const next = ms.filter((m) => m.id !== id);
    return patchGoal(g, { milestones: next }, next.length && next.every((m) => m.done) ? "resolved" : "open");
  }

  function toggleTask(g: Item, id: string) {
    const tasks: Task[] = Array.isArray(g.data?.tasks) ? g.data.tasks : [];
    return patchGoal(g, { tasks: tasks.map((tk) => (tk.id === id ? { ...tk, done: !tk.done } : tk)) });
  }

  function addTask(g: Item) {
    const text = (taskInput[g.id] || "").trim();
    if (!text) return;
    const tasks: Task[] = Array.isArray(g.data?.tasks) ? g.data.tasks : [];
    setTaskInput((s) => ({ ...s, [g.id]: "" }));
    return patchGoal(g, { tasks: [...tasks, { id: uid("tk"), text, done: false }] });
  }

  function removeTask(g: Item, id: string) {
    const tasks: Task[] = Array.isArray(g.data?.tasks) ? g.data.tasks : [];
    return patchGoal(g, { tasks: tasks.filter((tk) => tk.id !== id) });
  }

  async function removeGoal(g: Item) {
    if (!window.confirm(t("common_confirm_delete"))) return;
    await deleteItem(g.id);
    await refresh();
  }

  return (
    <div className="space-y-6">
      {user && (
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: p("Goals", "লক্ষ্য", "लक्ष्य"), value: stats.total },
            { label: p("Completed", "সম্পন্ন", "पूरे"), value: stats.completed },
            { label: p("Avg. progress", "গড় অগ্রগতি", "औसत प्रगति"), value: `${stats.avg}%` },
          ].map((s) => (
            <div key={s.label} className={cn(cardCls, "p-4 text-center")}>
              <p className="text-2xl font-extrabold text-ink">{s.value}</p>
              <p className="mt-0.5 text-[11px] text-muted">{s.label}</p>
            </div>
          ))}
        </div>
      )}

      {user ? (
        <Button onClick={() => setShowForm((v) => !v)} variant={showForm ? "ghost" : "primary"}>
          <Plus className="h-4 w-4" /> {showForm ? t("common_cancel") : p("New goal", "নতুন লক্ষ্য", "नया लक्ष्य")}
        </Button>
      ) : (
        <Notice tone="info">{t("module_login_to_post")}</Notice>
      )}

      {showForm && user && (
        <form onSubmit={addGoal} className={cn(cardCls, "anim-fade-up grid gap-3 p-5 sm:grid-cols-2")}>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted">{p("Goal", "লক্ষ্য", "लक्ष्य")} *</label>
            <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={p("e.g. Pass the banking exam", "যেমন: ব্যাংক পরীক্ষা পাশ করা", "जैसे: बैंक परीक्षा पास करना")} required />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted">{p("Target date (optional)", "লক্ষ্য তারিখ (ঐচ্ছিক)", "लक्ष्य तिथि (वैकल्पिक)")}</label>
            <input type="date" className={inputCls} value={target} onChange={(e) => setTarget(e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-medium text-muted">{p("Why does this matter to you?", "এটি আপনার কাছে কেন গুরুত্বপূর্ণ?", "यह आपके लिए क्यों ज़रूरी है?")}</label>
            <textarea className={cn(inputCls, "min-h-[64px]")} value={why} onChange={(e) => setWhy(e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-medium text-muted">{p("First milestones — one per line (optional)", "প্রথম মাইলফলক — প্রতি লাইনে একটি (ঐচ্ছিক)", "पहले पड़ाव — हर लाइन में एक (वैकल्पिक)")}</label>
            <textarea className={cn(inputCls, "min-h-[84px]")} value={steps} onChange={(e) => setSteps(e.target.value)} placeholder={p("Collect study material\nFinish first revision\nSolve 2 mock tests", "স্টাডি মেটেরিয়াল জোগাড়\nপ্রথম রিভিশন শেষ\n২টি মক টেস্ট দেওয়া", "स्टडी सामग्री जुटाना\nपहला रिवीज़न पूरा\n2 मॉक टेस्ट हल करना")} />
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" disabled={busy}>{busy ? <Spinner /> : <Target className="h-4 w-4" />} {p("Create goal", "লক্ষ্য বানান", "लक्ष्य बनाएँ")}</Button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="flex items-center gap-2 py-6 text-sm text-muted"><Spinner /> {t("common_loading")}</div>
      ) : !user || goals.length === 0 ? (
        <EmptyState icon={Route} title={t("module_no_items")} sub={!user ? t("common_login_required") : p("Turn a wish into milestones and small daily tasks.", "একটি ইচ্ছাকে মাইলফলক ও ছোট দৈনিক কাজে বদলান।", "एक इच्छा को पड़ाव और छोटे दैनिक कामों में बदलें।")} />
      ) : (
        <div className="space-y-4">
          {goals.map((g) => {
            const ms: Milestone[] = Array.isArray(g.data?.milestones) ? g.data.milestones : [];
            const tasks: Task[] = Array.isArray(g.data?.tasks) ? g.data.tasks : [];
            const done = ms.filter((m) => m.done).length;
            const pct = ms.length ? Math.round((done / ms.length) * 100) : 0;
            const complete = ms.length > 0 && done === ms.length;
            const overdue = g.data?.target_date && !complete && new Date(g.data.target_date).getTime() < Date.now();
            return (
              <article key={g.id} className={cn(cardCls, "p-5")}>
                <div className="flex flex-wrap items-start gap-4">
                  <div
                    className="relative grid h-16 w-16 shrink-0 place-items-center rounded-full"
                    style={{ background: `conic-gradient(#4F8CFF ${pct * 3.6}deg, rgba(148,163,184,0.14) 0deg)` }}
                  >
                    <span className="grid h-[52px] w-[52px] place-items-center rounded-full bg-[#101626] text-xs font-bold text-ink">{pct}%</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {complete ? <Badge tone="green">{p("Completed", "সম্পন্ন", "पूरा")}</Badge> : <Badge tone="blue">{p("In progress", "চলছে", "जारी")}</Badge>}
                      {g.data?.target_date && (
                        <Badge tone={overdue ? "rose" : "slate"}>
                          {p("Target", "লক্ষ্য তারিখ", "लक्ष्य")}: {fmtDate(String(g.data.target_date), lang)}
                        </Badge>
                      )}
                    </div>
                    <h3 className="mt-1.5 text-base font-semibold">{g.title}</h3>
                    {g.description && <p className="mt-1 text-xs leading-relaxed text-muted">{g.description}</p>}
                  </div>
                  <button onClick={() => removeGoal(g)} className="rounded-lg border border-rose-500/25 p-2 text-rose-200 hover:bg-rose-500/15" title={t("common_delete")}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">{p("Milestones", "মাইলফলক", "पड़ाव")}</h4>
                    <ul className="mt-2 space-y-1.5">
                      {ms.map((m) => (
                        <li key={m.id} className="flex items-center gap-2 rounded-lg border border-white/8 bg-white/[0.02] px-3 py-2">
                          <button onClick={() => toggleMilestone(g, m.id)} className="shrink-0">
                            {m.done ? <CheckCircle2 className="h-4 w-4 text-emerald-400" /> : <Circle className="h-4 w-4 text-slate-500" />}
                          </button>
                          <span className={cn("flex-1 text-sm", m.done ? "text-slate-500 line-through" : "text-slate-200")}>{m.title}</span>
                          <button onClick={() => removeMilestone(g, m.id)} className="text-slate-500 hover:text-rose-300">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </li>
                      ))}
                      {ms.length === 0 && <li className="text-xs text-slate-500">{p("Add your first milestone below.", "নিচে প্রথম মাইলফলক যোগ করুন।", "नीचे पहला पड़ाव जोड़ें।")}</li>}
                    </ul>
                    <div className="mt-2 flex gap-2">
                      <input className={cn(inputCls, "py-1.5 text-xs")} value={msInput[g.id] || ""} onChange={(e) => setMsInput((s) => ({ ...s, [g.id]: e.target.value }))} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addMilestone(g); } }} placeholder={p("Add milestone…", "মাইলফলক যোগ করুন…", "पड़ाव जोड़ें…")} />
                      <button onClick={() => addMilestone(g)} className={cn(btnGhost, "shrink-0 px-2.5 py-1.5 text-xs")}><Plus className="h-3.5 w-3.5" /></button>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">{p("Daily / small tasks", "দৈনিক / ছোট কাজ", "दैनिक / छोटे काम")}</h4>
                    <ul className="mt-2 space-y-1.5">
                      {tasks.map((tk) => (
                        <li key={tk.id} className="flex items-center gap-2 rounded-lg border border-white/8 bg-white/[0.02] px-3 py-2">
                          <button onClick={() => toggleTask(g, tk.id)} className="shrink-0">
                            {tk.done ? <CheckCircle2 className="h-4 w-4 text-cyan" /> : <Circle className="h-4 w-4 text-slate-500" />}
                          </button>
                          <span className={cn("flex-1 text-sm", tk.done ? "text-slate-500 line-through" : "text-slate-200")}>{tk.text}</span>
                          <button onClick={() => removeTask(g, tk.id)} className="text-slate-500 hover:text-rose-300">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </li>
                      ))}
                      {tasks.length === 0 && <li className="text-xs text-slate-500">{p("No small tasks yet.", "এখনো ছোট কাজ নেই।", "अभी छोटे काम नहीं।")}</li>}
                    </ul>
                    <div className="mt-2 flex gap-2">
                      <input className={cn(inputCls, "py-1.5 text-xs")} value={taskInput[g.id] || ""} onChange={(e) => setTaskInput((s) => ({ ...s, [g.id]: e.target.value }))} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addTask(g); } }} placeholder={p("Add a 10-minute task…", "১০ মিনিটের কাজ যোগ করুন…", "10 मिनट का काम जोड़ें…")} />
                      <button onClick={() => addTask(g)} className={cn(btnGhost, "shrink-0 px-2.5 py-1.5 text-xs")}><Plus className="h-3.5 w-3.5" /></button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
      <Notice tone="info">
        {p(
          "Goals are saved to your account. Progress is calculated only from the milestones you tick — nothing is shared publicly.",
          "লক্ষ্যগুলো আপনার অ্যাকাউন্টে সেভ থাকে। আপনি যে মাইলফলক টিক দেবেন, শুধু তা থেকেই অগ্রগতি হিসাব হয় — কিছুই প্রকাশ্যে শেয়ার হয় না।",
          "लक्ष्य आपके खाते में सेव रहते हैं। प्रगति सिर्फ़ आपके टिक किए पड़ावों से बनती है — कुछ भी सार्वजनिक नहीं होता।"
        )}
      </Notice>
    </div>
  );
}
