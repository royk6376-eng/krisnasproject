"use client";

import { useCallback, useEffect, useState } from "react";
import { ImagePlus, Images, MapPin, Send, Trash2, X } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import { addItem, deleteItem, listItems, logActivity } from "@/lib/store";
import type { Item } from "@/lib/types";
import { Badge, Button, EmptyState, Notice, Spinner, cardCls, inputCls } from "@/components/ui";
import { cn, fmtDate, readFileAsDataURL } from "@/lib/utils";

function CompareCard({ before, after, beforeLabel, afterLabel }: { before: string; after: string; beforeLabel: string; afterLabel: string }) {
  const [pos, setPos] = useState(50);
  return (
    <div className="relative overflow-hidden rounded-xl border border-white/10 bg-black/40" style={{ aspectRatio: "4 / 3" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={after} alt={afterLabel} className="absolute inset-0 h-full w-full object-cover" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={before} alt={beforeLabel} className="absolute inset-0 h-full w-full object-cover" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }} />
      <span className="absolute left-2 top-2 rounded-full bg-black/65 px-2.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur">{beforeLabel}</span>
      <span className="absolute right-2 top-2 rounded-full bg-black/65 px-2.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur">{afterLabel}</span>
      <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-white/85 shadow-[0_0_12px_rgba(79,140,255,0.9)]" style={{ left: `${pos}%` }} />
      <input
        type="range"
        min={0}
        max={100}
        value={pos}
        onChange={(e) => setPos(Number(e.target.value))}
        aria-label="Compare before and after"
        className="ba-range absolute inset-x-0 bottom-2 mx-auto w-[92%]"
      />
    </div>
  );
}

export function ThenAndNowModule() {
  const { t, p } = useI18n();
  const { user } = useAuth();
  const { toast } = useToast();
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const [note, setNote] = useState("");
  const [before, setBefore] = useState("");
  const [after, setAfter] = useState("");
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    setItems(await listItems("thenandnow"));
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  function pick(setter: (v: string) => void, file: File | null) {
    if (!file) return;
    readFileAsDataURL(file, 520 * 1024)
      .then((url) => setter(url))
      .catch(() =>
        toast(p("Image too large (max 520 KB) or unreadable.", "ছবি অনেক বড় (সর্বোচ্চ ৫২০ KB) বা পড়া যাচ্ছে না।", "तस्वीर बहुत बड़ी है (अधिकतम 520 KB) या पढ़ी नहीं गई।"), "err")
      );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      toast(t("common_login_required"), "err");
      return;
    }
    if (!title.trim() || !before || !after) {
      toast(p("Add a title, an old photo and a current photo.", "শিরোনাম, পুরোনো ছবি ও বর্তমান ছবি দিন।", "शीर्षक, पुरानी फ़ोटो और मौजूदा फ़ोटो जोड़ें।"), "err");
      return;
    }
    setBusy(true);
    try {
      await addItem(
        { module: "thenandnow", title: title.trim(), description: note.trim(), location: location.trim(), data: { before, after, note: note.trim() } },
        { id: user.id, name: user.name }
      );
      logActivity(user.id, `ThenAndNow post: ${title.trim()}`);
      setTitle("");
      setLocation("");
      setNote("");
      setBefore("");
      setAfter("");
      setShowForm(false);
      toast(p("Comparison posted!", "তুলনা পোস্ট হয়েছে!", "तुलना पोस्ट हुई!"));
      await refresh();
    } catch (e: any) {
      toast(e?.message || t("common_error"), "err");
    } finally {
      setBusy(false);
    }
  }

  async function remove(it: Item) {
    if (!window.confirm(t("common_confirm_delete"))) return;
    await deleteItem(it.id);
    await refresh();
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-muted">{p("Upload an old photo and a new photo of the same place, then drag the slider to compare.", "একই জায়গার পুরোনো ও নতুন ছবি দিন, তারপর স্লাইডার টেনে তুলনা করুন।", "एक ही जगह की पुरानी और नई फ़ोटो डालें, फिर स्लाइडर खींचकर तुलना करें।")}</p>
        {user && (
          <Button onClick={() => setShowForm((v) => !v)} variant={showForm ? "ghost" : "primary"} className="shrink-0">
            {showForm ? <X className="h-4 w-4" /> : <ImagePlus className="h-4 w-4" />}
            {showForm ? t("common_cancel") : t("module_post")}
          </Button>
        )}
      </div>

      {showForm && user && (
        <form onSubmit={submit} className={cn(cardCls, "anim-fade-up grid gap-3 p-5 sm:grid-cols-2")}>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted">{p("Place / title", "জায়গা / শিরোনাম", "जगह / शीर्षक")} *</label>
            <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={p("e.g. Sealdah station in the 1990s vs today", "যেমন: ১৯৯০-এর শিয়ালদহ স্টেশন বনাম আজ", "जैसे: 1990 के सीलदह स्टेशन बनाम आज")} required />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted">{t("common_location")}</label>
            <input className={inputCls} value={location} onChange={(e) => setLocation(e.target.value)} />
          </div>
          <div className="grid gap-3 sm:col-span-2 sm:grid-cols-2">
            {[
              { label: p("Old photo (then)", "পুরোনো ছবি (তখন)", "पुरानी फ़ोटो (तब)"), val: before, set: setBefore },
              { label: p("Current photo (now)", "বর্তমান ছবি (এখন)", "मौजूदा फ़ोटो (अब)"), val: after, set: setAfter },
            ].map((x) => (
              <div key={x.label}>
                <label className="mb-1.5 block text-xs font-medium text-muted">{x.label} *</label>
                <div className="grid min-h-[130px] place-items-center overflow-hidden rounded-xl border border-dashed border-white/15 bg-white/[0.02]">
                  {x.val ? (
                    <span className="relative w-full">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={x.val} alt="" className="max-h-[160px] w-full object-contain" />
                      <button type="button" onClick={() => x.set("")} className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-black/65 text-white"><X className="h-3.5 w-3.5" /></button>
                    </span>
                  ) : (
                    <label className="flex cursor-pointer flex-col items-center gap-1.5 p-4 text-xs text-muted">
                      <ImagePlus className="h-6 w-6 text-slate-500" />
                      {p("Choose image (≤520 KB)", "ছবি বাছুন (≤৫২০ KB)", "तस्वीर चुनें (≤520 KB)")}
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => pick(x.set, e.target.files?.[0] || null)} />
                    </label>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-medium text-muted">{p("History notes (optional)", "ইতিহাসের নোট (ঐচ্ছিক)", "इतिहास के नोट (वैकल्पिक)")}</label>
            <textarea className={cn(inputCls, "min-h-[64px]")} value={note} onChange={(e) => setNote(e.target.value)} placeholder={p("What changed and when? Mention your source if you know it.", "কী বদলাল আর কখন? জানলে সূত্র উল্লেখ করুন।", "क्या बदला और कब? जानें तो स्रोत लिखें।")} />
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" disabled={busy}>{busy ? <Spinner /> : <Send className="h-4 w-4" />} {t("common_post")}</Button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="flex items-center gap-2 py-6 text-sm text-muted"><Spinner /> {t("common_loading")}</div>
      ) : items.length === 0 ? (
        <EmptyState icon={Images} title={t("module_no_items")} />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {items.map((it) => {
            const mine = user && it.owner_id === user.id;
            return (
              <article key={it.id} className={cn(cardCls, "space-y-3 p-4")}>
                <CompareCard before={String(it.data?.before || "")} after={String(it.data?.after || "")} beforeLabel={p("Then", "তখন", "तब")} afterLabel={p("Now", "এখন", "अब")} />
                <div className="flex flex-wrap items-center gap-1.5">
                  <h3 className="text-base font-semibold">{it.title}</h3>
                  {mine && <Badge tone="cyan" className="ml-auto">{t("module_you")}</Badge>}
                </div>
                {it.description && <p className="whitespace-pre-line text-sm leading-relaxed text-muted">{it.description}</p>}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-400">
                  {it.location && <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" /> {it.location}</span>}
                  <span>{it.owner_name}</span>
                  <span>{fmtDate(it.created_at)}</span>
                  {mine && (
                    <button onClick={() => remove(it)} className="ml-auto inline-flex items-center gap-1 rounded-lg border border-rose-500/25 px-2.5 py-1 text-xs text-rose-200 hover:bg-rose-500/15">
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
      <Notice tone="info">
        {p(
          "Photos are community submissions. Historical notes are user-provided unless a source is cited.",
          "ছবিগুলো কমিউনিটির দেওয়া। সূত্র উল্লেখ না থাকলে ইতিহাসের নোট ব্যবহারকারীর দেওয়া তথ্য।",
          "तस्वीरें समुदाय द्वारा दी गई हैं। स्रोत के बिना ऐतिहासिक नोट उपयोगकर्ता की जानकारी हैं।"
        )}
      </Notice>
    </div>
  );
}
