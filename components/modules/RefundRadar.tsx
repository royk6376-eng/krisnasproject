"use client";

import { useCallback, useEffect, useState } from "react";
import { Bell, Copy, Download, Plus, Trash2, Wallet, X } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import { addItem, deleteItem, listItems, logActivity, updateItem } from "@/lib/store";
import type { Item } from "@/lib/types";
import { Badge, Button, EmptyState, Notice, Spinner, btnGhost, btnPrimary, cardCls, inputCls } from "@/components/ui";
import { cn, downloadText, fmtDate } from "@/lib/utils";

const STATUSES = ["submitted", "acknowledged", "in_progress", "refunded", "rejected"] as const;

function stepsLabel(p: (a: string, b: string, c: string) => string) {
  return [
    { value: "submitted", label: p("Submitted", "জমা দেওয়া", "जमा किया") },
    { value: "acknowledged", label: p("Acknowledged", "স্বীকৃত", "स्वीकृत") },
    { value: "in_progress", label: p("In progress", "চলছে", "जारी") },
    { value: "refunded", label: p("Refunded", "ফেরত পাওয়া গেছে", "रिफंड मिला") },
    { value: "rejected", label: p("Rejected", "প্রত্যাখ্যাত", "अस्वीकार") },
  ];
}

function draftFor(data: Record<string, any>, lang: string): string {
  const merchant = data.merchant || "[Merchant / company]";
  const amount = data.amount || "[amount]";
  const date = data.txn_date || "[date]";
  const orderId = data.order_id || "[order / transaction ID]";
  const method = data.method || "[payment method]";
  const ref = data.ref_no || "[complaint reference number]";
  const problem = data.problem || "[describe the problem briefly]";
  if (lang === "bn") {
    return `বিষয়: রিফান্ডের অনুরোধ — অর্ডার/লেনদেন ${orderId}\n\nপ্রিয় ${merchant} গ্রাহক সহায়তা দল,\n\nআমি ${date} তারিখে ${method} মাধ্যমে ₹${amount} দিয়ে ${orderId} নম্বরের লেনদেন করি। সমস্যা: ${problem}।\n\nআমি ইতিমধ্যে সহায়তা টিমের সঙ্গে কথা বলেছি (রেফারেন্স: ${ref})। অনুগ্রহ করে আমার রিফান্ড ₹${amount} যত দ্রুত সম্ভব প্রক্রিয়া করুন এবং লিখিতভাবে জানান কত দিনে পাব।\n\nধন্যবাদ,\n[আপনার নাম]\n[যোগাযোগ]`;
  }
  if (lang === "hi") {
    return `विषय: रिफंड अनुरोध — ऑर्डर/लेन-देन ${orderId}\n\nप्रिय ${merchant} ग्राहक सहायता टीम,\n\nमैंने ${date} को ${method} से ₹${amount} का भुगतान किया (आईडी: ${orderId})। समस्या: ${problem}।\n\nमैंने पहले भी सहायता टीम से संपर्क किया है (संदर्भ: ${ref})। कृपया मेरा ₹${amount} रिफंड जल्द से जल्द प्रोसेस करें और लिखित में बताएँ कि कितने दिनों में मिलेगा।\n\nधन्यवाद,\n[आपका नाम]\n[संपर्क]`;
  }
  return `Subject: Refund request — Order / transaction ${orderId}\n\nDear ${merchant} customer support,\n\nI paid ₹${amount} on ${date} using ${method} for the order/transaction ${orderId}. Issue: ${problem}.\n\nI already contacted support (reference: ${ref}). Please process my refund of ₹${amount} within a reasonable time and confirm in writing how many days it will take.\n\nThank you,\n[Your name]\n[Contact]`;
}

export function RefundRadarModule() {
  const { t, p, lang } = useI18n();
  const { user } = useAuth();
  const { toast } = useToast();
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({});
  const [openId, setOpenId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setItems(await listItems("refundradar"));
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const labels = stepsLabel(p);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      toast(t("common_login_required"), "err");
      return;
    }
    if (!(form.merchant || "").trim() || !(form.amount || "").trim() || !(form.problem || "").trim()) {
      toast(p("Add merchant, amount and problem details.", "ব্যবসা/কোম্পানি, টাকার পরিমাণ ও সমস্যা লিখুন।", "व्यापारी, रक़म और समस्या की जानकारी लिखें।"), "err");
      return;
    }
    setBusy(true);
    try {
      const title = `${form.merchant.trim()} — ₹${form.amount.trim()}`;
      await addItem(
        {
          module: "refundradar",
          title,
          description: form.problem.trim(),
          status: "submitted",
          data: {
            merchant: form.merchant.trim(),
            amount: form.amount.trim(),
            txn_date: form.txn_date || "",
            order_id: form.order_id || "",
            method: form.method || "",
            ref_no: form.ref_no || "",
            problem: form.problem.trim(),
            followup: form.followup || "",
          },
        },
        { id: user.id, name: user.name }
      );
      logActivity(user.id, `Refund case created: ${title}`);
      setForm({});
      setShowForm(false);
      toast(p("Refund case created.", "রিফান্ডের কেস তৈরি হয়েছে।", "रिफंड केस बन गया।"));
      await refresh();
    } catch (e: any) {
      toast(e?.message || t("common_error"), "err");
    } finally {
      setBusy(false);
    }
  }

  async function updateCase(it: Item, patch: { status?: string; data?: Record<string, any> }) {
    try {
      await updateItem(it.id, patch as Partial<Item>);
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

  async function copyDraft(it: Item) {
    try {
      await navigator.clipboard.writeText(draftFor(it.data || {}, lang));
      toast(t("common_copied"));
    } catch {
      toast(t("common_error"), "err");
    }
  }

  async function saveDraftFile(it: Item) {
    downloadText(`refund-complaint-${it.id.slice(-6)}.txt`, draftFor(it.data || {}, lang));
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-muted">{p("Keep every refund and complaint in one place with dates, reference numbers and drafts.", "প্রতিটি রিফান্ড ও অভিযোগ তারিখ, রেফারেন্স নম্বর ও খসড়াসহ এক জায়গায় রাখুন।", "हर रिफंड और शिकायत तारीख़, संदर्भ नंबर और ड्राफ़्ट के साथ एक जगह रखें।")}</p>
        {user ? (
          <Button onClick={() => setShowForm((v) => !v)} variant={showForm ? "ghost" : "primary"} className="shrink-0">
            {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {showForm ? t("common_cancel") : p("New case", "নতুন কেস", "नया केस")}
          </Button>
        ) : (
          <Badge tone="amber">{t("module_login_to_post")}</Badge>
        )}
      </div>

      {showForm && user && (
        <form onSubmit={submit} className={cn(cardCls, "anim-fade-up grid gap-3 p-5 sm:grid-cols-2")}>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted">{p("Merchant / company", "ব্যবসা / কোম্পানি", "व्यापारी / कंपनी")} *</label>
            <input className={inputCls} value={form.merchant || ""} onChange={(e) => setForm((f) => ({ ...f, merchant: e.target.value }))} placeholder={p("e.g. ABC Store / XYZ Bank", "যেমন: ABC Store / XYZ Bank", "जैसे: ABC Store / XYZ Bank")} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted">{p("Amount (₹)", "টাকা (₹)", "रक़म (₹)")} *</label>
              <input className={inputCls} value={form.amount || ""} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} inputMode="decimal" placeholder="999" required />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted">{t("common_date")}</label>
              <input type="date" className={inputCls} value={form.txn_date || ""} onChange={(e) => setForm((f) => ({ ...f, txn_date: e.target.value }))} />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted">{p("Order / transaction ID", "অর্ডার / লেনদেন আইডি", "ऑर्डर / लेन-देन आईडी")}</label>
            <input className={inputCls} value={form.order_id || ""} onChange={(e) => setForm((f) => ({ ...f, order_id: e.target.value }))} />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted">{p("Payment method", "পেমেন্ট পদ্ধতি", "भुगतान का तरीक़ा")}</label>
            <input className={inputCls} value={form.method || ""} onChange={(e) => setForm((f) => ({ ...f, method: e.target.value }))} placeholder={p("UPI / card / bank transfer / cash", "UPI / কার্ড / ব্যাংক / নগদ", "UPI / कार्ड / बैंक / नक़द")} />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted">{p("Complaint reference number", "অভিযোগ রেফারেন্স নম্বর", "शिकायत संदर्भ नंबर")}</label>
            <input className={inputCls} value={form.ref_no || ""} onChange={(e) => setForm((f) => ({ ...f, ref_no: e.target.value }))} />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted">{p("Next follow-up date", "পরের ফলো-আপ তারিখ", "अगली फ़ॉलो-अप तारीख़")}</label>
            <input type="date" className={inputCls} value={form.followup || ""} onChange={(e) => setForm((f) => ({ ...f, followup: e.target.value }))} />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-medium text-muted">{p("What went wrong?", "কী সমস্যা হয়েছে?", "क्या समस्या हुई?")} *</label>
            <textarea className={cn(inputCls, "min-h-[70px]")} value={form.problem || ""} onChange={(e) => setForm((f) => ({ ...f, problem: e.target.value }))} placeholder={p("e.g. Order cancelled by the store but refund not received after 7 days.", "যেমন: দোকান অর্ডার বাতিল করেছে কিন্তু ৭ দিনেও টাকা ফেরত আসেনি।", "जैसे: दुकान ने ऑर्डर रद्द किया पर 7 दिन में पैसा वापस नहीं आया।")} required />
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" disabled={busy}>{busy ? <Spinner /> : <Wallet className="h-4 w-4" />} {p("Create refund case", "রিফান্ডের কেস বানান", "रिफंड केस बनाएँ")}</Button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="flex items-center gap-2 py-6 text-sm text-muted"><Spinner /> {t("common_loading")}</div>
      ) : !user || items.filter((i) => i.owner_id === user.id).length === 0 ? (
        <EmptyState icon={Wallet} title={t("module_no_items")} sub={!user ? t("common_login_required") : undefined} />
      ) : (
        <div className="space-y-4">
          {items
            .filter((i) => user && i.owner_id === user.id)
            .map((it) => {
              const idx = STATUSES.indexOf(it.status as (typeof STATUSES)[number]);
              const rejected = it.status === "rejected";
              const done = it.status === "refunded";
              const open = openId === it.id;
              const followup = String(it.data?.followup || "");
              const followDue = followup && !done && !rejected && new Date(followup).getTime() <= Date.now() + 86400000;
              return (
                <article key={it.id} className={cn(cardCls, "p-5")}>
                  <div className="flex flex-wrap items-start gap-2">
                    <div>
                      <h3 className="text-base font-semibold">{it.title}</h3>
                      <p className="mt-0.5 text-xs text-muted">{it.description}</p>
                    </div>
                    <div className="ml-auto flex flex-wrap items-center gap-1.5">
                      {followDue && <Badge tone="amber"><Bell className="h-3 w-3" /> {p("Follow up", "ফলো-আপ", "फ़ॉलो-अप")}</Badge>}
                      <Badge tone={done ? "green" : rejected ? "rose" : "blue"}>{labels.find((s) => s.value === it.status)?.label || it.status}</Badge>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center gap-1.5">
                    {labels.slice(0, 4).map((s, i) => {
                      const passed = !rejected && idx >= i;
                      return (
                        <div key={s.value} className="flex flex-1 items-center gap-1.5">
                          <div className={cn("h-1.5 flex-1 rounded-full", passed ? (done ? "bg-emerald-400" : "bg-brand") : "bg-white/10")} />
                          <span className={cn("hidden text-[10px] sm:inline", passed ? "text-slate-200" : "text-slate-500")}>{s.label}</span>
                        </div>
                      );
                    })}
                  </div>

                  <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs sm:grid-cols-4">
                    {it.data?.amount && <div><dt className="text-slate-500">{p("Amount", "টাকা", "रक़म")}</dt><dd className="font-medium text-slate-100">₹{it.data.amount}</dd></div>}
                    {it.data?.txn_date && <div><dt className="text-slate-500">{t("common_date")}</dt><dd className="text-slate-200">{fmtDate(String(it.data.txn_date))}</dd></div>}
                    {it.data?.order_id && <div><dt className="text-slate-500">{p("Order ID", "অর্ডার আইডি", "ऑर्डर आईडी")}</dt><dd className="break-all text-slate-200">{it.data.order_id}</dd></div>}
                    {it.data?.ref_no && <div><dt className="text-slate-500">{p("Complaint ref", "অভিযোগ রেফারেন্স", "शिकायत संदर्भ")}</dt><dd className="break-all text-slate-200">{it.data.ref_no}</dd></div>}
                    {followup && <div><dt className="text-slate-500">{p("Next follow-up", "পরের ফলো-আপ", "अगला फ़ॉलो-अप")}</dt><dd className={cn(followDue ? "text-amber-300" : "text-slate-200")}>{fmtDate(followup)}</dd></div>}
                    {it.data?.method && <div><dt className="text-slate-500">{p("Method", "পদ্ধতি", "तरीक़ा")}</dt><dd className="text-slate-200">{it.data.method}</dd></div>}
                  </dl>

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <select
                      className={cn(inputCls, "w-auto py-1.5 text-xs")}
                      value={it.status}
                      onChange={(e) => updateCase(it, { status: e.target.value })}
                      aria-label={t("common_status")}
                    >
                      {labels.map((s) => (
                        <option key={s.value} value={s.value}>{s.label}</option>
                      ))}
                    </select>
                    <button onClick={() => setOpenId(open ? null : it.id)} className={cn(btnGhost, "px-3 py-1.5 text-xs")}>
                      {open ? p("Hide complaint draft", "খসড়া লুকান", "ड्राफ़्ट छिपाएँ") : p("Complaint draft", "অভিযোগের খসড়া", "शिकायत ड्राफ़्ट")}
                    </button>
                    <button onClick={() => copyDraft(it)} className={cn(btnGhost, "px-3 py-1.5 text-xs")}><Copy className="h-3.5 w-3.5" /> {t("common_copy")}</button>
                    <button onClick={() => saveDraftFile(it)} className={cn(btnGhost, "px-3 py-1.5 text-xs")}><Download className="h-3.5 w-3.5" /> .txt</button>
                    <button onClick={() => remove(it)} className="ml-auto inline-flex items-center rounded-lg border border-rose-500/25 px-2.5 py-1.5 text-xs text-rose-200 hover:bg-rose-500/15">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {open && (
                    <textarea readOnly className={cn(inputCls, "mt-3 min-h-[190px] font-mono text-xs leading-relaxed text-slate-200")} value={draftFor(it.data || {}, lang)} />
                  )}
                </article>
              );
            })}
        </div>
      )}
      <Notice tone="info">
        {p(
          "RefundRadar is a personal tracker. It does not connect to banks, merchants or government complaint systems. For unresolved bank issues you can escalate to the RBI Ombudsman; for consumer issues call the National Consumer Helpline 1915.",
          "রিফান্ডরাডার একটি ব্যক্তিগত ট্র্যাকার। এটি ব্যাংক, বিক্রেতা বা সরকারি অভিযোগ ব্যবস্থার সঙ্গে যুক্ত নয়। ব্যাংকের সমস্যা না মিটলে RBI ওম্বুডসম্যানে যেতে পারেন; ভোক্তা সমস্যায় জাতীয় ভোক্তা হেল্পলাইন ১৯১৫-এ ফোন করুন।",
          "रिफंडरडार एक निजी ट्रैकर है। यह बैंक, विक्रेता या सरकारी शिकायत व्यवस्था से जुड़ा नहीं है। बैंक की समस्या हल न हो तो RBI ऑम्बुड्समैन से शिकायत करें; उपभोक्ता समस्या पर राष्ट्रीय उपभोक्ता हेल्पलाइन 1915 पर कॉल करें।"
        )}
      </Notice>
    </div>
  );
}
