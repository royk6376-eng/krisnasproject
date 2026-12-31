"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { ADMIN_EMAILS, isSupabaseConfigured, supabase } from "./supabase";
import type { AppUser, ProfileRow } from "./types";
import { sha256Hex, uid } from "./utils";

type LocalUser = AppUser & { pass_hash: string };

type AuthResult = { error?: string; message?: string };

type AuthCtx = {
  ready: boolean;
  user: AppUser | null;
  isDemo: boolean;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signUp: (name: string, email: string, password: string) => Promise<AuthResult>;
  signInDemo: () => Promise<AuthResult>;
  signOut: () => Promise<void>;
  updateProfile: (patch: { name?: string; bio?: string }) => Promise<AuthResult>;
  refreshUser: () => Promise<void>;
};

const Ctx = createContext<AuthCtx | null>(null);

const LS_USERS = "ba_users_v1";
const LS_SESSION = "ba_session_v1";

function readLocalUsers(): LocalUser[] {
  try {
    const raw = window.localStorage.getItem(LS_USERS);
    return raw ? (JSON.parse(raw) as LocalUser[]) : [];
  } catch {
    return [];
  }
}

function writeLocalUsers(users: LocalUser[]): void {
  window.localStorage.setItem(LS_USERS, JSON.stringify(users));
}

function setLocalSession(userId: string | null): void {
  if (userId) window.localStorage.setItem(LS_SESSION, userId);
  else window.localStorage.removeItem(LS_SESSION);
}

function publicUser(u: LocalUser): AppUser {
  return { id: u.id, email: u.email, name: u.name, role: u.role, verified: u.verified, bio: u.bio, created_at: u.created_at };
}

async function profileToUser(id: string, email: string, fallbackName: string): Promise<AppUser> {
  let role: "user" | "admin" = ADMIN_EMAILS.includes(email.toLowerCase()) ? "admin" : "user";
  let name = fallbackName || email.split("@")[0];
  let verified = false;
  let bio = "";
  let created_at: string | undefined;
  if (supabase) {
    const { data } = await supabase.from("profiles").select("*").eq("id", id).maybeSingle();
    let row = data as ProfileRow | null;
    if (!row) {
      await supabase.from("profiles").upsert({ id, display_name: name, role });
      row = { id, display_name: name, role, verified: false, bio: "" };
    }
    if (row) {
      name = row.display_name || name;
      role = ADMIN_EMAILS.includes(email.toLowerCase()) || row.role === "admin" ? "admin" : "user";
      verified = Boolean(row.verified);
      bio = row.bio || "";
      created_at = row.created_at;
    }
  }
  return { id, email, name, role, verified, bio, created_at };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [ready, setReady] = useState(false);
  const isDemo = !isSupabaseConfigured;

  useEffect(() => {
    let active = true;
    async function boot() {
      if (supabase) {
        try {
          const { data } = await supabase.auth.getSession();
          const s = data.session;
          if (s?.user && active) {
            const u = await profileToUser(s.user.id, s.user.email || "", (s.user.user_metadata as any)?.display_name || "");
            if (active) setUser(u);
          }
        } catch (e) {
          console.error("auth boot", e);
        }
        if (active) setReady(true);
        const { data: sub } = supabase.auth.onAuthStateChange(async (_evt, session) => {
          if (session?.user) {
            const u = await profileToUser(session.user.id, session.user.email || "", (session.user.user_metadata as any)?.display_name || "");
            setUser(u);
          } else {
            setUser(null);
          }
        });
        return () => sub.subscription.unsubscribe();
      }
      // Local demo mode
      try {
        const sid = window.localStorage.getItem(LS_SESSION);
        if (sid) {
          const found = readLocalUsers().find((u) => u.id === sid);
          if (found && active) setUser(publicUser(found));
        }
      } catch {}
      if (active) setReady(true);
      return () => {
        active = false;
      };
    }
    let cleanup: undefined | (() => void);
    boot().then((fn) => {
      cleanup = fn;
    });
    return () => {
      active = false;
      cleanup?.();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string): Promise<AuthResult> => {
    const em = email.trim().toLowerCase();
    if (!em || !password) return { error: "FILL" };
    if (supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({ email: em, password });
      if (error) return { error: error.message };
      if (data.user) {
        const u = await profileToUser(data.user.id, data.user.email || em, (data.user.user_metadata as any)?.display_name || "");
        setUser(u);
      }
      return {};
    }
    const users = readLocalUsers();
    const found = users.find((u) => u.email.toLowerCase() === em);
    if (!found) return { error: "No account found with this email." };
    const hash = await sha256Hex(password);
    if (hash !== found.pass_hash) return { error: "Incorrect password." };
    setLocalSession(found.id);
    setUser(publicUser(found));
    return {};
  }, []);

  const signUp = useCallback(async (name: string, email: string, password: string): Promise<AuthResult> => {
    const em = email.trim().toLowerCase();
    const nm = name.trim() || em.split("@")[0];
    if (!em || !password) return { error: "FILL" };
    if (password.length < 6) return { error: "PW_SHORT" };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) return { error: "Please enter a valid email address." };
    if (supabase) {
      const { data, error } = await supabase.auth.signUp({
        email: em,
        password,
        options: { data: { display_name: nm }, emailRedirectTo: `${window.location.origin}/dashboard/` },
      });
      if (error) return { error: error.message };
      if (data.user && data.session) {
        const u = await profileToUser(data.user.id, em, nm);
        setUser(u);
        return {};
      }
      return { message: "CHECK_EMAIL" };
    }
    const users = readLocalUsers();
    if (users.some((u) => u.email.toLowerCase() === em)) return { error: "An account with this email already exists." };
    const pass_hash = await sha256Hex(password);
    const isFirst = users.length === 0;
    const u: LocalUser = {
      id: uid("us"),
      email: em,
      name: nm,
      role: isFirst ? "admin" : "user",
      verified: false,
      bio: "",
      pass_hash,
      created_at: new Date().toISOString(),
    };
    users.push(u);
    writeLocalUsers(users);
    setLocalSession(u.id);
    setUser(publicUser(u));
    return {};
  }, []);

  const signInDemo = useCallback(async (): Promise<AuthResult> => {
    if (supabase) return { error: "Demo account is available only in demo mode." };
    const em = "demo@bengalassist.local";
    const users = readLocalUsers();
    let found = users.find((u) => u.email === em);
    if (!found) {
      found = {
        id: "demo_user",
        email: em,
        name: "Demo Explorer",
        role: "admin",
        verified: true,
        bio: "Demo account to explore all 21 modules.",
        pass_hash: await sha256Hex("demo1234"),
        created_at: new Date().toISOString(),
      };
      users.push(found);
      writeLocalUsers(users);
    }
    setLocalSession(found.id);
    setUser(publicUser(found));
    return {};
  }, []);

  const signOut = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut();
    } else {
      setLocalSession(null);
    }
    setUser(null);
  }, []);

  const updateProfile = useCallback(
    async (patch: { name?: string; bio?: string }): Promise<AuthResult> => {
      if (!user) return { error: "Not signed in." };
      const nextName = patch.name?.trim() || user.name;
      const nextBio = patch.bio ?? user.bio ?? "";
      if (supabase) {
        const { error } = await supabase.from("profiles").update({ display_name: nextName, bio: nextBio }).eq("id", user.id);
        if (error) return { error: error.message };
      } else {
        const users = readLocalUsers().map((u) => (u.id === user.id ? { ...u, name: nextName, bio: nextBio } : u));
        writeLocalUsers(users);
      }
      setUser({ ...user, name: nextName, bio: nextBio });
      return {};
    },
    [user]
  );

  const refreshUser = useCallback(async () => {
    if (!user) return;
    if (supabase) {
      const u = await profileToUser(user.id, user.email, user.name);
      setUser(u);
    } else {
      const found = readLocalUsers().find((u) => u.id === user.id);
      if (found) setUser(publicUser(found));
    }
  }, [user]);

  const value = useMemo<AuthCtx>(
    () => ({ ready, user, isDemo, signIn, signUp, signInDemo, signOut, updateProfile, refreshUser }),
    [ready, user, isDemo, signIn, signUp, signInDemo, signOut, updateProfile, refreshUser]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

/** Demo-mode helper used when a verification request is approved or rejected. */
export function setLocalVerification(userId: string, verified: boolean): void {
  if (typeof window === "undefined") return;
  try {
    const users = readLocalUsers().map((u) => (u.id === userId ? { ...u, verified } : u));
    writeLocalUsers(users);
  } catch {
    /* ignore */
  }
}
