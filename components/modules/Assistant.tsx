"use client";

import { useEffect, useRef, useState } from "react";
import { Bot, RotateCcw, Send, Sparkles, UserRound } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { aiComplete, localAnswer } from "@/lib/ai";
import { listItems } from "@/lib/store";
import type { Item } from "@/lib/types";
import { Badge, Button, Notice, Spinner, cardCls, inputCls } from "@/components/ui";
import { cn, uid } from "@/lib/utils";

type Msg = { id: string; role: "user" | "bot"; text: string; source?: "edge" | "local" };

const SYSTEM =
  "You are BengalAssist, a friendly digital-life assistant for people in India, especially West Bengal. Reply in the same language as the user's message (Bengali, Hindi or English). Be concise, practical and honest. Do not invent deadlines, scheme amounts or guarantees; advise verifying on official portals. Mention relevant BengalAssist modules when helpful. Never ask for OTPs, passwords or payment details.";

function RichText({ text }: { text: string }) {
  const blocks = text.split(/\n+/);
  return (
    <div className="ai-text text-sm">
      {blocks.map((line, i) => {
        const parts = line.split(/(\*\*[^*]+\*\*)/g);
        return (
          <p key={i} className="text-slate-200/95">
            {parts.map((p, j) =>
              p.startsWith("**") && p.endsWith("**") ? <strong key={j}>{p.slice(2, -2)}</strong> : <span key={j}>{p}</span>
            )}
          </p>
        );
      })}
    </div>
  );
}

export function AssistantModule() {
  const { t, p, lang } = useI18n();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const [usedLocal, setUsedLocal] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMessages([{ id: uid("m"), role: "bot", text: t("assistant_greeting") }]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  useEffect(() => {
    listItems().then((all) => setItems(all.slice(0, 80))).catch(() => {});
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, thinking]);

  const suggestions = [t("assistant_suggest1"), t("assistant_suggest2"), t("assistant_suggest3"), t("assistant_suggest4")];

  async function ask(text: string) {
    const q = text.trim();
    if (!q || thinking) return;
    const history = messages.slice(-6).map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.text}`).join("\n");
    setMessages((prev) => [...prev, { id: uid("m"), role: "user", text: q }]);
    setInput("");
    setThinking(true);
    try {
      const res = await aiComplete(`${history ? history + "\n" : ""}User: ${q}`, SYSTEM);
      if (res) {
        setMessages((prev) => [...prev, { id: uid("m"), role: "bot", text: res.text, source: "edge" }]);
      } else {
        const local = localAnswer(q, items);
        setUsedLocal(true);
        setMessages((prev) => [...prev, { id: uid("m"), role: "bot", text: local, source: "local" }]);
      }
    } catch {
      const local = localAnswer(q, items);
      setUsedLocal(true);
      setMessages((prev) => [...prev, { id: uid("m"), role: "bot", text: local, source: "local" }]);
    } finally {
      setThinking(false);
    }
  }

  function reset() {
    setMessages([{ id: uid("m"), role: "bot", text: t("assistant_greeting") }]);
    setInput("");
  }

  return (
    <div className="space-y-4">
      <div className={cn(cardCls, "flex h-[62vh] min-h-[440px] flex-col overflow-hidden")}>
        <div className="flex items-center justify-between border-b border-white/8 px-4 py-3">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-brand to-violet">
              <Bot className="h-4 w-4 text-white" />
            </span>
            {t("assistant_title")}
          </div>
          <button onClick={reset} className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-muted transition hover:text-ink">
            <RotateCcw className="h-3.5 w-3.5" /> {t("assistant_clear")}
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-5">
          {messages.map((m) => (
            <div key={m.id} className={cn("flex gap-2.5", m.role === "user" ? "flex-row-reverse" : "flex-row")}>
              <span
                className={cn(
                  "mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl border border-white/10",
                  m.role === "user" ? "bg-white/[0.06]" : "bg-gradient-to-br from-brand/25 to-violet/25"
                )}
              >
                {m.role === "user" ? <UserRound className="h-4 w-4 text-cyan" /> : <Sparkles className="h-4 w-4 text-violet-200" />}
              </span>
              <div
                className={cn(
                  "max-w-[85%] rounded-2xl px-4 py-3",
                  m.role === "user" ? "bg-brand/20 text-ink" : "border border-white/8 bg-white/[0.035]"
                )}
              >
                <RichText text={m.text} />
                {m.source === "local" && (
                  <div className="mt-2">
                    <Badge tone="amber">{p("helper mode", "সহায়ক মোড", "सहायक मोड")}</Badge>
                  </div>
                )}
              </div>
            </div>
          ))}
          {thinking && (
            <div className="flex items-center gap-2 text-xs text-muted">
              <Spinner /> {t("assistant_thinking")}
            </div>
          )}
          <div ref={endRef} />
        </div>

        {messages.length <= 1 && (
          <div className="flex flex-wrap gap-2 border-t border-white/8 px-4 py-3">
            {suggestions.map((s) => (
              <button
                key={s}
                onClick={() => ask(s)}
                className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-left text-[11px] text-slate-300 transition hover:border-brand/40 hover:text-white"
              >
                {s}
              </button>
            ))}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            ask(input);
          }}
          className="flex items-center gap-2 border-t border-white/8 p-3"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t("assistant_placeholder")}
            className={cn(inputCls, "flex-1")}
            aria-label={t("assistant_placeholder")}
          />
          <Button type="submit" disabled={!input.trim() || thinking} className="shrink-0 px-3.5">
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">{t("assistant_send")}</span>
          </Button>
        </form>
      </div>

      <Notice tone="warn">{t("ai_disclaimer")}</Notice>
      {(usedLocal || messages.some((m) => m.source === "local")) && <Notice tone="info">{t("assistant_offline_note")}</Notice>}
    </div>
  );
}
