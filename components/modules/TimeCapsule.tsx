"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Clock, Lock, LockOpen, Send, Trash2 } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import { addItem, deleteItem, listItems, logActivity, updateItem } from "@/lib/store";
import type { Item } from "@/lib/types";
import { Badge, Button, EmptyState, Notice, Spinner, cardCls, inputCls } from "@/components/ui";
import { cn, fmtDate } from "@/lib/utils";

function remaining(iso: string): { locked: boolean; text: string } {
  const diff = new Date(iso).getTime() - Date.now();
  if (isNaN(diff) || diff <= 0) return { locked: false, text: "" };
  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff % 86400000) / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  return { locked: true, text: `${d}d ${h}h ${m}m` };
}

export function TimeCapsuleModule() {
  const { t, p, lang } = useI18n();
  const { user } = useAuth();
  const { toast } = useToast();
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [unlockAt, setUnlockAt] = useState("");
  const [shared, setShared] = useState(false);
  const [busy, setBusy] = useState(false);
  const [, setTick] = useState(0);

  const refresh = useCallback(async () => {
    setItems(await listItems("timecapsule"));
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
    const id = window.setInterval(() => setTick((x) => x + 1), 30000);
    return () => window.clearInterval(id);
  }, [refresh]);

  const visible = useMemo(() => {
    return items.filter((it) => {
      const mine = user && it.owner_id === user.id;
      const unlocked = !remaining(String(it.data?.unlock_at || "")).locked;
      return mine || (it.data?.shared && unlocked);
    });
  }, [items, user]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      toast(t("common_login_required"), "err");
      return;
    }
    if (!title.trim() || !message.trim() || !unlockAt) {
      toast(p("Add a title, message and unlock date.", "শিরোনাম, বার্তা ও খোলার তারিখ দিন।", "शीर्षक, संदेश और खोलने की तारीख़ जोड़ें।"), "err");
      return;
    }
    const iso = new Date(unlockAt).toISOString();
    if (new Date(iso).getTime() <= Date.now()) {
      toast(p("Pick a date in the future.", "ভবিষ্যতের তারিখ বাছুন।", "भविष्य की तारीख़ चुनें।"), "err");
      return;
    }
    setBusy(true);
    try {
      await addItem(
        {
          module: "timecapsule",
          title: title.trim(),
          description: message.trim(),
          status: "sealed",
          data: { unlock_at: iso, shared },
        },
        { id: user.id, name: user.name }
      );
      logActivity(user.id, `TimeCapsule sealed: ${title.trim()}`);
      setTitle("");
      setMessage("");
      setUnlockAt("");
      setShared(false);
      toast(p("Capsule sealed!", "ক্যাপসুল সিল করা হয়েছে!", "कैप्सूल सील हो गया!"));
      await refresh();
    } catch (e: any) {
      toast(e?.message || t("common_error"), "err");
    } finally {
      setBusy(false);
    }
  }

  async function makeShared(it: Item) {
    try {
      await updateItem(it.id, { data: { ...it.data, shared: !it.data?.shared } });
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
      {user ? (
        <form onSubmit={submit} className={cn(cardCls, "space-y-3 p-5")}>
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Clock className="h-4 w-4 text-cyan" /> {p("Write a message to the future", "ভবিষ্যতের জন্য বার্তা লিখুন", "भविष्य के लिए संदेश लिखें")}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted">{t("common_title")} *</label>
              <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={p("e.g. Note to myself after 1 year", "যেমন: এক বছর পরের আমাকে চিঠি", "जैसे: एक साल बाद ख़ुद को चिट्ठी")} />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted">{p("Unlock date & time", "খোলার তারিখ ও সময়", "खोलने की तारीख़ और समय")} *</label>
              <input type="datetime-local" className={inputCls} value={unlockAt} onChange={(e) => setUnlockAt(e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-muted">{p("Message / memory", "বার্তা / স্মৃতি", "संदेश / याद")} *</label>
              <textarea className={cn(inputCls, "min-h-[110px]")} value={message} onChange={(e) => setMessage(e.target.value)} placeholder={p("Write freely — it stays locked until the date you choose.", "মনের কথা লিখুন — আপনি যে তারিখ বাছবেন, ততদিন এটি বন্ধ থাকবে।", "खुलकर लिखें — आपकी चुनी तारीख़ तक यह बंद रहेगा।")} />
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs text-muted">
            <input type="checkbox" checked={shared} onChange={(e) => setShared(e.target.checked)} className="h-4 w-4 rounded border-white/20 bg-transparent" />
            {p("Share publicly after it unlocks (off = private)", "খোলার পর প্রকাশ্যে শেয়ার করুন (বন্ধ = ব্যক্তিগত)", "खुलने के बाद सार्वजनिक रूप से शेयर करें (बंद = निजी)")}
          </label>
          <Button type="submit" disabled={busy}>
            {busy ? <Spinner /> : <Send className="h-4 w-4" />}
            {p("Seal capsule", "ক্যাপসুল সিল করুন", "कैप्सूल सील करें")}
          </Button>
        </form>
      ) : (
        <Notice tone="info">{t("module_login_to_post")}</Notice>
      )}

      {loading ? (
        <div className="flex items-center gap-2 py-6 text-sm text-muted"><Spinner /> {t("common_loading")}</div>
      ) : visible.length === 0 ? (
        <EmptyState icon={Clock} title={t("module_no_items")} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {visible.map((it) => {
            const mine = user && it.owner_id === user.id;
            const r = remaining(String(it.data?.unlock_at || ""));
            return (
              <article key={it.id} className={cn(cardCls, "relative overflow-hidden p-5")}>
                <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-violet/20 blur-2xl" />
                <div className="flex flex-wrap items-center gap-1.5">
                  {r.locked ? <Badge tone="amber"><Lock className="h-3 w-3" /> {p("Sealed", "সিল করা", "सील")}</Badge> : <Badge tone="green"><LockOpen className="h-3 w-3" /> {p("Unlocked", "খুলে গেছে", "खुल गया")}</Badge>}
                  {it.data?.shared && <Badge tone="cyan">{p("Shared when unlocked", "খোলার পর শেয়ারযোগ্য", "खुलने पर साझा")}</Badge>}
                  {mine && <Badge tone="slate">{p("Yours", "আপনার", "आपका")}</Badge>}
                </div>
                <h3 className="mt-2 text-base font-semibold">{it.title}</h3>
                <p className="mt-1 text-xs text-slate-400">
                  {r.locked ? `${p("Unlocks in", "খুলবে আরও", "खुलेगा और")} ${r.text} — ${fmtDate(String(it.data?.unlock_at), lang)}` : `${p("Unlocked", "খুলেছে", "खुला")} ${fmtDate(String(it.data?.unlock_at), lang)}`}
                </p>
                {r.locked ? (
                  <div className="mt-3 rounded-xl border border-dashed border-white/12 bg-white/[0.02] p-4 text-center text-xs text-slate-500">
                    <Lock className="mx-auto mb-1.5 h-5 w-5" />
                    {p("The message is hidden until the unlock date.", "খোলার তারিখ পর্যন্ত বার্তাটি লুকানো থাকে।", "खोलने की तारीख़ तक संदेश छिपा रहता है।")}
                  </div>
                ) : (
                  <p className="mt-3 whitespace-pre-line rounded-xl border border-white/10 bg-white/[0.03] p-3.5 text-sm leading-relaxed text-slate-200">{it.description}</p>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                  <span>{it.owner_name}</span>
                  {mine && (
                    <>
                      <button onClick={() => makeShared(it)} className="ml-auto rounded-lg border border-white/10 px-2.5 py-1 text-xs text-slate-200 hover:bg-white/5">
                        {it.data?.shared ? p("Make private", "ব্যক্তিগত করুন", "निजी करें") : p("Allow sharing", "শেয়ার চালু করুন", "शेयरिंग चालू करें")}
                      </button>
                      <button onClick={() => remove(it)} className="rounded-lg border border-rose-500/25 px-2.5 py-1 text-xs text-rose-200 hover:bg-rose-500/15">
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
      <Notice tone="info">
        {p(
          "Privacy note: capsules are protected by your account access rules, not end-to-end encryption. Avoid storing passwords, bank details or OTPs.",
          "গোপনীয়তা: ক্যাপসুল আপনার অ্যাকাউন্টের নিয়মে সুরক্ষিত, এন্ড-টু-এন্ড এনক্রিপ্টেড নয়। পাসওয়ার্ড, ব্যাংকের তথ্য বা ওটিপি রাখবেন না।",
          "निजता: कैप्सूल आपके खाते के नियमों से सुरक्षित हैं, एंड-टू-एंड एन्क्रिप्टेड नहीं। पासवर्ड, बैंक जानकारी या OTP न रखें।"
        )}
      </Notice>
    </div>
  );
}
