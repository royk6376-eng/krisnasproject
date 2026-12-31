import { supabase } from "./supabase";
import { uid } from "./utils";
import type { ActivityEntry, Bookmark, Item, NewItem, Notification, ProfileRow } from "./types";

const K = {
  items: "ba_items_v1",
  seeded: "ba_seeded_v1",
  bookmarks: "ba_bookmarks_v1",
  notifications: "ba_notifications_v1",
  activity: "ba_activity_v1",
};

function hasWindow(): boolean {
  return typeof window !== "undefined";
}

function lsRead<T>(key: string, fallback: T): T {
  if (!hasWindow()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function lsWrite(key: string, value: unknown): void {
  if (!hasWindow()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or blocked */
  }
}

type StoredBookmark = Bookmark & { user_id: string };
type StoredNote = Notification & { user_id: string };
type StoredActivity = ActivityEntry & { user_id: string };

function seedItems(): Item[] {
  const now = Date.now();
  const mk = (i: number, x: Omit<Item, "id" | "created_at" | "updated_at" | "owner_id" | "owner_name">): Item => ({
    ...x,
    id: `seed_${i}`,
    owner_id: "seed",
    owner_name: "Demo community",
    created_at: new Date(now - i * 3600_000).toISOString(),
  });
  return [
    mk(1, { module: "skillswap", title: "Guitar lessons ↔ Spoken English practice", description: "I teach acoustic guitar basics (4 years) and want to practise spoken English in exchange. Weekends, Salt Lake area.", category: "Music", location: "Salt Lake, Kolkata", status: "open", data: { kind: "offer", want: "Spoken English" } }),
    mk(2, { module: "skillswap", title: "Need help with Class 10 maths (trigonometry)", description: "Looking for a patient tutor for 2 sessions a week. I can help with basic computer and MS Office in return.", category: "Education", location: "Barasat", status: "open", data: { kind: "request", want: "Maths tutoring" } }),
    mk(3, { module: "needradar", title: "Affordable cycle repair near Barasat", description: "Local cycle repair shops are charging too much for gear repairs. A fair-price repair service is needed in this area.", category: "Service", location: "Barasat", status: "open", data: { votes: 12, voters: [] } }),
    mk(4, { module: "needradar", title: "Home tiffin service for students", description: "Students near the college need healthy, cheap lunch tiffin with monthly plans.", category: "Food", location: "Madhyamgram", status: "open", data: { votes: 8, voters: [] } }),
    mk(5, { module: "lostlink", title: "Lost black wallet near Sealdah station", description: "Black leather wallet with a student ID card and a metro card. Lost on platform 3 around 6 pm. Please contact if found.", category: "Wallet", location: "Sealdah, Kolkata", status: "open", data: { kind: "lost", photo: "", contact_requests: [] } }),
    mk(6, { module: "kachracash", title: "Used study table — good condition", description: "Wooden study table, 3 drawers, minor scratches. Pickup from Birati. Selling at a low price.", category: "Furniture", location: "Birati, Kolkata", status: "open", data: { listing: "sell", price: "₹1,200", condition: "Good", photo: "" } }),
    mk(7, { module: "achenaki", title: "Sharma Hardware Store", description: "Daily-use hardware, paint, plumbing items. Home delivery available within 3 km.", category: "Hardware", location: "Dum Dum", status: "open", data: { business: "Sharma Hardware Store", contact: "Show contact", kind: "shop", availability: "unknown", verified: false } }),
    mk(8, { module: "reverseworld", title: "Why do street lights stay on during the day in our town?", description: "I have noticed several street lights on at noon for the last two weeks. Is it a timer fault or a wiring issue? Let's collect evidence.", category: "Local", location: "West Bengal", status: "open", data: { votes: 5, answers: [{ id: "a1", owner: "Demo community", text: "Usually an automatic timer or photo-sensor fault; the local municipality electrical section handles it.", at: new Date(now - 5400_000).toISOString(), sources: "Municipal electrical maintenance practice" }] } }),
  ];
}

function ensureSeed(): void {
  if (!hasWindow() || lsRead(K.seeded, false)) return;
  const existing = lsRead<Item[]>(K.items, []);
  if (existing.length === 0) lsWrite(K.items, seedItems());
  lsWrite(K.seeded, true);
}

/* ---------------------------------- items --------------------------------- */

export async function listItems(module?: string): Promise<Item[]> {
  if (supabase) {
    let q = supabase.from("items").select("*").order("created_at", { ascending: false }).limit(300);
    if (module) q = q.eq("module", module);
    const { data, error } = await q;
    if (error) {
      console.error("listItems:", error.message);
      return [];
    }
    return (data || []) as Item[];
  }
  ensureSeed();
  const all = lsRead<Item[]>(K.items, []);
  return module ? all.filter((i) => i.module === module) : all;
}

export async function addItem(input: NewItem, user: { id: string; name: string }): Promise<Item> {
  const now = new Date().toISOString();
  const item: Item = {
    id: uid("it"),
    module: input.module,
    owner_id: user.id,
    owner_name: user.name || "User",
    title: input.title,
    description: input.description || "",
    category: input.category || "",
    location: input.location || "",
    status: input.status || "open",
    data: input.data || {},
    created_at: now,
  };
  if (supabase) {
    const { data, error } = await supabase
      .from("items")
      .insert({
        module: item.module,
        owner_id: user.id,
        owner_name: item.owner_name,
        title: item.title,
        description: item.description,
        category: item.category,
        location: item.location,
        status: item.status,
        data: item.data,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as Item;
  }
  const all = lsRead<Item[]>(K.items, []);
  all.unshift(item);
  lsWrite(K.items, all);
  return item;
}

export async function updateItem(id: string, patch: Partial<Item>): Promise<void> {
  if (supabase) {
    const { error } = await supabase.from("items").update(patch).eq("id", id);
    if (error) throw new Error(error.message);
    return;
  }
  const all = lsRead<Item[]>(K.items, []);
  const idx = all.findIndex((i) => i.id === id);
  if (idx >= 0) {
    all[idx] = { ...all[idx], ...patch, updated_at: new Date().toISOString() };
    lsWrite(K.items, all);
  }
}

export async function deleteItem(id: string): Promise<void> {
  if (supabase) {
    const { error } = await supabase.from("items").delete().eq("id", id);
    if (error) throw new Error(error.message);
    return;
  }
  lsWrite(K.items, lsRead<Item[]>(K.items, []).filter((i) => i.id !== id));
}

/* -------------------------------- bookmarks ------------------------------- */

export async function listBookmarks(userId: string): Promise<Bookmark[]> {
  if (supabase) {
    const { data, error } = await supabase
      .from("bookmarks")
      .select("path,label,created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    if (error) return [];
    return (data || []) as Bookmark[];
  }
  return lsRead<StoredBookmark[]>(K.bookmarks, [])
    .filter((b) => b.user_id === userId)
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
}

export async function isBookmarked(userId: string, path: string): Promise<boolean> {
  const all = await listBookmarks(userId);
  return all.some((b) => b.path === path);
}

export async function toggleBookmark(userId: string, path: string, label: string): Promise<boolean> {
  const exists = await isBookmarked(userId, path);
  if (supabase) {
    if (exists) {
      await supabase.from("bookmarks").delete().eq("user_id", userId).eq("path", path);
      return false;
    }
    await supabase.from("bookmarks").insert({ user_id: userId, path, label });
    return true;
  }
  let all = lsRead<StoredBookmark[]>(K.bookmarks, []);
  if (exists) {
    all = all.filter((b) => !(b.user_id === userId && b.path === path));
  } else {
    all.push({ user_id: userId, path, label, created_at: new Date().toISOString() });
  }
  lsWrite(K.bookmarks, all);
  return !exists;
}

/* ------------------------------ notifications ----------------------------- */

export async function listNotifications(userId: string): Promise<Notification[]> {
  if (supabase) {
    const { data, error } = await supabase
      .from("notifications")
      .select("id,title,body,read,created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) return [];
    return (data || []) as Notification[];
  }
  return lsRead<StoredNote[]>(K.notifications, [])
    .filter((n) => n.user_id === userId)
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
}

export async function addNotification(userId: string, title: string, body: string): Promise<void> {
  if (supabase) {
    await supabase.from("notifications").insert({ user_id: userId, title, body });
    return;
  }
  const all = lsRead<StoredNote[]>(K.notifications, []);
  all.push({ id: uid("nt"), user_id: userId, title, body, read: false, created_at: new Date().toISOString() });
  lsWrite(K.notifications, all.slice(-100));
}

export async function markNotificationsRead(userId: string): Promise<void> {
  if (supabase) {
    await supabase.from("notifications").update({ read: true }).eq("user_id", userId).eq("read", false);
    return;
  }
  const all = lsRead<StoredNote[]>(K.notifications, []).map((n) => (n.user_id === userId ? { ...n, read: true } : n));
  lsWrite(K.notifications, all);
}

/* -------------------------------- activity -------------------------------- */

export function logActivity(userId: string, text: string): void {
  if (!hasWindow()) return;
  const all = lsRead<StoredActivity[]>(K.activity, []);
  all.unshift({ user_id: userId, text, created_at: new Date().toISOString() });
  lsWrite(K.activity, all.slice(0, 80));
}

export function listActivity(userId: string): ActivityEntry[] {
  return lsRead<StoredActivity[]>(K.activity, [])
    .filter((a) => a.user_id === userId)
    .map(({ text, created_at }) => ({ text, created_at }));
}

/* --------------------------------- profiles ------------------------------- */

export async function listProfiles(): Promise<ProfileRow[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from("profiles").select("*").order("created_at", { ascending: false }).limit(200);
  if (error) return [];
  return (data || []) as ProfileRow[];
}

export async function updateProfileRow(id: string, patch: Partial<ProfileRow>): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from("profiles").update(patch).eq("id", id);
  if (error) throw new Error(error.message);
}

/* ---------------------------- contact requests ---------------------------- */

export async function sendContactRequest(item: Item, user: { id: string; name: string }, message = ""): Promise<void> {
  if (supabase) {
    const { error } = await supabase.from("contact_requests").insert({
      item_id: item.id,
      module: item.module,
      requester_id: user.id,
      requester_name: user.name,
      message,
    });
    if (error) throw new Error(error.message);
    return;
  }
  const existing: Array<{ by: string }> = Array.isArray(item.data?.contact_requests) ? item.data.contact_requests : [];
  if (existing.some((r) => r.by === user.id)) return;
  await updateItem(item.id, {
    data: {
      ...item.data,
      contact_requests: [...existing, { by: user.id, name: user.name, at: new Date().toISOString(), message }],
    },
  });
}

/* ---------------------------------- votes --------------------------------- */

export type VoteInfo = { count: number; mine: boolean };

export async function fetchVoteMap(module: string, userId?: string): Promise<Record<string, VoteInfo>> {
  const map: Record<string, VoteInfo> = {};
  if (supabase) {
    const { data, error } = await supabase.from("votes").select("item_id,user_id").eq("module", module);
    if (error) return map;
    for (const row of (data || []) as Array<{ item_id: string; user_id: string }>) {
      const cur = map[row.item_id] || { count: 0, mine: false };
      cur.count += 1;
      if (userId && row.user_id === userId) cur.mine = true;
      map[row.item_id] = cur;
    }
    return map;
  }
  const items = await listItems(module);
  for (const it of items) {
    const voters: string[] = Array.isArray(it.data?.voters) ? it.data.voters : [];
    map[it.id] = { count: Number(it.data?.votes || 0) + voters.length, mine: Boolean(userId && voters.includes(userId)) };
  }
  return map;
}

export async function toggleVote(item: Item, userId: string): Promise<void> {
  if (supabase) {
    const { data } = await supabase.from("votes").select("item_id").eq("item_id", item.id).eq("user_id", userId).maybeSingle();
    if (data) {
      await supabase.from("votes").delete().eq("item_id", item.id).eq("user_id", userId);
    } else {
      await supabase.from("votes").insert({ item_id: item.id, user_id: userId, module: item.module });
    }
    return;
  }
  const voters: string[] = Array.isArray(item.data?.voters) ? item.data.voters : [];
  const next = voters.includes(userId) ? voters.filter((v) => v !== userId) : [...voters, userId];
  await updateItem(item.id, { data: { ...item.data, voters: next } });
}
