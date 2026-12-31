"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarClock, CheckCircle2, Clock3, MapPin, Plus, Ticket, Trash2, UserMinus, Users, X } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import { addItem, deleteItem, listItems, logActivity, updateItem } from "@/lib/store";
import type { Item } from "@/lib/types";
import { Badge, Button, EmptyState, Notice, Spinner, cardCls, inputCls } from "@/components/ui";
import { cn, fmtDate } from "@/lib/utils";

const CATS = ["Shop", "Clinic", "Bank", "Government office", "Salon", "Pharmacy", "Other"];

type Joiner = { id: string; name: string; token: number; at: string };
type Booking = { slot: string; by: string; name: string; at: string };

function parseData(it: Item) {
  const d = it.data || {};
  return {
    kind: d.kind === "appointment" ? ("appointment" as const) : ("queue" as const),
    avg: Math.max(0, Number(d.avg_minutes || 0)),
    counter: Number(d.counter || 0),
    notes: String(d.notes || ""),
    joiners: (Array.isArray(d.joiners) ? d.joiners : []) as Joiner[],
    slots: (Array.isArray(d.slots) ? d.slots : []).map((s: any) => String(s)).filter(Boolean) as string[],
    bookings: (Array.isArray(d.bookings) ? d.bookings : []) as Booking[],
  };
}

export function LineFreeModule() {
  const { t, p, lang } = useI18n();
  const { user } = useAuth();
  const { toast } = useToast();
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"all" | "queue" | "appointment">("all");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    setItems(await listItems("linefree"));
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const visible = useMemo(() => {
    return items.filter((it) => {
      const d = parseData(it);
      if (tab !== "all" && d.kind !== tab) return false;
      return true;
    });
  }, [items, tab]);

  async function patchItem(it: Item, data: Record<string, any>, status?: string) {
    try {
      await updateItem(it.id, { data: { ...it.data, ...data }, ...(status ? { status } : {}) });
      await refresh();
    } catch (e: any) {
      toast(e?.message || t("common_error"), "err");
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      toast(t("common_login_required"), "err");
      return;
    }
    if (!(form.title || "").trim()) {
      toast(p("Add the shop, clinic or office name.", "দোকান, ক্লিনিক বা অফিসের নাম লিখুন।", "दुकान, क्लिनिक या दफ़्तर का नाम लिखें।"), "err");
      return;
    }
    const kind = form.kind === "appointment" ? "appointment" : "queue";
    const slots =
      kind === "appointment"
        ? (form.slots || "")
            .split(/[\n,]+/)
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 40)
        : [];
    if (kind === "appointment" && slots.length === 0) {
      toast(p("Add at least one appointment slot (one per line, e.g. 10:00).", "অন্তত একটি অ্যাপয়েন্টমেন্ট স্লট দিন (প্রতি লাইনে একটি, যেমন 10:00)।", "कम से कम एक अपॉइंटमेंट स्लॉट जोड़ें (हर लाइन में एक, जैसे 10:00)।"), "err");
      return;
    }
    setBusy(true);
    try {
      await addItem(
        {
          module: "linefree",
          title: form.title.trim(),
          description: (form.notes || "").trim(),
          category: form.category || "Other",
          location: (form.location || "").trim(),
          status: "open",
          data: {
            kind,
            avg_minutes: kind === "queue" ? Math.max(0, Math.min(240, Number(form.avg || 0))) : 0,
            counter: 0,
            joiners: [],
            slots,
            bookings: [],
            notes: (form.notes || "").trim(),
          },
        },
        { id: user.id, name: user.name }
      );
      logActivity(user.id, `LineFree ${kind === "queue" ? "queue" : "appointment list"} created: ${form.title.trim()}`);
      setForm({});
      setShowForm(false);
      toast(p("Service point created!", "সার্ভিস পয়েন্ট তৈরি হয়েছে!", "सेवा पॉइंट बन गया!"));
      await refresh();
    } catch (e: any) {
      toast(e?.message || t("common_error"), "err");
    } finally {
      setBusy(false);
    }
  }

  async function joinQueue(it: Item) {
    if (!user) {
      toast(t("common_login_required"), "err");
      return;
    }
    const d = parseData(it);
    if (it.status === "closed") {
      toast(p("This queue is closed right now.", "এই লাইন এখন বন্ধ।", "यह कतार अभी बंद है।"), "err");
      return;
    }
    if (d.joiners.some((j) => j.id === user.id)) {
      toast(p("You are already in this queue.", "আপনি ইতিমধ্যেই এই লাইনে আছেন।", "आप पहले से इस कतार में हैं।"), "err");
      return;
    }
    const counter = d.counter + 1;
    const joiners = [...d.joiners, { id: user.id, name: user.name, token: counter, at: new Date().toISOString() }];
    await patchItem(it, { joiners, counter });
    logActivity(user.id, `Joined LineFree queue: ${it.title} (token ${counter})`);
    toast(`${p("Token", "টোকেন", "टोकन")} #${counter} · ${p("Position", "স্থান", "स्थान")} ${joiners.length}`);
  }

  async function leaveQueue(it: Item) {
    if (!user) return;
    const d = parseData(it);
    const joiners = d.joiners.filter((j) => j.id !== user.id);
    await patchItem(it, { joiners });
    toast(p("You left the queue.", "আপনি লাইন ছেড়েছেন।", "आप कतार से हट गए।"));
  }

  async function serveJoiner(it: Item, joinerId: string) {
    const d = parseData(it);
    const joiners = d.joiners.filter((j) => j.id !== joinerId);
    await patchItem(it, { joiners });
  }

  async function toggleOpen(it: Item) {
    await patchItem(it, {}, it.status === "closed" ? "open" : "closed");
  }

  async function bookSlot(it: Item, slot: string) {
    if (!user) {
      toast(t("common_login_required"), "err");
      return;
    }
    const d = parseData(it);
    if (it.status === "closed") {
      toast(p("This service point is closed right now.", "এই সার্ভিস পয়েন্ট এখন বন্ধ।", "यह सेवा पॉइंट अभी बंद है।"), "err");
      return;
    }
    if (d.bookings.some((b) => b.slot === slot)) {
      toast(p("That slot was just booked. Pick another one.", "ওই স্লটটি এইমাত্র বুক হয়েছে। অন্যটি বাছুন।", "वह स्लॉट अभी बुक हो गया। दूसरा चुनें।"), "err");
      return;
    }
    if (d.bookings.some((b) => b.by === user.id)) {
      toast(p("You already have a booking here. Cancel it first to change.", "আপনার এখানে একটি বুকিং আছে। বদলাতে আগে বাতিল করুন।", "आपकी यहाँ एक बुकिंग है। बदलने के लिए पहले रद्द करें।"), "err");
      return;
    }
    const bookings = [...d.bookings, { slot, by: user.id, name: user.name, at: new Date().toISOString() }];
    await patchItem(it, { bookings });
    logActivity(user.id, `Booked LineFree slot ${slot} at ${it.title}`);
    toast(p("Slot booked!", "স্লট বুক হয়েছে!", "स्लॉट बुक हो गया!"));
  }

  async function cancelBooking(it: Item, by: string) {
    const d = parseData(it);
    const bookings = d.bookings.filter((b) => b.by !== by);
    await patchItem(it, { bookings });
  }

  async function remove(it: Item) {
    if (!window.confirm(t("common_confirm_delete"))) return;
    await deleteItem(it.id);
    await refresh();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        {([
          { id: "all", label: p("All", "সব", "सभी"), icon: Users },
          { id: "queue", label: p("Queues", "লাইন", "कतारें"), icon: Ticket },
          { id: "appointment", label: p("Appointments", "অ্যাপয়েন্টমেন্ট", "अपॉइंटमेंट"), icon: CalendarClock },
        ] as const).map((x) => (
          <button
            key={x.id}
            onClick={() => setTab(x.id)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition",
              tab === x.id ? "border-brand/50 bg-brand/15 text-white" : "border-white/10 bg-white/[0.03] text-muted hover:text-ink"
            )}
          >
            <x.icon className="h-3.5 w-3.5" /> {x.label}
          </button>
        ))}
        <div className="ml-auto">
          {user ? (
            <Button onClick={() => setShowForm((v) => !v)} variant={showForm ? "ghost" : "primary"} size="sm">
              {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {showForm ? t("common_cancel") : p("Add a service point", "সার্ভিস পয়েন্ট যোগ করুন", "सेवा पॉइंट जोड़ें")}
            </Button>
          ) : (
            <span className="text-xs text-muted">{t("module_login_to_post")}</span>
          )}
        </div>
      </div>

      {showForm && user && (
        <form onSubmit={submit} className={cn(cardCls, "anim-fade-up grid gap-3 p-5 sm:grid-cols-2")}>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted">{p("Type", "ধরন", "प्रकार")} *</label>
            <select className={inputCls} value={form.kind || "queue"} onChange={(e) => setForm((f) => ({ ...f, kind: e.target.value }))}>
              <option value="queue">{p("Live queue (digital token)", "লাইন (ডিজিটাল টোকেন)", "कतार (डिजिटल टोकन)")}</option>
              <option value="appointment">{p("Appointment slots", "অ্যাপয়েন্টমেন্ট স্লট", "अपॉइंटमेंट स्लॉट")}</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted">{t("common_category")}</label>
            <select className={inputCls} value={form.category || ""} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}>
              <option value="">{p("Select…", "বাছুন…", "चुनें…")}</option>
              {CATS.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted">{p("Shop / clinic / office name", "দোকান / ক্লিনিক / অফিসের নাম", "दुकान / क्लिनिक / दफ़्तर का नाम")} *</label>
            <input className={inputCls} value={form.title || ""} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder={p("e.g. City Care Clinic, Barasat", "যেমন: সিটি কেয়ার ক্লিনিক, বারাসাত", "जैसे: सिटी केयर क्लिनिक, बारासात")} required />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted">{t("common_location")}</label>
            <input className={inputCls} value={form.location || ""} onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))} />
          </div>
          {(form.kind || "queue") === "queue" ? (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted">{p("Average minutes per customer (optional)", "প্রতি গ্রাহকের গড় মিনিট (ঐচ্ছিক)", "प्रति ग्राहक औसत मिनट (वैकल्पिक)")}</label>
              <input type="number" min={0} max={240} className={inputCls} value={form.avg || ""} onChange={(e) => setForm((f) => ({ ...f, avg: e.target.value }))} placeholder="8" />
            </div>
          ) : (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted">{p("Slots — one per line", "স্লট — প্রতি লাইনে একটি", "स्लॉट — हर लाइन में एक")} *</label>
              <textarea className={cn(inputCls, "min-h-[76px]")} value={form.slots || ""} onChange={(e) => setForm((f) => ({ ...f, slots: e.target.value }))} placeholder={"10:00\n10:30\n11:00"} />
            </div>
          )}
          <div className={cn((form.kind || "queue") === "queue" ? "" : "sm:col-span-2")}>
            <label className="mb-1.5 block text-xs font-medium text-muted">{p("Note for customers (optional)", "গ্রাহকদের জন্য নোট (ঐচ্ছিক)", "ग्राहकों के लिए नोट (वैकल्पिक)")}</label>
            <input className={inputCls} value={form.notes || ""} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} placeholder={p("e.g. Token valid for 30 minutes after your turn is called.", "যেমন: আপনার পালা ডাকার পর ৩০ মিনিট টোকেন বৈধ।", "जैसे: आपकी बारी बुलाने के बाद टोकन 30 मिनट तक मान्य।")} />
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" disabled={busy}>{busy ? <Spinner /> : <Plus className="h-4 w-4" />} {p("Create service point", "সার্ভিস পয়েন্ট বানান", "सेवा पॉइंट बनाएँ")}</Button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="flex items-center gap-2 py-6 text-sm text-muted"><Spinner /> {t("common_loading")}</div>
      ) : visible.length === 0 ? (
        <EmptyState icon={Ticket} title={t("module_no_items")} sub={p("Add a shop, clinic or office queue, or book an appointment slot.", "দোকান, ক্লিনিক বা অফিসের লাইন যোগ করুন, বা অ্যাপয়েন্টমেন্ট স্লট বুক করুন।", "दुकान, क्लिनिक या दफ़्तर की कतार जोड़ें, या अपॉइंटमेंट स्लॉट बुक करें।")} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {visible.map((it) => {
            const mine = Boolean(user && it.owner_id === user.id);
            const d = parseData(it);
            const closed = it.status === "closed";
            const myIndex = user ? d.joiners.findIndex((j) => j.id === user.id) : -1;
            const myJoin = myIndex >= 0 ? d.joiners[myIndex] : null;
            const myBooking = user ? d.bookings.find((b) => b.by === user.id) : undefined;
            const estWait = myIndex >= 0 && d.avg > 0 ? myIndex * d.avg : null;
            return (
              <article key={it.id} className={cn(cardCls, "anim-fade-up flex flex-col gap-3 p-5")}>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge tone={d.kind === "queue" ? "cyan" : "violet"}>
                    {d.kind === "queue" ? <><Ticket className="h-3 w-3" /> {p("Queue", "লাইন", "कतार")}</> : <><CalendarClock className="h-3 w-3" /> {p("Appointments", "অ্যাপয়েন্টমেন্ট", "अपॉइंटमेंट")}</>}
                  </Badge>
                  {it.category && <Badge tone="slate">{it.category}</Badge>}
                  <Badge tone={closed ? "rose" : "green"}>{closed ? p("Closed", "বন্ধ", "बंद") : p("Open", "খোলা", "खुला")}</Badge>
                  {mine && <Badge tone="amber">{t("module_you")}</Badge>}
                </div>

                <div>
                  <h3 className="text-base font-semibold leading-snug">{it.title}</h3>
                  {it.location && <p className="mt-1 inline-flex items-center gap-1 text-xs text-slate-400"><MapPin className="h-3 w-3" /> {it.location}</p>}
                  {d.notes && <p className="mt-1.5 text-xs leading-relaxed text-muted">{d.notes}</p>}
                </div>

                {d.kind === "queue" ? (
                  <>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2">
                        <p className="text-[10px] uppercase tracking-wider text-slate-500">{p("Waiting now", "এখন অপেক্ষমাণ", "अभी इंतज़ार में")}</p>
                        <p className="mt-0.5 text-lg font-bold text-ink">{d.joiners.length}</p>
                      </div>
                      <div className="rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2">
                        <p className="text-[10px] uppercase tracking-wider text-slate-500">{p("Avg. time / person", "গড় সময় / জন", "औसत समय / व्यक्ति")}</p>
                        <p className="mt-0.5 text-lg font-bold text-ink">{d.avg > 0 ? `${d.avg} ${p("min", "মিনিট", "मिनट")}` : "—"}</p>
                      </div>
                    </div>

                    {myJoin ? (
                      <div className="rounded-xl border border-cyan-400/25 bg-cyan-400/[0.07] p-3.5">
                        <p className="text-sm font-semibold text-cyan-100">
                          {p("Your token", "আপনার টোকেন", "आपका टोकन")}: #{myJoin.token}
                        </p>
                        <p className="mt-0.5 text-xs text-cyan-100/80">
                          {p("Position", "স্থান", "स्थान")}: {myIndex + 1} {p("of", "এর মধ্যে", "में से")} {d.joiners.length}
                          {estWait !== null ? ` · ${p("approx. wait", "আনুমানিক অপেক্ষা", "अनुमानित इंतज़ार")}: ~${estWait} ${p("min", "মিনিট", "मिनट")}` : ""}
                        </p>
                        {myIndex === 0 && <p className="mt-1 text-xs font-semibold text-emerald-300">{p("It's your turn — please go to the counter.", "আপনার পালা — কাউন্টারে যান।", "आपकी बारी है — काउंटर पर जाएँ।")}</p>}
                        <button onClick={() => leaveQueue(it)} className="mt-2 inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1 text-[11px] text-slate-200 hover:bg-white/10">
                          <UserMinus className="h-3 w-3" /> {p("Leave queue", "লাইন ছাড়ুন", "कतार छोड़ें")}
                        </button>
                      </div>
                    ) : (
                      <Button size="sm" onClick={() => joinQueue(it)} disabled={closed} className="self-start">
                        <Ticket className="h-3.5 w-3.5" /> {closed ? p("Queue closed", "লাইন বন্ধ", "कतार बंद") : p("Get a token", "টোকেন নিন", "टोकन लें")}
                      </Button>
                    )}
                    {d.joiners.length > 0 && (
                      <p className="text-[10px] leading-relaxed text-slate-500">
                        {estWait !== null
                          ? p(
                              "Estimated wait = people ahead × the average time set by the business. It is an estimate, not a live measurement.",
                              "আনুমানিক অপেক্ষা = আপনার সামনে যত জন × ব্যবসার দেওয়া গড় সময়। এটি একটি অনুমান, সরাসরি মাপা সময় নয়।",
                              "अनुमानित इंतज़ार = आपसे आगे के लोग × व्यवसाय द्वारा दिया औसत समय। यह अनुमान है, सीधा मापा समय नहीं।"
                            )
                          : p(
                              "No average service time was set, so no wait estimate is shown.",
                              "গড় সময় দেওয়া নেই, তাই অপেক্ষার অনুমান দেখানো হচ্ছে না।",
                              "औसत समय नहीं दिया गया, इसलिए इंतज़ार का अनुमान नहीं दिखाया गया।"
                            )}
                      </p>
                    )}
                    {mine && (
                      <div className="rounded-xl border border-white/8 bg-white/[0.02] p-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{p("Manage queue", "লাইন পরিচালনা", "कतार प्रबंधन")}</p>
                        {d.joiners.length === 0 ? (
                          <p className="mt-1 text-xs text-slate-500">{p("Nobody is waiting.", "কেউ অপেক্ষা করছে না।", "कोई इंतज़ार नहीं कर रहा।")}</p>
                        ) : (
                          <ul className="mt-2 space-y-1.5">
                            {d.joiners.map((j, idx) => (
                              <li key={j.id} className="flex items-center gap-2 text-xs">
                                <span className="grid h-6 w-8 place-items-center rounded-md bg-white/8 font-mono text-[11px]">#{j.token}</span>
                                <span className="flex-1 truncate text-slate-200">{j.name}{j.id === user?.id ? ` (${t("module_you")})` : ""}</span>
                                <span className="text-slate-500">{idx + 1}</span>
                                <button onClick={() => serveJoiner(it, j.id)} className="inline-flex items-center gap-1 rounded-md border border-emerald-400/25 bg-emerald-400/10 px-2 py-1 text-[11px] text-emerald-200 hover:bg-emerald-400/20">
                                  <CheckCircle2 className="h-3 w-3" /> {p("Done", "সম্পন্ন", "पूरा")}
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    {myBooking && (
                      <div className="rounded-xl border border-cyan-400/25 bg-cyan-400/[0.07] p-3.5">
                        <p className="text-sm font-semibold text-cyan-100">{p("Your slot", "আপনার স্লট", "आपका स्लॉट")}: {myBooking.slot}</p>
                        <button onClick={() => cancelBooking(it, myBooking.by)} className="mt-2 inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1 text-[11px] text-slate-200 hover:bg-white/10">
                          {p("Cancel booking", "বুকিং বাতিল", "बुकिंग रद्द करें")}
                        </button>
                      </div>
                    )}
                    <div className="flex flex-wrap gap-1.5">
                      {d.slots.map((slot) => {
                        const taken = d.bookings.find((b) => b.slot === slot);
                        const byMe = Boolean(taken && user && taken.by === user.id);
                        return (
                          <button
                            key={slot}
                            disabled={Boolean(taken) || closed || Boolean(myBooking)}
                            onClick={() => bookSlot(it, slot)}
                            className={cn(
                              "rounded-lg border px-2.5 py-1.5 text-xs font-medium transition",
                              taken
                                ? byMe
                                  ? "border-cyan-400/40 bg-cyan-400/10 text-cyan-200"
                                  : "border-white/8 bg-white/[0.02] text-slate-600 line-through"
                                : "border-white/12 bg-white/[0.04] text-slate-200 hover:border-brand/50 hover:bg-brand/15 disabled:cursor-not-allowed disabled:opacity-50"
                            )}
                            title={taken ? (byMe ? p("Booked by you", "আপনার বুকিং", "आपकी बुकिंग") : p("Already booked", "বুক হয়ে গেছে", "बुक हो चुका")) : closed ? p("Closed", "বন্ধ", "बंद") : p("Book this slot", "এই স্লট বুক করুন", "यह स्लॉट बुक करें")}
                          >
                            <Clock3 className="mr-1 inline h-3 w-3" />
                            {slot}
                          </button>
                        );
                      })}
                    </div>
                    {mine && d.bookings.length > 0 && (
                      <div className="rounded-xl border border-white/8 bg-white/[0.02] p-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{p("Bookings", "বুকিং", "बुकिंग")}</p>
                        <ul className="mt-2 space-y-1.5">
                          {d.bookings.map((b) => (
                            <li key={b.by} className="flex items-center gap-2 text-xs">
                              <span className="rounded-md bg-white/8 px-2 py-0.5 font-mono text-[11px]">{b.slot}</span>
                              <span className="flex-1 truncate text-slate-200">{b.name}</span>
                              <button onClick={() => cancelBooking(it, b.by)} className="text-[11px] text-rose-300 hover:underline">{p("Cancel", "বাতিল", "रद्द")}</button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {d.bookings.length === 0 && d.slots.length > 0 && (
                      <p className="text-[11px] text-slate-500">{p("No bookings yet.", "এখনো কোনো বুকিং নেই।", "अभी कोई बुकिंग नहीं।")}</p>
                    )}
                  </>
                )}

                <div className="mt-auto flex flex-wrap items-center gap-2 pt-1 text-[11px] text-slate-400">
                  <span>{t("module_owner")}: {mine ? t("module_you") : it.owner_name}</span>
                  <span>· {fmtDate(it.created_at, lang)}</span>
                  {mine && (
                    <>
                      <button onClick={() => toggleOpen(it)} className="ml-auto rounded-lg border border-white/10 px-2.5 py-1 text-[11px] text-slate-200 hover:bg-white/5">
                        {closed ? p("Reopen", "আবার খুলুন", "फिर खोलें") : p("Close", "বন্ধ করুন", "बंद करें")}
                      </button>
                      <button onClick={() => remove(it)} className="rounded-lg border border-rose-500/25 px-2 py-1 text-rose-200 hover:bg-rose-500/15" title={t("common_delete")}>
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

      <Notice tone="warn">
        {p(
          "LineFree works only when a shop, clinic or office actually manages its queue or slots here. Wait times are estimates based on the average the business sets — never live GPS or real-time data. Created queues are public and do not verify the business.",
          "লাইনফ্রি তখনই কাজ করে যখন দোকান, ক্লিনিক বা অফিস সত্যিই এখানে লাইন বা স্লট পরিচালনা করে। অপেক্ষার সময় ব্যবসার দেওয়া গড় থেকে অনুমান — কখনোই লাইভ জিপিএস বা রিয়েল-টাইম তথ্য নয়। তৈরি করা লাইন প্রকাশ্য এবং ব্যবসার যাচাই করা হয় না।",
          "लाइनफ़्री तभी काम करता है जब दुकान, क्लिनिक या दफ़्तर वाकई यहाँ कतार या स्लॉट चलाता है। प्रतीक्षा समय व्यवसाय के औसत से अनुमान है — कभी लाइव GPS या रियल-टाइम डेटा नहीं। बनाई गई कतारें सार्वजनिक हैं और व्यवसाय सत्यापित नहीं होता।"
        )}
      </Notice>
    </div>
  );
}
