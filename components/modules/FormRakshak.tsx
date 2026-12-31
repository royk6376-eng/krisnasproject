"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  Clock3,
  Download,
  FileCheck,
  FilePlus2,
  ImagePlus,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import { addItem, deleteItem, listItems, logActivity, updateItem } from "@/lib/store";
import type { Item } from "@/lib/types";
import { Badge, Button, EmptyState, Notice, Spinner, cardCls, inputCls } from "@/components/ui";
import { cn, downloadText, fmtDate, readFileAsDataURL, uid } from "@/lib/utils";

type PresetId = "photo" | "signature" | "custom";
type Preset = { id: PresetId; w: number; h: number; minKB: number; maxKB: number };
const PRESETS: Preset[] = [
  { id: "photo", w: 200, h: 230, minKB: 20, maxKB: 50 },
  { id: "signature", w: 140, h: 60, minKB: 10, maxKB: 20 },
  { id: "custom", w: 300, h: 300, minKB: 20, maxKB: 100 },
];

type Check = { ok: boolean; text: string };

function dataUrlBytes(dataUrl: string): number {
  const i = dataUrl.indexOf(",");
  const b64 = i >= 0 ? dataUrl.slice(i + 1) : dataUrl;
  const pad = b64.endsWith("==") ? 2 : b64.endsWith("=") ? 1 : 0;
  return Math.max(0, Math.floor((b64.length * 3) / 4) - pad);
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("IMAGE_LOAD"));
    img.src = src;
  });
}

async function fitToPreset(img: HTMLImageElement, targetW: number, targetH: number, minKB: number, maxKB: number) {
  const canvas = document.createElement("canvas");
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("CANVAS");
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const scale = Math.max(targetW / iw, targetH / ih);
  const sw = targetW / scale;
  const sh = targetH / scale;
  const sx = (iw - sw) / 2;
  const sy = (ih - sh) / 2;

  function render(q: number): string {
    ctx!.fillStyle = "#ffffff";
    ctx!.fillRect(0, 0, targetW, targetH);
    ctx!.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);
    return canvas.toDataURL("image/jpeg", q);
  }

  // Highest quality whose size stays within maxKB; fall back to lowest if none fits.
  let best: { q: number; data: string; bytes: number } | null = null;
  let lowest: { q: number; data: string; bytes: number } | null = null;
  for (let q = 0.95; q >= 0.1; q -= 0.05) {
    const data = render(q);
    const bytes = dataUrlBytes(data);
    if (!lowest || bytes < lowest.bytes) lowest = { q, data, bytes };
    if (bytes <= maxKB * 1024) {
      best = { q, data, bytes };
      break;
    }
  }
  const chosen = best || lowest!;
  const fitsMin = chosen.bytes >= minKB * 1024;
  const fitsMax = chosen.bytes <= maxKB * 1024;
  return { data: chosen.data, bytes: chosen.bytes, quality: Math.round(chosen.q * 100), fitsMin, fitsMax };
}

function statusLabel(s: string, p: (a: string, b: string, c: string) => string) {
  switch (s) {
    case "submitted":
      return p("Submitted", "জমা দেওয়া", "जमा किया");
    case "under_review":
      return p("Under review", "পর্যালোচনায়", "समीक्षा में");
    case "accepted":
      return p("Accepted", "গৃহীত", "स्वीकृत");
    case "rejected":
      return p("Rejected", "প্রত্যাখ্যাত", "अस्वीकृत");
    case "closed":
      return p("Closed", "বন্ধ", "बंद");
    default:
      return p("Preparing", "প্রস্তুতি চলছে", "तैयारी चल रही है");
  }
}

const STATUSES = ["preparing", "submitted", "under_review", "accepted", "rejected", "closed"];

function defaultSteps(p: (a: string, b: string, c: string) => string) {
  return [
    p("Photo & signature checked", "ছবি ও সই যাচাই", "फ़ोटो और हस्ताक्षर जाँचे"),
    p("Aadhaar / ID scanned", "আধার / পরিচয়পত্র স্ক্যান", "आधार / पहचान पत्र स्कैन"),
    p("Marksheet / certificate ready", "মার্কশিট / শংসাপত্র তৈরি", "मार्कशीट / प्रमाणपत्र तैयार"),
    p("Bank passbook copy", "ব্যাংক পাসবইয়ের কপি", "बैंक पासबुक की कॉपी"),
    p("Income / caste certificate (if needed)", "আয় / জাতীয়তা শংসাপত্র (যদি দরকার)", "आय / जाति प्रमाणपत्र (अगर ज़रूरत हो)"),
    p("Form filled & preview checked", "ফর্ম পূরণ ও প্রিভিউ দেখা", "फ़ॉर्म भरा और प्रीव्यू देखा"),
    p("Fee paid (if any)", "ফি দেওয়া (যদি থাকে)", "फ़ीस जमा (अगर हो)"),
    p("Confirmation page saved", "কনফার্মেশন পেজ সেভ", "पुष्टि पेज सेव"),
  ].map((label) => ({ id: uid("st"), label, done: false }));
}

export function FormRakshakModule() {
  const { t, p, lang } = useI18n();
  const { user } = useAuth();
  const { toast } = useToast();

  /* ----------------------------- image checker ---------------------------- */
  const [presetId, setPresetId] = useState<PresetId>("photo");
  const [custom, setCustom] = useState({ w: "300", h: "300", min: "20", max: "100" });
  const [src, setSrc] = useState("");
  const [fileName, setFileName] = useState("");
  const [fileKB, setFileKB] = useState<number | null>(null);
  const [dims, setDims] = useState<{ w: number; h: number } | null>(null);
  const [fixed, setFixed] = useState<{ data: string; bytes: number; quality: number; fitsMin: boolean; fitsMax: boolean } | null>(null);
  const [fixing, setFixing] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const preset = useMemo<Preset>(() => {
    if (presetId !== "custom") return PRESETS.find((x) => x.id === presetId)!;
    const n = (v: string, d: number) => {
      const x = Number(v);
      return isFinite(x) && x > 0 ? Math.round(x) : d;
    };
    const min = n(custom.min, 20);
    const max = Math.max(min, n(custom.max, 100));
    return { id: "custom", w: Math.min(2000, n(custom.w, 300)), h: Math.min(2000, n(custom.h, 300)), minKB: min, maxKB: max };
  }, [presetId, custom]);

  function resetImage() {
    setSrc("");
    setFileName("");
    setFileKB(null);
    setDims(null);
    setFixed(null);
    imgRef.current = null;
  }

  async function pickImage(file: File | null) {
    if (!file) return;
    resetImage();
    if (!/^image\//.test(file.type)) {
      toast(p("Please choose an image file (JPG or PNG).", "ইমেজ ফাইল বাছুন (JPG বা PNG)।", "इमेज फ़ाइल चुनें (JPG या PNG)।"), "err");
      return;
    }
    try {
      const data = await readFileAsDataURL(file, 6 * 1024 * 1024);
      const img = await loadImage(data);
      imgRef.current = img;
      setSrc(data);
      setFileName(file.name || "image");
      setFileKB(Math.round((file.size / 1024) * 10) / 10);
      setDims({ w: img.naturalWidth, h: img.naturalHeight });
    } catch {
      toast(p("Image is too large (max 6 MB) or unreadable.", "ছবি অনেক বড় (সর্বোচ্চ ৬ MB) বা পড়া যাচ্ছে না।", "तस्वीर बहुत बड़ी है (अधिकतम 6 MB) या पढ़ी नहीं गई।"), "err");
    }
  }

  const checks: Check[] = useMemo(() => {
    if (!dims || fileKB === null) return [];
    return [
      {
        ok: dims.w === preset.w && dims.h === preset.h,
        text: p(
          `Exact dimensions: original is ${dims.w}×${dims.h}px, target is ${preset.w}×${preset.h}px`,
          `সঠিক মাপ: মূল ছবি ${dims.w}×${dims.h}px, দরকার ${preset.w}×${preset.h}px`,
          `सही आकार: मूल ${dims.w}×${dims.h}px, ज़रूरी ${preset.w}×${preset.h}px`
        ),
      },
      {
        ok: fileKB >= preset.minKB && fileKB <= preset.maxKB,
        text: p(
          `File size: original is ${fileKB} KB, allowed ${preset.minKB}–${preset.maxKB} KB`,
          `ফাইলের আকার: মূল ${fileKB} KB, অনুমোদিত ${preset.minKB}–${preset.maxKB} KB`,
          `फ़ाइल आकार: मूल ${fileKB} KB, अनुमत ${preset.minKB}–${preset.maxKB} KB`
        ),
      },
      {
        ok: true,
        text: p(
          "Aspect ratio is fixed automatically when you use Fix & download.",
          "Fix & download ব্যবহার করলে অনুপাত নিজে থেকেই ঠিক হয়ে যাবে।",
          "Fix & download से अनुपात अपने आप ठीक हो जाता है।"
        ),
      },
    ];
  }, [dims, fileKB, preset, p]);

  async function fixImage() {
    const img = imgRef.current;
    if (!img) return;
    setFixing(true);
    try {
      const res = await fitToPreset(img, preset.w, preset.h, preset.minKB, preset.maxKB);
      setFixed(res);
      if (res.fitsMax && res.fitsMin) {
        toast(p("Resized to the exact size and file limit.", "সঠিক মাপ ও ফাইল সীমায় রিসাইজ হয়েছে।", "सही आकार और फ़ाइल सीमा में रिसाइज़ हो गया।"));
      } else if (!res.fitsMax) {
        toast(p("Could not get under the max size — try a simpler photo.", "সর্বোচ্চ সীমার নিচে আনা যায়নি — আরও সরল ছবি চেষ্টা করুন।", "अधिकतम सीमा से नीचे नहीं लाया जा सका — आसान तस्वीर आज़माएँ।"), "err");
      } else {
        toast(p("Result is below the minimum size — the portal may reject it.", "ফল সর্বনিম্ন সীমার নিচে — পোর্টাল প্রত্যাখ্যান করতে পারে।", "नतीजा न्यूनतम सीमा से नीचे है — पोर्टल अस्वीकार कर सकता है।"), "err");
      }
    } catch {
      toast(t("common_error"), "err");
    } finally {
      setFixing(false);
    }
  }

  /* --------------------------- application tracker -------------------------- */
  const [apps, setApps] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [appTitle, setAppTitle] = useState("");
  const [deadline, setDeadline] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [stepInput, setStepInput] = useState<Record<string, string>>({});

  const refresh = useCallback(async () => {
    setApps(await listItems("formrakshak"));
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const mine = apps.filter((a) => user && a.owner_id === user.id);

  async function addApp(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      toast(t("common_login_required"), "err");
      return;
    }
    if (!appTitle.trim()) {
      toast(p("Add the application name.", "আবেদনের নাম লিখুন।", "आवेदन का नाम लिखें।"), "err");
      return;
    }
    setSaving(true);
    try {
      await addItem(
        {
          module: "formrakshak",
          title: appTitle.trim(),
          description: note.trim(),
          status: "preparing",
          data: { deadline, steps: defaultSteps(p), notes: note.trim() },
        },
        { id: user.id, name: user.name }
      );
      logActivity(user.id, `FormRakshak application added: ${appTitle.trim()}`);
      setAppTitle("");
      setDeadline("");
      setNote("");
      setShowForm(false);
      toast(p("Application added.", "আবেদন যোগ হয়েছে।", "आवेदन जुड़ गया।"));
      await refresh();
    } catch (e: any) {
      toast(e?.message || t("common_error"), "err");
    } finally {
      setSaving(false);
    }
  }

  async function patchApp(app: Item, data: Record<string, any>, status?: string) {
    try {
      await updateItem(app.id, { data: { ...app.data, ...data }, ...(status ? { status } : {}) });
      await refresh();
    } catch (e: any) {
      toast(e?.message || t("common_error"), "err");
    }
  }

  function toggleStep(app: Item, id: string) {
    const steps: Array<{ id: string; label: string; done: boolean }> = Array.isArray(app.data?.steps) ? app.data.steps : [];
    return patchApp(app, { steps: steps.map((s) => (s.id === id ? { ...s, done: !s.done } : s)) });
  }

  function addStep(app: Item) {
    const text = (stepInput[app.id] || "").trim();
    if (!text) return;
    const steps: Array<{ id: string; label: string; done: boolean }> = Array.isArray(app.data?.steps) ? app.data.steps : [];
    setStepInput((s) => ({ ...s, [app.id]: "" }));
    return patchApp(app, { steps: [...steps, { id: uid("st"), label: text, done: false }] });
  }

  function removeStep(app: Item, id: string) {
    const steps: Array<{ id: string; label: string; done: boolean }> = Array.isArray(app.data?.steps) ? app.data.steps : [];
    return patchApp(app, { steps: steps.filter((s) => s.id !== id) });
  }

  async function removeApp(app: Item) {
    if (!window.confirm(t("common_confirm_delete"))) return;
    await deleteItem(app.id);
    await refresh();
  }

  function deadlineInfo(iso: string): { label: string; tone: "rose" | "amber" | "slate" } | null {
    if (!iso) return null;
    const d = new Date(iso);
    if (isNaN(d.getTime())) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(d);
    target.setHours(0, 0, 0, 0);
    const days = Math.round((target.getTime() - today.getTime()) / 86400000);
    if (days < 0) return { label: `${p("Overdue by", "শেষ তারিখ পেরিয়ে গেছে", "समय-सीमा बीत गई")} ${Math.abs(days)} ${p("day(s)", "দিন", "दिन")}`, tone: "rose" };
    if (days === 0) return { label: p("Due today", "আজই শেষ দিন", "आज आख़िरी दिन"), tone: "amber" };
    if (days <= 3) return { label: `${p("Due in", "বাকি", "बचे")} ${days} ${p("day(s)", "দিন", "दिन")}`, tone: "amber" };
    return { label: `${p("Due", "শেষ তারিখ", "अंतिम तिथि")}: ${fmtDate(iso, lang)}`, tone: "slate" };
  }

  return (
    <div className="space-y-8">
      {/* ------------------------------ image check ----------------------------- */}
      <section className={cn(cardCls, "space-y-4 p-5")}>
        <div className="flex items-center gap-2 text-sm font-semibold">
          <ImagePlus className="h-4 w-4 text-cyan" />
          {p("Photo & signature checker", "ছবি ও সই যাচাই", "फ़ोटो और हस्ताक्षर जाँच")}
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted">{p("Requirement preset", "প্রয়োজনের প্রিসেট", "ज़रूरत का प्रीसेट")}</label>
            <select className={cn(inputCls, "w-auto")} value={presetId} onChange={(e) => setPresetId(e.target.value as PresetId)}>
              <option value="photo">{p("Photo — 200×230 px, 20–50 KB", "ছবি — ২০০×২৩০ px, ২০–৫০ KB", "फ़ोटो — 200×230 px, 20–50 KB")}</option>
              <option value="signature">{p("Signature — 140×60 px, 10–20 KB", "সই — ১৪০×৬০ px, ১০–২০ KB", "हस्ताक्षर — 140×60 px, 10–20 KB")}</option>
              <option value="custom">{p("Custom requirement", "নিজের প্রয়োজন", "अपनी ज़रूरत")}</option>
            </select>
          </div>
          {presetId === "custom" && (
            <>
              {([
                ["w", p("Width (px)", "প্রস্থ (px)", "चौड़ाई (px)")],
                ["h", p("Height (px)", "উচ্চতা (px)", "ऊँचाई (px)")],
                ["min", p("Min KB", "সর্বনিম্ন KB", "न्यूनतम KB")],
                ["max", p("Max KB", "সর্বোচ্চ KB", "अधिकतम KB")],
              ] as const).map(([k, label]) => (
                <div key={k}>
                  <label className="mb-1.5 block text-xs font-medium text-muted">{label}</label>
                  <input type="number" className={cn(inputCls, "w-24")} value={custom[k]} onChange={(e) => setCustom((c) => ({ ...c, [k]: e.target.value }))} />
                </div>
              ))}
            </>
          )}
        </div>

        <p className="text-[11px] text-slate-500">
          {p(
            "Presets come from common Indian application portals. Always re-check the exact numbers in the official instructions — different exams ask for different sizes.",
            "প্রিসেটগুলো ভারতের সাধারণ আবেদন পোর্টাল থেকে নেওয়া। অফিসিয়াল নির্দেশে সঠিক সংখ্যা আবার মিলিয়ে নিন — পরীক্ষা অনুযায়ী মাপ আলাদা হয়।",
            "प्रीसेट भारतीय आवेदन पोर्टलों के आम माप हैं। आधिकारिक निर्देशों में सही संख्या फिर मिलाएँ — परीक्षा के हिसाब से माप अलग होते हैं।"
          )}
        </p>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            {src ? (
              <div className="relative overflow-hidden rounded-xl border border-white/10 bg-black/30 p-3 text-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="uploaded" className="mx-auto max-h-[190px] object-contain" />
                <button onClick={resetImage} className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-black/70 text-white" aria-label="Remove image">
                  <X className="h-3.5 w-3.5" />
                </button>
                <p className="mt-2 truncate text-[11px] text-slate-400">{fileName} · {fileKB} KB · {dims?.w}×{dims?.h}px</p>
              </div>
            ) : (
              <label className="grid min-h-[180px] cursor-pointer place-items-center rounded-xl border border-dashed border-white/15 bg-white/[0.02] p-6 text-center text-xs text-muted transition hover:border-brand/40">
                <span className="flex flex-col items-center gap-2">
                  <ImagePlus className="h-7 w-7 text-slate-500" />
                  {p("Tap to choose a photo or signature image (JPG/PNG, max 6 MB)", "ছবি বা সইয়ের ইমেজ বাছতে চাপ দিন (JPG/PNG, সর্বোচ্চ ৬ MB)", "फ़ोटो या हस्ताक्षर की इमेज चुनने के लिए दबाएँ (JPG/PNG, 6 MB तक)")}
                </span>
                <input type="file" accept="image/*" className="hidden" onChange={(e) => pickImage(e.target.files?.[0] || null)} />
              </label>
            )}
          </div>

          <div className="space-y-3">
            {dims ? (
              <>
                <ul className="space-y-2">
                  {checks.map((c, i) => (
                    <li key={i} className={cn("flex gap-2 rounded-xl border px-3 py-2 text-xs leading-relaxed", c.ok ? "border-emerald-400/20 bg-emerald-400/[0.06] text-emerald-100" : "border-amber-400/25 bg-amber-500/[0.07] text-amber-100")}>
                      {c.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />}
                      <span>{c.text}</span>
                    </li>
                  ))}
                </ul>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" onClick={fixImage} disabled={fixing}>
                    {fixing ? <Spinner /> : <FileCheck className="h-3.5 w-3.5" />}
                    {p("Fix & download", "ঠিক করে ডাউনলোড", "ठीक कर डाउनलोड")}
                  </Button>
                  {fixed && (
                    <a
                      href={fixed.data}
                      download={`${preset.id}-${preset.w}x${preset.h}.jpg`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-ink hover:bg-white/[0.07]"
                    >
                      <Download className="h-3.5 w-3.5" /> {preset.id}-{preset.w}x{preset.h}.jpg
                    </a>
                  )}
                </div>
                {fixed && (
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs">
                    <p className="font-semibold text-slate-100">
                      {p("Fixed image", "ঠিক করা ছবি", "ठीक की गई तस्वीर")}: {preset.w}×{preset.h}px · {(fixed.bytes / 1024).toFixed(1)} KB · JPEG q{fixed.quality}%
                    </p>
                    <div className="mt-2 flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={fixed.data} alt="fixed preview" className="h-24 rounded-lg border border-white/10 bg-white object-contain" />
                      <div className="space-y-1">
                        <Badge tone={fixed.fitsMin && fixed.fitsMax ? "green" : "amber"}>
                          {fixed.bytes <= preset.maxKB * 1024 && fixed.bytes >= preset.minKB * 1024
                            ? p("Within limits", "সীমার মধ্যে", "सीमा के भीतर")
                            : p("Outside limits", "সীমার বাইরে", "सीमा से बाहर")}
                        </Badge>
                        <p className="text-[11px] leading-relaxed text-slate-400">
                          {p(
                            "The image is centre-cropped to the exact pixels. Check that the face/signature is not cut off before uploading.",
                            "ছবিটি মাঝ বরাবর কেটে ঠিক পিক্সেলে বানানো হয়েছে। আপলোডের আগে দেখুন মুখ/সই কাটেনি।",
                            "तस्वीर बीच से काटकर ठीक पिक्सेल में बनाई गई है। अपलोड से पहले देखें कि चेहरा/हस्ताक्षर कटा न हो।"
                          )}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <p className="text-xs leading-relaxed text-slate-500">
                {p(
                  "Choose an image to see its exact dimensions and file size compared with the requirement. The image stays in your browser — nothing is uploaded.",
                  "ইমেজ বাছলে দরকারের সঙ্গে তুলনা করে সঠিক মাপ ও ফাইল সাইজ দেখাবে। ছবি আপনার ব্রাউজারেই থাকে — কোথাও আপলোড হয় না।",
                  "इमेज चुनने पर ज़रूरत से तुलना कर सही आकार और फ़ाइल साइज़ दिखेगा। तस्वीर आपके ब्राउज़र में ही रहती है — कहीं अपलोड नहीं होती।"
                )}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* --------------------------- application tracker -------------------------- */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold">{p("Application tracker", "আবেদন ট্র্যাকার", "आवेदन ट्रैकर")}</h2>
            <p className="mt-0.5 text-xs text-muted">{p("Checklists, deadlines and status for each form — saved to your account.", "প্রতিটি ফর্মের চেকলিস্ট, শেষ তারিখ ও অবস্থা — আপনার অ্যাকাউন্টে সেভ থাকে।", "हर फ़ॉर्म की चेकलिस्ट, समय-सीमा और स्थिति — आपके खाते में सेव।")}</p>
          </div>
          {user ? (
            <Button onClick={() => setShowForm((v) => !v)} variant={showForm ? "ghost" : "primary"} size="sm">
              {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {showForm ? t("common_cancel") : p("Add application", "আবেদন যোগ করুন", "आवेदन जोड़ें")}
            </Button>
          ) : (
            <span className="text-xs text-muted">{t("module_login_to_post")}</span>
          )}
        </div>

        {showForm && user && (
          <form onSubmit={addApp} className={cn(cardCls, "anim-fade-up grid gap-3 p-5 sm:grid-cols-2")}>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted">{p("Application / exam name", "আবেদন / পরীক্ষার নাম", "आवेदन / परीक्षा का नाम")} *</label>
              <input className={inputCls} value={appTitle} onChange={(e) => setAppTitle(e.target.value)} placeholder={p("e.g. WB SSC Clerk recruitment 2026", "যেমন: WB SSC ক্লার্ক নিয়োগ ২০২৬", "जैसे: WB SSC क्लर्क भर्ती 2026")} required />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted">{p("Last date", "শেষ তারিখ", "आख़िरी तारीख़")}</label>
              <input type="date" className={inputCls} value={deadline} onChange={(e) => setDeadline(e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-muted">{p("Note (optional)", "নোট (ঐচ্ছিক)", "नोट (वैकल्पिक)")}</label>
              <input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} placeholder={p("e.g. Portal name, application ID once submitted", "যেমন: পোর্টালের নাম, জমা দেওয়ার পর আবেদন আইডি", "जैसे: पोर्टल का नाम, जमा करने पर आवेदन आईडी")} />
            </div>
            <div className="sm:col-span-2">
              <Button type="submit" disabled={saving}>{saving ? <Spinner /> : <FilePlus2 className="h-4 w-4" />} {p("Add with checklist", "চেকলিস্টসহ যোগ করুন", "चेकलिस्ट के साथ जोड़ें")}</Button>
            </div>
          </form>
        )}

        {loading ? (
          <div className="flex items-center gap-2 py-5 text-sm text-muted"><Spinner /> {t("common_loading")}</div>
        ) : !user || mine.length === 0 ? (
          <EmptyState icon={FileCheck} title={t("module_no_items")} sub={!user ? t("common_login_required") : p("Track each application with a ready-made document checklist and deadline reminder.", "প্রতিটি আবেদনের জন্য তৈরি নথির চেকলিস্ট ও শেষ তারিখের রিমাইন্ডার রাখুন।", "हर आवेदन के लिए तैयार दस्तावेज़ चेकलिस्ट और समय-सीमा रिमाइंडर रखें।")} />
        ) : (
          <div className="space-y-4">
            {mine.map((app) => {
              const steps: Array<{ id: string; label: string; done: boolean }> = Array.isArray(app.data?.steps) ? app.data.steps : [];
              const doneCount = steps.filter((s) => s.done).length;
              const pct = steps.length ? Math.round((doneCount / steps.length) * 100) : 0;
              const dl = deadlineInfo(String(app.data?.deadline || ""));
              const finished = ["submitted", "under_review", "accepted", "closed"].includes(app.status);
              const showDl = dl && !["accepted", "closed"].includes(app.status) && !(finished && app.status === "submitted" && false);
              return (
                <article key={app.id} className={cn(cardCls, "p-5")}>
                  <div className="flex flex-wrap items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone={app.status === "accepted" ? "green" : app.status === "rejected" ? "rose" : app.status === "submitted" || app.status === "under_review" ? "blue" : "slate"}>
                          {statusLabel(app.status, p)}
                        </Badge>
                        {showDl && dl && <Badge tone={dl.tone}><Clock3 className="h-3 w-3" /> {dl.label}</Badge>}
                        <Badge tone="slate">{doneCount}/{steps.length} {p("steps", "ধাপ", "कदम")}</Badge>
                      </div>
                      <h3 className="mt-2 text-base font-semibold">{app.title}</h3>
                      {app.description && <p className="mt-0.5 text-xs text-muted">{app.description}</p>}
                    </div>
                    <select
                      className={cn(inputCls, "w-auto py-1.5 text-xs")}
                      value={app.status}
                      onChange={(e) => patchApp(app, {}, e.target.value)}
                      aria-label={t("common_status")}
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>{statusLabel(s, p)}</option>
                      ))}
                    </select>
                  </div>

                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/8">
                    <div className="h-full rounded-full bg-gradient-to-r from-brand to-cyan transition-all" style={{ width: `${pct}%` }} />
                  </div>

                  <ul className="mt-4 grid gap-1.5 sm:grid-cols-2">
                    {steps.map((s) => (
                      <li key={s.id} className="flex items-center gap-2 rounded-lg border border-white/8 bg-white/[0.02] px-3 py-2">
                        <button onClick={() => toggleStep(app, s.id)} className="shrink-0" aria-label="Toggle step">
                          {s.done ? <CheckCircle2 className="h-4 w-4 text-emerald-400" /> : <Circle className="h-4 w-4 text-slate-500" />}
                        </button>
                        <span className={cn("flex-1 text-xs", s.done ? "text-slate-500 line-through" : "text-slate-200")}>{s.label}</span>
                        <button onClick={() => removeStep(app, s.id)} className="text-slate-500 hover:text-rose-300" aria-label="Remove step">
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <input
                      className={cn(inputCls, "max-w-xs flex-1 py-1.5 text-xs")}
                      value={stepInput[app.id] || ""}
                      onChange={(e) => setStepInput((s) => ({ ...s, [app.id]: e.target.value }))}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addStep(app);
                        }
                      }}
                      placeholder={p("Add a checklist step…", "চেকলিস্টের ধাপ যোগ করুন…", "चेकलिस्ट का कदम जोड़ें…")}
                    />
                    <button onClick={() => addStep(app)} className="inline-flex items-center gap-1 rounded-lg border border-white/12 bg-white/[0.03] px-2.5 py-1.5 text-xs text-slate-200 hover:bg-white/[0.07]">
                      <Plus className="h-3.5 w-3.5" /> {p("Add", "যোগ", "जोड़ें")}
                    </button>
                    <button onClick={() => removeApp(app)} className="ml-auto inline-flex items-center gap-1 rounded-lg border border-rose-500/25 px-2.5 py-1.5 text-xs text-rose-200 hover:bg-rose-500/15">
                      <Trash2 className="h-3.5 w-3.5" /> {t("common_delete")}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <Notice tone="info">
        {p(
          "FormRakshak reduces common mistakes but cannot guarantee that a form is accepted. Always follow the official notification and portal instructions.",
          "ফর্মরক্ষক সাধারণ ভুল কমায়, কিন্তু ফর্ম গৃহীত হওয়ার নিশ্চয়তা দেয় না। সর্বদা অফিসিয়াল নোটিফিকেশন ও পোর্টালের নির্দেশ মানুন।",
          "फ़ॉर्मरक्षक आम गलतियाँ घटाता है, पर फ़ॉर्म स्वीकार होने की गारंटी नहीं देता। हमेशा आधिकारिक नोटिफ़िकेशन और पोर्टल के निर्देश मानें।"
        )}
      </Notice>
    </div>
  );
}
