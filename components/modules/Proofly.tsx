"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { BadgeCheck, Building2, Check, Clock3, Send, ShieldCheck, Trash2, UserRound, X } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import { addItem, deleteItem, listItems, logActivity } from "@/lib/store";
import { moderateVerification } from "@/lib/moderation";
import type { Item } from "@/lib/types";
import { Badge, Button, EmptyState, Notice, Spinner, cardCls, inputCls } from "@/components/ui";
import { cn, fmtDate } from "@/lib/utils";

const KINDS = [
  { value: "profile", en: "Personal profile", bn: "ব্যক্তিগত প্রোফাইল", hi: "व्यक्तिगत प्रोफ़ाइल" },
  { value: "business", en: "Business / shop", bn: "ব্যবসা / দোকান", hi: "व्यवसाय / दुकान" },
];

export function ProoflyModule() {
  const { t, p, lang } = useI18n();
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [kind, setKind] = useState("profile");
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [acting, setActing] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setItems(await listItems("proofly"));
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const isAdmin = user?.role === "admin";
  const mine = useMemo(() => (user ? items.filter((i) => i.owner_id === user.id) : []), [items, user]);
  const pending = useMemo(() => items.filter((i) => i.status === "pending"), [items]);
  const hasPending = mine.some((i) => i.status === "pending");

  const kindLabel = (v: string) => KINDS.find((k) => k.value === v)?.[lang] || v;

  const statusLabel = (s: string) =>
    s === "approved"
      ? p("Approved", "অনুমোদিত", "स्वीकृत")
      : s === "rejected"
      ? p("Not approved", "অনুমোদিত নয়", "स्वीकृत नहीं")
      : p("Pending review", "পর্যালোচনার অপেক্ষায়", "समीक्षा में");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      toast(t("common_login_required"), "err");
      return;
    }
    if (hasPending) {
      toast(p("You already have a pending request.", "আপনার একটি আবেদন ইতিমধ্যেই অপেক্ষমাণ।", "आपका एक अनुरोध पहले से लंबित है।"), "err");
      return;
    }
    if (!name.trim() || !note.trim()) {
      toast(p("Add the name and what should be checked.", "নাম ও কী যাচাই করা উচিত তা লিখুন।", "नाम और क्या जाँचना है, लिखें।"), "err");
      return;
    }
    setBusy(true);
    try {
      await addItem(
        {
          module: "proofly",
          title: `${kindLabel(kind)}: ${name.trim()}`,
          description: note.trim(),
          category: kind,
          location: "",
          status: "pending",
          data: { kind, verify_name: name.trim(), note: note.trim(), link: link.trim() },
        },
        { id: user.id, name: user.name }
      );
      logActivity(user.id, `Proofly verification requested (${kind})`);
      setKind("profile");
      setName("");
      setNote("");
      setLink("");
      toast(p("Request submitted for review.", "অনুরোধ পর্যালোচনার জন্য জমা হয়েছে।", "अनुरोध समीक्षा के लिए जमा हुआ।"));
      await refresh();
    } catch (e: any) {
      toast(e?.message || t("common_error"), "err");
    } finally {
      setBusy(false);
    }
  }

  async function decide(it: Item, approve: boolean) {
    if (!isAdmin || acting) return;
    setActing(it.id);
    try {
      await moderateVerification(it, approve);
      await refresh();
      await refreshUser();
      toast(
        approve
          ? p("Approved. Platform badge added.", "অনুমোদিত। প্ল্যাটফর্ম ব্যাজ যোগ হয়েছে।", "स्वीकृत। प्लेटफ़ॉर्म बैज जुड़ा।")
          : p("Request rejected.", "অনুরোধ প্রত্যাখ্যাত।", "अनुरोध अस्वीकृत।")
      );
    } catch (e: any) {
      toast(e?.message || t("common_error"), "err");
    } finally {
      setActing(null);
    }
  }

  async function remove(it: Item) {
    if (!window.confirm(t("common_confirm_delete"))) return;
    await deleteItem(it.id);
    await refresh();
  }

  return (
    <div className="space-y-6">
      <div className={cn(cardCls, "flex flex-col gap-4 p-5 sm:flex-row sm:items-center")}>
        <span className={cn("grid h-14 w-14 shrink-0 place-items-center rounded-2xl border", user?.verified ? "border-emerald-400/40 bg-emerald-400/10" : "border-white/10 bg-white/[0.04]")}>
          <ShieldCheck className={cn("h-7 w-7", user?.verified ? "text-emerald-300" : "text-slate-400")} />
        </span>
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-bold">{p("Your verification status", "আপনার যাচাইয়ের অবস্থা", "आपकी सत्यापन स्थिति")}</h2>
            {user?.verified ? (
              <Badge tone="green"><BadgeCheck className="h-3 w-3" /> {p("Platform verified", "প্ল্যাটফর্মে যাচাইকৃত", "प्लेटफ़ॉर्म सत्यापित")}</Badge>
            ) : (
              <Badge tone="slate">{p("Not verified yet", "এখনো যাচাই হয়নি", "अभी सत्यापित नहीं")}</Badge>
            )}
          </div>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            {p(
              "A Proofly badge means the platform reviewed the details you submitted. It is NOT a government, legal or identity certificate — and never upload Aadhaar, PAN, bank details or passwords here.",
              "প্রুফলি ব্যাজ মানে প্ল্যাটফর্ম আপনার দেওয়া তথ্য দেখেছে। এটি সরকারি, আইনি বা পরিচয়পত্র নয় — এখানে কখনো আধার, প্যান, ব্যাংকের তথ্য বা পাসওয়ার্ড আপলোড করবেন না।",
              "प्रूफली बैज का मतलब है कि प्लेटफ़ॉर्म ने आपकी दी जानकारी देखी। यह सरकारी, कानूनी या पहचान प्रमाणपत्र नहीं है — यहाँ कभी आधार, PAN, बैंक जानकारी या पासवर्ड अपलोड न करें।"
            )}
          </p>
        </div>
      </div>

      {!user ? (
        <Notice tone="info">{t("module_login_to_post")}</Notice>
      ) : hasPending ? (
        <Notice tone="warn">
          {p("Your verification request is waiting for review. You will get a notification when it is decided.", "আপনার যাচাইয়ের অনুরোধ পর্যালোচনার অপেক্ষায়। সিদ্ধান্ত হলে নোটিফিকেশন পাবেন।", "आपका सत्यापन अनुरोध समीक्षा में है। फ़ैसला होने पर सूचना मिलेगी।")}
        </Notice>
      ) : (
        <form onSubmit={submit} className={cn(cardCls, "grid gap-3 p-5 sm:grid-cols-2")}>
          <div className="sm:col-span-2 flex items-center gap-2 text-sm font-semibold">
            <Send className="h-4 w-4 text-violet-300" /> {p("Request verification", "যাচাইয়ের অনুরোধ করুন", "सत्यापन का अनुरोध करें")}
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted">{p("What to verify?", "কী যাচাই করতে হবে?", "क्या सत्यापित करना है?")}</label>
            <select className={inputCls} value={kind} onChange={(e) => setKind(e.target.value)}>
              {KINDS.map((k) => (
                <option key={k.value} value={k.value}>{k[lang]}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted">{p("Name to show on the badge", "ব্যাজে দেখানোর নাম", "बैज पर दिखाने का नाम")} *</label>
            <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder={user.name} />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-medium text-muted">{p("Public link that supports it (optional)", "সমর্থনকারী প্রকাশ্য লিংক (ঐচ্ছিক)", "समर्थन करने वाला सार्वजनिक लिंक (वैकल्पिक)")}</label>
            <input className={inputCls} value={link} onChange={(e) => setLink(e.target.value)} placeholder={p("e.g. your shop page, GitHub profile or business website", "যেমন: দোকানের পাতা, গিটহাব প্রোফাইল বা ব্যবসার ওয়েবসাইট", "जैसे: दुकान का पेज, GitHub प्रोफ़ाइल या व्यवसाय की वेबसाइट")} />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-medium text-muted">{p("What should we check? (no ID numbers)", "কী যাচাই করব? (কোনো আইডি নম্বর নয়)", "हमें क्या जाँचना चाहिए? (कोई आईडी नंबर नहीं)")} *</label>
            <textarea className={cn(inputCls, "min-h-[76px]")} value={note} onChange={(e) => setNote(e.target.value)} placeholder={p("e.g. I run Sharma Hardware in Dum Dum; the shop page and phone number are public. Please don't write Aadhaar/PAN/bank numbers.", "যেমন: আমি ডামডামে শর্মা হার্ডওয়্যার চালাই; দোকানের পাতা ও ফোন নম্বর প্রকাশ্য। আধার/প্যান/ব্যাংক নম্বর লিখবেন না।", "जैसे: मैं दमदम में शर्मा हार्डवेयर चलाता हूँ; दुकान का पेज और फ़ोन सार्वजनिक है। आधार/PAN/बैंक नंबर न लिखें।")} />
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" disabled={busy}>{busy ? <Spinner /> : <ShieldCheck className="h-4 w-4" />} {p("Submit for review", "পর্যালোচনায় জমা দিন", "समीक्षा के लिए भेजें")}</Button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        <h2 className="text-lg font-bold">{p("Your requests", "আপনার অনুরোধ", "आपके अनुरोध")}</h2>
        {loading ? (
          <div className="flex items-center gap-2 py-4 text-sm text-muted"><Spinner /> {t("common_loading")}</div>
        ) : !user || mine.length === 0 ? (
          <EmptyState icon={ShieldCheck} title={t("module_no_items")} />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {mine.map((it) => (
              <article key={it.id} className={cn(cardCls, "p-4")}>
                <div className="flex flex-wrap items-center gap-1.5">
                  {it.data?.kind === "business" ? <Badge tone="violet"><Building2 className="h-3 w-3" /> {kindLabel("business")}</Badge> : <Badge tone="blue"><UserRound className="h-3 w-3" /> {kindLabel("profile")}</Badge>}
                  <Badge tone={it.status === "approved" ? "green" : it.status === "rejected" ? "rose" : "amber"}>
                    {it.status === "pending" ? <Clock3 className="h-3 w-3" /> : it.status === "approved" ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
                    {statusLabel(it.status)}
                  </Badge>
                </div>
                <h3 className="mt-2 text-sm font-semibold">{it.title}</h3>
                {it.description && <p className="mt-1 text-xs leading-relaxed text-muted">{it.description}</p>}
                {it.data?.link && <p className="mt-1 break-all text-[11px] text-cyan-300/80">{String(it.data.link)}</p>}
                <div className="mt-3 flex items-center gap-2 text-[11px] text-slate-400">
                  <span>{fmtDate(it.created_at, lang)}</span>
                  {it.status !== "pending" && it.data?.decided_at && <span>· {p("Decided", "সিদ্ধান্ত", "निर्णय")}: {fmtDate(String(it.data.decided_at), lang)}</span>}
                  <button onClick={() => remove(it)} className="ml-auto rounded-lg border border-rose-500/25 px-2 py-1 text-rose-200 hover:bg-rose-500/15" title={t("common_delete")}>
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {isAdmin && (
        <div className="space-y-3">
          <h2 className="flex flex-wrap items-center gap-2 text-lg font-bold">
            {t("admin_pending")} <Badge tone={pending.length ? "amber" : "slate"}>{pending.length}</Badge>
          </h2>
          {pending.length === 0 ? (
            <EmptyState icon={ShieldCheck} title={t("admin_no_pending")} />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {pending.map((it) => (
                <article key={it.id} className={cn(cardCls, "p-4")}>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone="amber">{kindLabel(String(it.data?.kind || "profile"))}</Badge>
                    <span className="text-[11px] text-slate-400">{it.owner_name} · {fmtDate(it.created_at, lang)}</span>
                  </div>
                  <h3 className="mt-2 text-sm font-semibold">{it.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted">{it.description}</p>
                  {it.data?.link && <p className="mt-1 break-all text-[11px] text-cyan-300/80">{String(it.data.link)}</p>}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button size="sm" onClick={() => decide(it, true)} disabled={acting === it.id}><Check className="h-3.5 w-3.5" /> {t("admin_approve")}</Button>
                    <Button size="sm" variant="danger" onClick={() => decide(it, false)} disabled={acting === it.id}><X className="h-3.5 w-3.5" /> {t("admin_reject")}</Button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      <Notice tone="info">
        {p(
          "How Proofly decides: an admin checks that the request is complete and that any public link matches the name. Approval gives a platform badge only. It does not verify legal identity and creates no legal obligation.",
          "প্রুফলি যেভাবে সিদ্ধান্ত নেয়: একজন অ্যাডমিন দেখেন অনুরোধটি সম্পূর্ণ কি না এবং প্রকাশ্য লিংক নামের সঙ্গে মেলে কি না। অনুমোদনে শুধু প্ল্যাটফর্ম ব্যাজ মেলে। এটি আইনি পরিচয় যাচাই করে না এবং কোনো আইনি দায় তৈরি করে না।",
          "प्रूफली कैसे तय करता है: एक एडमिन देखता है कि अनुरोध पूरा है या नहीं और सार्वजनिक लिंक नाम से मेल खाता है या नहीं। मंज़ूरी से केवल प्लेटफ़ॉर्म बैज मिलता है। यह कानूनी पहचान सत्यापित नहीं करता और कोई कानूनी दायित्व नहीं बनाता।"
        )}
      </Notice>
    </div>
  );
}
