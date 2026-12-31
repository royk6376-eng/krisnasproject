"use client";

import { useCallback, useEffect, useState } from "react";
import { ImagePlus, ScanSearch, Trash2, X } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import { addItem, deleteItem, listItems, logActivity } from "@/lib/store";
import type { Item } from "@/lib/types";
import { Badge, Button, EmptyState, Notice, Spinner, cardCls, inputCls } from "@/components/ui";
import { cn, fmtDate, readFileAsDataURL } from "@/lib/utils";

declare global {
  interface Window {
    tf?: any;
    mobilenet?: any;
  }
}

const TFJS_URL = "https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js";
const MOBILE_URL = "https://cdn.jsdelivr.net/npm/@tensorflow-models/mobilenet@2.1.1/dist/mobilenet.min.js";

let modelPromise: Promise<any> | null = null;

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = src;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("script failed"));
    document.head.appendChild(s);
  });
}

async function getModel(): Promise<any> {
  if (!modelPromise) {
    modelPromise = (async () => {
      if (!window.tf) await loadScript(TFJS_URL);
      if (!window.mobilenet) await loadScript(MOBILE_URL);
      if (!window.mobilenet) throw new Error("model library unavailable");
      return window.mobilenet.load({ version: 2, alpha: 1.0 });
    })().catch((e) => {
      modelPromise = null;
      throw e;
    });
  }
  return modelPromise;
}

type Prediction = { label: string; pct: number };

export function ObjectIQModule() {
  const { t, p } = useI18n();
  const { user } = useAuth();
  const { toast } = useToast();
  const [photo, setPhoto] = useState("");
  const [fileName, setFileName] = useState("");
  const [preds, setPreds] = useState<Prediction[]>([]);
  const [status, setStatus] = useState<"idle" | "model" | "run" | "done" | "error">("idle");
  const [error, setError] = useState("");
  const [history, setHistory] = useState<Item[]>([]);
  const [loadingHist, setLoadingHist] = useState(true);
  const [saved, setSaved] = useState(false);

  const refresh = useCallback(async () => {
    const all = await listItems("objectiq");
    setHistory(all);
    setLoadingHist(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  function pick(file: File | null) {
    if (!file) return;
    readFileAsDataURL(file, 700 * 1024)
      .then((url) => {
        setPhoto(url);
        setFileName(file.name || "photo");
        setPreds([]);
        setStatus("idle");
        setError("");
        setSaved(false);
      })
      .catch(() =>
        toast(p("Image too large (max 700 KB).", "ছবি অনেক বড় (সর্বোচ্চ ৭০০ KB)।", "तस्वीर बहुत बड़ी है (अधिकतम 700 KB)।"), "err")
      );
  }

  async function analyze() {
    if (!photo || status === "model" || status === "run") return;
    setError("");
    setStatus("model");
    try {
      const model = await getModel();
      setStatus("run");
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("image load failed"));
        img.src = photo;
      });
      const results: Array<{ className: string; probability: number }> = await model.classify(img, 5);
      const mapped = results.map((r) => ({ label: r.className, pct: Math.round(r.probability * 1000) / 10 }));
      setPreds(mapped);
      setStatus("done");
    } catch (e) {
      console.error(e);
      setStatus("error");
      setError(
        p(
          "The on-device vision model could not load (check your internet connection). Try again in a moment.",
          "অন-ডিভাইস ভিশন মডেল লোড হয়নি (ইন্টারনেট সংযোগ দেখুন)। কিছুক্ষণ পরে আবার চেষ্টা করুন।",
          "ऑन-डिवाइस विज़न मॉडल लोड नहीं हो सका (इंटरनेट कनेक्शन देखें)। थोड़ी देर बाद फिर कोशिश करें।"
        )
      );
    }
  }

  async function saveHistory() {
    if (!user) {
      toast(t("common_login_required"), "err");
      return;
    }
    if (!preds.length || saved) return;
    const top = preds[0];
    try {
      await addItem(
        {
          module: "objectiq",
          title: top.label.split(",")[0].trim(),
          description: preds.map((x) => `${x.label} — ${x.pct}%`).join("\n"),
          data: { predictions: preds, fileName },
        },
        { id: user.id, name: user.name }
      );
      logActivity(user.id, `ObjectIQ identified: ${top.label.split(",")[0]}`);
      setSaved(true);
      toast(p("Saved to your history.", "আপনার হিস্ট্রিতে সেভ হয়েছে।", "आपके इतिहास में सेव हुआ।"));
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

  const myHistory = history.filter((i) => user && i.owner_id === user.id);
  const busy = status === "model" || status === "run";

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2">
        <div className={cn(cardCls, "flex flex-col gap-3 p-5")}>
          <div className="flex items-center gap-2 text-sm font-semibold">
            <ScanSearch className="h-4 w-4 text-cyan" /> {p("Upload a photo of the object", "জিনিসের ছবি আপলোড করুন", "वस्तु की तस्वीर अपलोड करें")}
          </div>
          <div className="relative grid min-h-[220px] place-items-center overflow-hidden rounded-xl border border-dashed border-white/15 bg-white/[0.02]">
            {photo ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo} alt="upload preview" className="max-h-[300px] w-full object-contain" />
                <button
                  onClick={() => {
                    setPhoto("");
                    setPreds([]);
                    setStatus("idle");
                  }}
                  className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-black/60 text-white"
                  aria-label="Remove image"
                >
                  <X className="h-4 w-4" />
                </button>
                <span className="pointer-events-none absolute inset-x-6 top-6 h-1/2 rounded-2xl border-2 border-cyan-400/50 shadow-[0_0_30px_rgba(34,211,238,0.25)]" />
              </>
            ) : (
              <label className="flex cursor-pointer flex-col items-center gap-2 p-8 text-center text-xs text-muted">
                <ImagePlus className="h-8 w-8 text-slate-500" />
                {p("Tap to choose a photo (JPG/PNG, up to 700 KB)", "ছবি বাছতে চাপ দিন (JPG/PNG, সর্বোচ্চ ৭০০ KB)", "फ़ोटो चुनने के लिए दबाएँ (JPG/PNG, 700 KB तक)")}
                <input type="file" accept="image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0] || null)} />
              </label>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={analyze} disabled={!photo || busy}>
              {busy ? <Spinner /> : <ScanSearch className="h-4 w-4" />}
              {status === "model" ? p("Loading vision model (~16 MB)…", "ভিশন মডেল লোড হচ্ছে (~১৬ MB)…", "विज़न मॉडल लोड हो रहा है (~16 MB)…") : status === "run" ? p("Identifying…", "শনাক্ত হচ্ছে…", "पहचान हो रही है…") : p("Identify object", "জিনিস শনাক্ত করুন", "वस्तु पहचानें")}
            </Button>
            {photo && status === "done" && (
              <Button variant="ghost" size="sm" onClick={saveHistory} disabled={!user || saved}>
                {saved ? p("Saved", "সেভ হয়েছে", "सेव हुआ") : p("Save to history", "হিস্ট্রিতে সেভ করুন", "इतिहास में सेव करें")}
              </Button>
            )}
          </div>
          {error && <Notice tone="err">{error}</Notice>}
          <p className="text-[11px] leading-relaxed text-slate-500">
            {p(
              "Recognition runs in your browser with a small on-device model (TensorFlow.js MobileNet, first load downloads ~16 MB). It knows common object categories only and can be wrong — do not use it for medicines, safety or legal decisions.",
              "শনাক্তকরণ আপনার ব্রাউজারেই ছোট অন-ডিভাইস মডেলে চলে (TensorFlow.js MobileNet, প্রথমবার প্রায় ১৬ MB ডাউনলোড হয়)। এটি সাধারণ বস্তুর শ্রেণি জানে, ভুল হতে পারে — ওষুধ, নিরাপত্তা বা আইনি সিদ্ধান্তে ব্যবহার করবেন না।",
              "पहचान आपके ब्राउज़र में छोटे ऑन-डिवाइस मॉडल से चलती है (TensorFlow.js MobileNet, पहली बार ~16 MB डाउनलोड)। यह आम वस्तुओं की श्रेणियाँ ही जानता है और ग़लत हो सकता है — दवा, सुरक्षा या कानूनी फ़ैसलों में उपयोग न करें।"
            )}
          </p>
        </div>

        <div className={cn(cardCls, "flex flex-col gap-3 p-5")}>
          <h3 className="text-sm font-semibold">{p("Possible matches", "সম্ভাব্য মিল", "संभावित मिलान")}</h3>
          {preds.length === 0 ? (
            <div className="grid flex-1 place-items-center py-8 text-center text-xs text-slate-500">
              {p("Upload a photo and press Identify to see results with confidence.", "ছবি আপলোড করে শনাক্ত করুন চাপলে আস্থার মাত্রাসহ ফল দেখাবে।", "फ़ोटो अपलोड कर पहचानें दबाएँ, भरोसे के स्तर सहित नतीजे दिखेंगे।")}
            </div>
          ) : (
            <div className="space-y-3">
              {preds.map((pr, idx) => (
                <div key={idx}>
                  <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium capitalize text-slate-100">{pr.label.split(",").slice(0, 2).join(",")}</span>
                    <span className="text-muted">{pr.pct}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-white/8">
                    <div className={cn("h-full rounded-full", idx === 0 ? "bg-gradient-to-r from-cyan to-brand" : "bg-slate-500/70")} style={{ width: `${Math.max(2, Math.min(100, pr.pct))}%` }} />
                  </div>
                </div>
              ))}
              <Notice tone="warn">
                {p(
                  "Confidence can be low. Treat the top match as a suggestion and verify with a knowledgeable person for important items.",
                  "আস্থার মাত্রা কম হতে পারে। গুরুত্বপূর্ণ জিনিসে শীর্ষ মিলটিকে পরামর্শ ভাবুন ও অভিজ্ঞ কারও সঙ্গে যাচাই করুন।",
                  "भरोसा कम हो सकता है। अहम चीज़ों में शीर्ष मिलान को सुझाव मानें और अनुभवी व्यक्ति से पुष्टि करें।"
                )}
              </Notice>
            </div>
          )}
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-bold">{p("Your search history", "আপনার খোঁজার ইতিহাস", "आपका खोज इतिहास")}</h2>
        {loadingHist ? (
          <div className="flex items-center gap-2 text-sm text-muted"><Spinner /> {t("common_loading")}</div>
        ) : !user || myHistory.length === 0 ? (
          <EmptyState icon={ScanSearch} title={t("module_no_items")} sub={!user ? t("common_login_required") : undefined} />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
            {myHistory.map((it) => (
              <article key={it.id} className={cn(cardCls, "p-4")}>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold capitalize">{it.title}</h3>
                  <button onClick={() => remove(it)} className="text-slate-500 hover:text-rose-300"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
                <ul className="mt-2 space-y-1 text-[11px] text-muted">
                  {(Array.isArray(it.data?.predictions) ? it.data.predictions : []).slice(0, 3).map((x: any, i: number) => (
                    <li key={i} className="flex justify-between gap-2"><span className="truncate capitalize">{String(x.label).split(",")[0]}</span><span>{x.pct}%</span></li>
                  ))}
                </ul>
                <p className="mt-2 text-[10px] text-slate-500">{fmtDate(it.created_at)}</p>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
