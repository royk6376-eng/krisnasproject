"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  ImagePlus,
  MapPin,
  Plus,
  RotateCcw,
  Search,
  Send,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import type { Item } from "@/lib/types";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import { addItem, deleteItem, listItems, logActivity, sendContactRequest, updateItem } from "@/lib/store";
import { Badge, Button, EmptyState, Notice, Spinner, btnGhost, btnPrimary, cardCls, inputCls } from "@/components/ui";
import { cn, fmtDate, readFileAsDataURL } from "@/lib/utils";

export type BoardField = {
  name: string;
  label: string;
  type: "text" | "textarea" | "select" | "number" | "image";
  options?: Array<{ value: string; label: string }>;
  placeholder?: string;
  required?: boolean;
  inCard?: boolean;
  default?: string;
};

export type StatusOption = { value: string; label: string };

type Props = {
  module: string;
  fields?: BoardField[];
  categories?: string[];
  categoryLabel?: string;
  statusOptions?: StatusOption[];
  defaultStatus?: string;
  /** hide the location input */
  hideLocation?: boolean;
  /** show the first image-type field as the card image */
  imagePreview?: boolean;
  showTitle?: (item: Item) => string;
};

export function ItemBoard({
  module,
  fields = [],
  categories,
  categoryLabel,
  statusOptions,
  defaultStatus = "open",
  hideLocation = false,
  imagePreview = true,
}: Props) {
  const { t, p } = useI18n();
  const { user } = useAuth();
  const { toast } = useToast();
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [query, setQuery] = useState("");
  const [catFilter, setCatFilter] = useState("all");
  const [form, setForm] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [contacted, setContacted] = useState<Record<string, boolean>>({});
  const [errorMsg, setErrorMsg] = useState("");

  const refresh = useCallback(async () => {
    const data = await listItems(module);
    setItems(data);
    setLoading(false);
  }, [module]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((it) => {
      if (catFilter !== "all" && it.category !== catFilter) return false;
      if (!q) return true;
      const hay = [it.title, it.description, it.category, it.location, it.owner_name, ...Object.values(it.data || {}).filter((v) => typeof v === "string")].join(" ").toLowerCase();
      return hay.includes(q);
    });
  }, [items, query, catFilter]);

  function statusLabel(v: string): string {
    return statusOptions?.find((s) => s.value === v)?.label || v;
  }

  function statusTone(v: string): "green" | "amber" | "rose" | "blue" | "slate" {
    if (["resolved", "completed", "approved", "served", "verified", "donated", "closed"].includes(v)) return "green";
    if (["pending", "reserved", "in_progress"].includes(v)) return "amber";
    if (["rejected", "cancelled"].includes(v)) return "rose";
    return "blue";
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    if (!user) {
      toast(t("common_login_required"), "err");
      return;
    }
    const title = (form.title || "").trim();
    if (!title) {
      setErrorMsg(p("Please add a title.", "একটি শিরোনাম দিন।", "कृपया शीर्षक जोड़ें।"));
      return;
    }
    for (const f of fields) {
      if (f.required && !(form[f.name] || "").trim()) {
        setErrorMsg(`${f.label} — ${p("required", "আবশ্যক", "ज़रूरी")}`);
        return;
      }
    }
    const data: Record<string, any> = {};
    for (const f of fields) {
      const v = (form[f.name] || "").trim();
      if (v) data[f.name] = f.type === "number" ? Number(v) : v;
    }
    if (module === "needradar") data.votes = 0;
    setBusy(true);
    try {
      await addItem(
        {
          module,
          title,
          description: (form.description || "").trim(),
          category: form.category || "",
          location: (form.location || "").trim(),
          status: defaultStatus,
          data,
        },
        { id: user.id, name: user.name }
      );
      logActivity(user.id, `Posted in ${module}: ${title}`);
      setForm({});
      setShowForm(false);
      toast(p("Posted!", "পোস্ট হয়েছে!", "पोस्ट हो गया!"));
      await refresh();
    } catch (err: any) {
      toast(err?.message || t("common_error"), "err");
    } finally {
      setBusy(false);
    }
  }

  async function onDelete(it: Item) {
    if (!window.confirm(t("common_confirm_delete"))) return;
    try {
      await deleteItem(it.id);
      logActivity(user?.id || "", `Deleted in ${module}: ${it.title}`);
      toast(p("Deleted.", "মুছে ফেলা হয়েছে।", "हटा दिया गया।"));
      await refresh();
    } catch (err: any) {
      toast(err?.message || t("common_error"), "err");
    }
  }

  // Statuses that mean "done" across the generic boards. Each board can name
  // its done state differently (resolved / closed / matched / returned ...),
  // so pick the first matching option from that board's own statusOptions.
  function isDoneStatus(v: string): boolean {
    return ["resolved", "closed", "completed", "served", "approved", "verified", "donated"].includes(v);
  }

  async function onToggleStatus(it: Item) {
    const closedOpt = statusOptions?.find((s) => isDoneStatus(s.value));
    const openOpt = statusOptions?.find((s) => s.value === "open" || s.value === "pending");
    const isDone = closedOpt ? it.status === closedOpt.value : isDoneStatus(it.status);
    const next = isDone ? openOpt?.value || "open" : closedOpt?.value || "resolved";
    try {
      await updateItem(it.id, { status: next });
      await refresh();
    } catch (err: any) {
      toast(err?.message || t("common_error"), "err");
    }
  }

  async function onContact(it: Item) {
    if (!user) {
      toast(t("common_login_required"), "err");
      return;
    }
    try {
      await sendContactRequest(it, { id: user.id, name: user.name });
      setContacted((c) => ({ ...c, [it.id]: true }));
      logActivity(user.id, `Contact request: ${it.title}`);
      toast(t("module_contacted"));
      await refresh();
    } catch (err: any) {
      toast(err?.message || t("common_error"), "err");
    }
  }

  function onImage(field: string, file: File | null) {
    if (!file) return;
    readFileAsDataURL(file, 600 * 1024)
      .then((url) => setForm((f) => ({ ...f, [field]: url })))
      .catch(() =>
        toast(
          p("Image is too large (max 600 KB) or unreadable.", "ছবি অনেক বড় (সর্বোচ্চ ৬০০ KB) বা পড়া যাচ্ছে না।", "तस्वीर बहुत बड़ी है (अधिकतम 600 KB) या पढ़ी नहीं गई।"),
          "err"
        )
      );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative min-w-[180px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={p("Search listings…", "তালিকায় খুঁজুন…", "लिस्टिंग खोजें…")}
              className={cn(inputCls, "pl-9")}
            />
          </div>
          {categories && categories.length > 0 && (
            <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className={cn(inputCls, "w-auto max-w-[180px]")} aria-label={categoryLabel || t("common_category")}>
              <option value="all">{t("common_all")}</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          )}
        </div>
        {user ? (
          <Button onClick={() => setShowForm((v) => !v)} variant={showForm ? "ghost" : "primary"}>
            {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {showForm ? t("common_cancel") : t("module_post")}
          </Button>
        ) : (
          <Link href="/login/" className={btnPrimary}>
            <UserRound className="h-4 w-4" /> {t("module_login_to_post")}
          </Link>
        )}
      </div>

      {showForm && user && (
        <form onSubmit={submit} className={cn(cardCls, "anim-fade-up space-y-4 p-5")}>
          <h3 className="text-sm font-semibold text-ink">{t("module_form_title")}</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className={categories ? "" : "sm:col-span-2"}>
              <label className="mb-1.5 block text-xs font-medium text-muted">{t("common_title")} *</label>
              <input className={inputCls} value={form.title || ""} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder={p("Short, clear title", "ছোট, স্পষ্ট শিরোনাম", "छोटा, साफ़ शीर्षक")} required />
            </div>
            {categories && categories.length > 0 && (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-muted">{categoryLabel || t("common_category")}</label>
                <select className={inputCls} value={form.category || ""} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}>
                  <option value="">{p("Select…", "বাছুন…", "चुनें…")}</option>
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-muted">{t("common_desc")}</label>
              <textarea className={cn(inputCls, "min-h-[84px]")} value={form.description || ""} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} placeholder={p("Add useful details…", "দরকারি বিবরণ লিখুন…", "काम की जानकारी जोड़ें…")} />
            </div>
            {!hideLocation && (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-muted">{t("common_location")}</label>
                <input className={inputCls} value={form.location || ""} onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))} placeholder={p("Area, city", "এলাকা, শহর", "इलाक़ा, शहर")} />
              </div>
            )}
            {fields.map((f) => (
              <div key={f.name} className={f.type === "textarea" || f.type === "image" ? "sm:col-span-2" : ""}>
                <label className="mb-1.5 block text-xs font-medium text-muted">
                  {f.label}
                  {f.required ? " *" : ""}
                </label>
                {f.type === "select" ? (
                  <select className={inputCls} value={form[f.name] || f.default || ""} onChange={(e) => setForm((s) => ({ ...s, [f.name]: e.target.value }))}>
                    <option value="">{p("Select…", "বাছুন…", "चुनें…")}</option>
                    {(f.options || []).map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                ) : f.type === "textarea" ? (
                  <textarea className={cn(inputCls, "min-h-[72px]")} value={form[f.name] || ""} onChange={(e) => setForm((s) => ({ ...s, [f.name]: e.target.value }))} placeholder={f.placeholder} />
                ) : f.type === "image" ? (
                  <div className="flex items-center gap-3">
                    <label className={cn(btnGhost, "cursor-pointer")}>
                      <ImagePlus className="h-4 w-4" />
                      {p("Choose image", "ছবি বাছুন", "तस्वीर चुनें")}
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => onImage(f.name, e.target.files?.[0] || null)} />
                    </label>
                    {form[f.name] && (
                      <span className="relative">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={form[f.name]} alt="" className="h-14 w-14 rounded-lg border border-white/10 object-cover" />
                        <button type="button" onClick={() => setForm((s) => ({ ...s, [f.name]: "" }))} className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-rose-500 text-white">
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    )}
                  </div>
                ) : (
                  <input
                    type={f.type === "number" ? "number" : "text"}
                    className={inputCls}
                    value={form[f.name] || ""}
                    onChange={(e) => setForm((s) => ({ ...s, [f.name]: e.target.value }))}
                    placeholder={f.placeholder}
                  />
                )}
              </div>
            ))}
          </div>
          {errorMsg && <Notice tone="err">{errorMsg}</Notice>}
          <div className="flex items-center gap-2">
            <Button type="submit" disabled={busy}>
              {busy ? <Spinner /> : <Send className="h-4 w-4" />}
              {t("common_post")}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setShowForm(false)}>
              {t("common_cancel")}
            </Button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-12 text-sm text-muted">
          <Spinner className="mr-2" /> {t("common_loading")}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={Search} title={t("module_no_items")} sub={query || catFilter !== "all" ? t("tools_empty") : undefined} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((it) => {
            const mine = Boolean(user && it.owner_id === user.id);
            const photoField = fields.find((f) => f.type === "image");
            const photo = photoField ? it.data?.[photoField.name] : "";
            const reqs: any[] = Array.isArray(it.data?.contact_requests) ? it.data.contact_requests : [];
            const alreadyContacted = contacted[it.id] || Boolean(user && reqs.some((r) => r.by === user.id));
            const openish = !["resolved", "closed", "completed", "cancelled"].includes(it.status);
            return (
              <article key={it.id} className={cn(cardCls, "anim-fade-up flex flex-col gap-3 p-5")}>
                {imagePreview && photo && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={photo} alt={it.title} className="h-44 w-full rounded-xl border border-white/10 object-cover" />
                )}
                <div className="flex flex-wrap items-center gap-1.5">
                  {it.category && <Badge tone="cyan">{it.category}</Badge>}
                  {fields
                    .filter((f) => f.type === "select" && f.inCard && it.data?.[f.name])
                    .map((f) => (
                      <Badge key={f.name} tone="violet">
                        {f.options?.find((o) => o.value === it.data[f.name])?.label || String(it.data[f.name])}
                      </Badge>
                    ))}
                  <Badge tone={statusTone(it.status)}>{statusLabel(it.status)}</Badge>
                  {mine && reqs.length > 0 && (
                    <Badge tone="amber">
                      {reqs.length} {p("contact requests", "যোগাযোগের অনুরোধ", "संपर्क अनुरोध")}
                    </Badge>
                  )}
                </div>
                <div>
                  <h3 className="text-base font-semibold leading-snug text-ink">{it.title}</h3>
                  {it.description && <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-muted">{it.description}</p>}
                </div>
                {fields.some((f) => f.inCard) && (
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-slate-300">
                    {fields
                      .filter((f) => f.inCard && f.type !== "image" && f.type !== "select" && it.data?.[f.name])
                      .map((f) => (
                        <div key={f.name} className="flex gap-1.5">
                          <dt className="text-slate-500">{f.label}:</dt>
                          <dd className="font-medium text-slate-200">{String(it.data[f.name])}</dd>
                        </div>
                      ))}
                  </dl>
                )}
                <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-[11px] text-slate-400">
                  {it.location && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3" /> {it.location}
                    </span>
                  )}
                  <span>
                    {t("module_owner")}: {mine ? t("module_you") : it.owner_name || "User"}
                  </span>
                  <span>{fmtDate(it.created_at)}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {!mine && openish && (
                    <button
                      onClick={() => onContact(it)}
                      disabled={alreadyContacted || !user}
                      className={cn(btnGhost, "px-3 py-1.5 text-xs")}
                      title={!user ? t("common_login_required") : t("module_contact_hint")}
                    >
                      <Send className="h-3.5 w-3.5" />
                      {alreadyContacted ? t("module_contacted") : t("module_contact")}
                    </button>
                  )}
                  {mine && statusOptions && (
                    <button onClick={() => onToggleStatus(it)} className={cn(btnGhost, "px-3 py-1.5 text-xs")}>
                      {isDoneStatus(it.status) ? (
                        <>
                          <RotateCcw className="h-3.5 w-3.5" /> {t("module_mark_open")}
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" /> {t("module_mark_resolved")}
                        </>
                      )}
                    </button>
                  )}
                  {mine && (
                    <button onClick={() => onDelete(it)} className="inline-flex items-center gap-1 rounded-lg border border-rose-500/25 bg-rose-500/10 px-3 py-1.5 text-xs text-rose-200 transition hover:bg-rose-500/20">
                      <Trash2 className="h-3.5 w-3.5" /> {t("common_delete")}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
