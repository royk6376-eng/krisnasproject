import { supabase } from "./supabase";
import { addNotification, updateItem, updateProfileRow } from "./store";
import type { Item } from "./types";

/**
 * Approve or reject a Proofly verification request.
 * Supabase mode: flips `profiles.verified` for the owner (requires admin RLS policies).
 * Demo mode: flips `verified` on the local user record.
 * Never used for legal/government identity verification — platform badge only.
 */
export async function moderateVerification(item: Item, approve: boolean): Promise<void> {
  const now = new Date().toISOString();
  await updateItem(item.id, {
    status: approve ? "approved" : "rejected",
    data: { ...item.data, decided_at: now },
  });

  if (supabase) {
    await updateProfileRow(item.owner_id, { verified: approve });
  } else if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem("ba_users_v1");
      const users = raw ? (JSON.parse(raw) as Array<Record<string, any>>) : [];
      const next = users.map((u) => (u.id === item.owner_id ? { ...u, verified: approve } : u));
      window.localStorage.setItem("ba_users_v1", JSON.stringify(next));
    } catch {
      /* ignore */
    }
  }

  try {
    await addNotification(
      item.owner_id,
      approve ? "Proofly verification approved" : "Proofly verification not approved",
      approve
        ? "Your profile now shows a platform verification badge. This is a platform check, not a government certificate."
        : "Your verification request was reviewed and could not be approved. You can submit a new request with clearer details."
    );
  } catch {
    /* notifications are optional */
  }
}
