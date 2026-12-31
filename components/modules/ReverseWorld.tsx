"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronUp, MessageSquare, Network, Plus, Send, Trash2, ThumbsUp, X } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import {
  addItem,
  deleteItem,
  fetchVoteMap,
  listItems,
  logActivity,
  toggleVote,
  type VoteInfo,
} from "@/lib/store";
import type { Item } from "@/lib/types";
import { Badge, Button, EmptyState, Notice, Spinner, cardCls, inputCls } from "@/components/ui";
import { cn, fmtDate } from "@/lib/utils";

const CATS = ["Local", "Civic", "Science", "History", "Health", "Tech", "Other"];

export function ReverseWorldModule() {
  const { t, p } = useI18n();
  const { user } = useAuth();
  const { toast } = useToast();
  const [items, setItems] = useState<Item[]>([]);
  const [votes, setVotes] = useState<Record<string, VoteInfo>>({});
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [cat, setCat] = useState("");
  const [loc, setLoc] = useState("");
  const [busy, setBusy] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [answerText, setAnswerText] = useState<Record<string, string>>({});
  const [answerSrc, setAnswerSrc] = useState<Record<string, string>>({});

  const refresh = useCallback(async () => {
    const data = await listItems("reverseworld");
    setItems(data);
    setVotes(await fetchVoteMap("reverseworld", user?.id));
    setLoading(false);
  }, [user?.id]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const questions = useMemo(() => items.filter((i) => i.data?.kind !== "answer"), [items]);
  const answersOf = useCallback(
    (q: Item) => {
      const stored = items.filter((i) => i.data?.kind === "answer" && i.data?.question_id === q.id);
      const legacy: Array<{ id: string; owner: string; text: string; sources?: string }> = Array.isArray(q.data?.answers) ? q.data.answers : [];
      return { stored, legacy };
    },
    [items]
  );

  async function postQuestion(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      toast(t("common_login_required"), "err");
      return;
    }
    if (!title.trim()) {
      toast(p("Add a question title.", "প্রশ্নের শিরোনাম দিন।", "सवाल का शीर्षक जोड़ें।"), "err");
      return;
    }
    setBusy(true);
    try {
      await addItem(
        { module: "reverseworld", title: title.trim(), description: desc.trim(), category: cat, location: loc.trim(), status: "open", data: { kind: "question", votes: 0 } },
        { id: user.id, name: user.name }
      );
      logActivity(user.id, `ReverseWorld question: ${title.trim()}`);
      setTitle("");
      setDesc("");
      setCat("");
      setLoc("");
      setShowForm(false);
      toast(p("Question published.", "প্রশ্ন প্রকাশিত হয়েছে।", "सवाल प्रकाशित हुआ।"));
      await refresh();
    } catch (e: any) {
      toast(e?.message || t("common_error"), "err");
    } finally {
      setBusy(false);
    }
  }

  async function vote(it: Item) {
    if (!user) {
      toast(t("common_login_required"), "err");
      return;
    }
    try {
      await toggleVote(it, user.id);
      await refresh();
    } catch (e: any) {
      toast(e?.message || t("common_error"), "err");
    }
  }

  async function postAnswer(q: Item) {
    if (!user) {
      toast(t("common_login_required"), "err");
      return;
    }
    const text = (answerText[q.id] || "").trim();
    if (!text) return;
    try {
      await addItem(
        {
          module: "reverseworld",
          title: `Answer: ${q.title.slice(0, 60)}`,
          description: text,
          status: "open",
          data: { kind: "answer", question_id: q.id, source: (answerSrc[q.id] || "").trim() },
        },
        { id: user.id, name: user.name }
      );
      logActivity(user.id, `ReverseWorld answer on: ${q.title}`);
      setAnswerText((a) => ({ ...a, [q.id]: "" }));
      setAnswerSrc((a) => ({ ...a, [q.id]: "" }));
      toast(p("Answer added.", "উত্তর যোগ হয়েছে।", "जवाब जोड़ा गया।"));
      await refresh();
    } catch (e: any) {
      toast(e?.message || t("common_error"), "err");
    }
  }

  async function removeQuestion(q: Item) {
    if (!window.confirm(t("common_confirm_delete"))) return;
    const kids = items.filter((i) => i.data?.kind === "answer" && i.data?.question_id === q.id && i.owner_id === user?.id);
    await deleteItem(q.id);
    for (const k of kids) await deleteItem(k.id);
    await refresh();
    toast(p("Deleted.", "মুছে ফেলা হয়েছে।", "हटा दिया गया।"));
  }

  async function removeAnswer(a: Item) {
    if (!window.confirm(t("common_confirm_delete"))) return;
    await deleteItem(a.id);
    await refresh();
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-muted">{p("Ask a question, collect answers with sources and vote on what deserves attention.", "প্রশ্ন করুন, সূত্রসহ উত্তর সংগ্রহ করুন এবং গুরুত্বপূর্ণ বিষয়ে ভোট দিন।", "सवाल पूछें, स्रोत के साथ जवाब जुटाएँ और अहम बातों पर वोट दें।")}</p>
        {user ? (
          <Button onClick={() => setShowForm((v) => !v)} variant={showForm ? "ghost" : "primary"}>
            {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {showForm ? t("common_cancel") : p("Ask a question", "প্রশ্ন করুন", "सवाल पूछें")}
          </Button>
        ) : (
          <Button onClick={() => toast(t("common_login_required"), "err")} variant="ghost">{t("common_signin")}</Button>
        )}
      </div>

      {showForm && user && (
        <form onSubmit={postQuestion} className={cn(cardCls, "anim-fade-up grid gap-3 p-5 sm:grid-cols-2")}>
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-medium text-muted">{p("Question / topic", "প্রশ্ন / বিষয়", "सवाल / विषय")} *</label>
            <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={p("e.g. Why is the park gate always locked?", "যেমন: পার্কের গেট সবসময় বন্ধ কেন?", "जैसे: पार्क का गेट हमेशा बंद क्यों है?")} required />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-medium text-muted">{t("common_desc")}</label>
            <textarea className={cn(inputCls, "min-h-[84px]")} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder={p("What do you already know? What should others check?", "আপনি কী জানেন? অন্যদের কী যাচাই করা উচিত?", "आप क्या जानते हैं? दूसरों को क्या जाँचना चाहिए?")} />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted">{t("common_category")}</label>
            <select className={inputCls} value={cat} onChange={(e) => setCat(e.target.value)}>
              <option value="">{p("Select…", "বাছুন…", "चुनें…")}</option>
              {CATS.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted">{t("common_location")}</label>
            <input className={inputCls} value={loc} onChange={(e) => setLoc(e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" disabled={busy}>{busy ? <Spinner /> : <Send className="h-4 w-4" />} {t("common_post")}</Button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="flex items-center gap-2 py-6 text-sm text-muted"><Spinner /> {t("common_loading")}</div>
      ) : questions.length === 0 ? (
        <EmptyState icon={Network} title={t("module_no_items")} />
      ) : (
        <div className="space-y-4">
          {questions.map((q) => {
            const mine = user && q.owner_id === user.id;
            const v = votes[q.id] || { count: Number(q.data?.votes || 0), mine: false };
            const { stored, legacy } = answersOf(q);
            const totalAnswers = stored.length + legacy.length;
            const open = expanded === q.id;
            return (
              <article key={q.id} className={cn(cardCls, "p-5")}>
                <div className="flex flex-wrap items-center gap-1.5">
                  {q.category && <Badge tone="cyan">{q.category}</Badge>}
                  <Badge tone="slate">{totalAnswers} {p("answers", "উত্তর", "जवाब")}</Badge>
                  <span className="ml-auto text-[11px] text-slate-400">{mine ? t("module_you") : q.owner_name} · {fmtDate(q.created_at)}</span>
                </div>
                <h3 className="mt-2 text-base font-semibold leading-snug">{q.title}</h3>
                {q.description && <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-muted">{q.description}</p>}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button onClick={() => vote(q)} className={cn("inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition", v.mine ? "border-cyan-400/40 bg-cyan-400/10 text-cyan-200" : "border-white/12 bg-white/[0.03] text-slate-200 hover:bg-white/[0.07]")}>
                    <ThumbsUp className="h-3.5 w-3.5" /> {v.count} · {v.mine ? t("module_voted") : t("module_vote")}
                  </button>
                  <button onClick={() => setExpanded(open ? null : q.id)} className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/[0.07]">
                    <MessageSquare className="h-3.5 w-3.5" /> {p("Answers", "উত্তর", "जवाब")} ({totalAnswers})
                    {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                  </button>
                  {mine && (
                    <button onClick={() => removeQuestion(q)} className="ml-auto inline-flex items-center gap-1 rounded-lg border border-rose-500/25 bg-rose-500/10 px-2.5 py-1.5 text-xs text-rose-200 hover:bg-rose-500/20">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {open && (
                  <div className="mt-4 space-y-3 border-t border-white/8 pt-4">
                    {legacy.map((a) => (
                      <div key={a.id} className="rounded-xl border border-white/8 bg-white/[0.03] p-3.5">
                        <p className="text-sm leading-relaxed text-slate-200">{a.text}</p>
                        <p className="mt-1.5 text-[11px] text-slate-500">{a.owner}{a.sources ? ` · ${p("Source", "সূত্র", "स्रोत")}: ${a.sources}` : ""}</p>
                      </div>
                    ))}
                    {stored.map((a) => (
                      <div key={a.id} className="rounded-xl border border-white/8 bg-white/[0.03] p-3.5">
                        <p className="whitespace-pre-line text-sm leading-relaxed text-slate-200">{a.description}</p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                          <span>{a.owner_id === user?.id ? t("module_you") : a.owner_name} · {fmtDate(a.created_at)}</span>
                          {a.data?.source && <span>· {p("Source", "সূত্র", "स्रोत")}: {a.data.source}</span>}
                          {user && a.owner_id === user.id && (
                            <button onClick={() => removeAnswer(a)} className="ml-auto text-rose-300 hover:text-rose-200">
                              <Trash2 className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                    {totalAnswers === 0 && <p className="text-xs text-slate-500">{p("No answers yet.", "এখনো কোনো উত্তর নেই।", "अभी कोई जवाब नहीं।")}</p>}
                    {user ? (
                      <div className="space-y-2 rounded-xl border border-white/10 bg-white/[0.02] p-3.5">
                        <textarea className={cn(inputCls, "min-h-[70px]")} value={answerText[q.id] || ""} onChange={(e) => setAnswerText((a) => ({ ...a, [q.id]: e.target.value }))} placeholder={p("Write what you know or found…", "আপনি যা জানেন বা খুঁজে পেয়েছেন লিখুন…", "जो जानते या ढूँढ़ा है लिखें…")} />
                        <div className="flex flex-col gap-2 sm:flex-row">
                          <input className={inputCls} value={answerSrc[q.id] || ""} onChange={(e) => setAnswerSrc((a) => ({ ...a, [q.id]: e.target.value }))} placeholder={p("Source or evidence (optional)", "সূত্র বা প্রমাণ (ঐচ্ছিক)", "स्रोत या प्रमाण (वैकल्पिक)")} />
                          <Button size="sm" onClick={() => postAnswer(q)} disabled={!(answerText[q.id] || "").trim()} className="shrink-0">
                            <Send className="h-3.5 w-3.5" /> {p("Add answer", "উত্তর দিন", "जवाब दें")}
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <Notice tone="info">{t("module_login_to_post")}</Notice>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
      <Notice tone="warn">
        {p(
          "Community answers are opinions and claims, not verified facts. Check sources before acting on them.",
          "কমিউনিটির উত্তর মতামত ও দাবি, যাচাই করা তথ্য নয়। কাজ করার আগে সূত্র যাচাই করুন।",
          "समुदाय के जवाब राय और दावे हैं, सत्यापित तथ्य नहीं। अमल से पहले स्रोत जाँचें।"
        )}
      </Notice>
    </div>
  );
}
