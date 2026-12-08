"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { Session } from "@supabase/supabase-js";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import type { Database, Json } from "../lib/supabase/database.types";

const STORE_KEY = "daylight-assistant-v1";
const table = "daylight_state" as const;
type DaylightState = Record<string, unknown>;
type SupabaseBrowserClient = ReturnType<typeof createBrowserClient<Database>>;

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function mergeState(remote: DaylightState, local: DaylightState | null): DaylightState {
  if (!local) return remote;
  const result: DaylightState = { ...remote, ...local };
  const arrayKeys = ["tasks", "priorities", "habits", "study", "career", "content", "reviews"];
  for (const key of arrayKeys) {
    const cloudItems = Array.isArray(remote[key]) ? remote[key] as unknown[] : [];
    const localItems = Array.isArray(local[key]) ? local[key] as unknown[] : [];
    const keyFor = (item: unknown) => {
      if (key === "habits" && isObject(item) && typeof item.name === "string") return item.name.trim().toLowerCase();
      if (isObject(item) && typeof item.id === "string") return item.id;
      return JSON.stringify(item);
    };
    const merged = new Map<string, unknown>();
    for (const item of cloudItems) merged.set(keyFor(item), item);
    for (const item of localItems) merged.set(keyFor(item), item);
    result[key] = [...merged.values()];
  }
  return result;
}

function parseState(value: string | null): DaylightState | null {
  if (!value) return null;
  try {
    const parsed: unknown = JSON.parse(value);
    return isObject(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export default function DashboardHost() {
  const dashboardRef = useRef<HTMLDivElement>(null);
  const dashboardLoadRef = useRef<Promise<void> | null>(null);
  const clientRef = useRef<SupabaseBrowserClient | null>(null);
  const sessionRef = useRef<Session | null>(null);
  const channelRef = useRef<{ unsubscribe: () => void } | null>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [syncStatus, setSyncStatus] = useState("On this device");
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"signin" | "reset">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [configError, setConfigError] = useState("");
  const [dashboardLoaded, setDashboardLoaded] = useState(false);

  const syncUser = useCallback(async (client: SupabaseBrowserClient, userId: string) => {
    setSyncStatus("Loading");
    const { data, error } = await client.from(table).select("state, updated_at").eq("user_id", userId).maybeSingle();
    if (error) {
      setSyncStatus("Saved here");
      return;
    }

    const local = typeof window === "undefined" ? null : parseState(window.localStorage.getItem(STORE_KEY));
    if (data?.state && isObject(data.state)) {
      const merged = mergeState(data.state, local);
      window.localStorage.setItem(STORE_KEY, JSON.stringify(merged));
      window.dispatchEvent(new CustomEvent("daylight:state-updated", { detail: merged }));
      if (JSON.stringify(merged) !== JSON.stringify(data.state)) {
        const { error: saveError } = await client.from(table).upsert({ user_id: userId, state: merged as Json });
        setSyncStatus(saveError ? "Saved here" : "Synced");
      } else {
        setSyncStatus("Synced");
      }
    } else if (local) {
      const { error: saveError } = await client.from(table).upsert({ user_id: userId, state: local as Json });
      setSyncStatus(saveError ? "Saved here" : "Synced");
    } else {
      setSyncStatus("Cloud ready");
    }

    channelRef.current?.unsubscribe();
    channelRef.current = client
      .channel(`daylight-state-${userId}`)
      .on("postgres_changes", { event: "*", schema: "public", table, filter: `user_id=eq.${userId}` }, (payload) => {
        const nextState = payload.new && "state" in payload.new ? payload.new.state : null;
        if (isObject(nextState)) {
          window.localStorage.setItem(STORE_KEY, JSON.stringify(nextState));
          window.dispatchEvent(new CustomEvent("daylight:state-updated", { detail: nextState }));
          setSyncStatus("Synced");
        }
      })
      .subscribe();
  }, []);

  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key) {
      setConfigError("Supabase connection settings are missing from this deployment.");
      setReady(true);
      return;
    }

    const client = createBrowserClient<Database>(url, key);
    clientRef.current = client;
    let active = true;

    void client.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      sessionRef.current = data.session;
      setSession(data.session);
      if (data.session?.user) await syncUser(client, data.session.user.id);
      if (active) setReady(true);
    });

    const { data: authListener } = client.auth.onAuthStateChange((event, nextSession) => {
      sessionRef.current = nextSession;
      setSession(nextSession);
      if (nextSession?.user && event !== "INITIAL_SESSION") {
        window.setTimeout(() => void syncUser(client, nextSession.user.id), 0);
      } else if (!nextSession) {
        setSyncStatus("On this device");
        channelRef.current?.unsubscribe();
        channelRef.current = null;
      }
    });

    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
    return () => {
      active = false;
      authListener.subscription.unsubscribe();
      channelRef.current?.unsubscribe();
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [syncUser]);

  useEffect(() => {
    const queueCloudSave = (value?: string | null) => {
      if (!sessionRef.current || !clientRef.current) return;
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      const state = parseState(value ?? window.localStorage.getItem(STORE_KEY));
      if (!state) return;
      setSyncStatus("Saving");
      const userId = sessionRef.current.user.id;
      const client = clientRef.current;
      saveTimerRef.current = setTimeout(async () => {
        try {
          const { error } = await client.from(table).upsert({ user_id: userId, state: state as Json });
          setSyncStatus(error ? "Saved here" : "Synced");
        } catch {
          setSyncStatus("Saved here");
        }
      }, 700);
    };
    const handleStorage = (event: StorageEvent) => {
      if (event.key === STORE_KEY && event.newValue) queueCloudSave(event.newValue);
    };
    const handleLocalChange = () => queueCloudSave();
    window.addEventListener("storage", handleStorage);
    window.addEventListener("daylight:local-state-changed", handleLocalChange);
    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("daylight:local-state-changed", handleLocalChange);
    };
  }, []);

  const updateDashboardAccountButton = useCallback(() => {
    const document = window.document;
    const topbar = document?.querySelector(".topbar");
    const settings = document?.querySelector<HTMLButtonElement>("#settingsBtn");
    if (!document || !topbar) return;
    const assistantSignIn = document.querySelector<HTMLButtonElement>("#assistantSignInBtn");
    const chatNoticeText = document.querySelector<HTMLElement>("#chatNoticeText");
    if (chatNoticeText) {
      chatNoticeText.textContent = session
        ? "Only chat messages you send are processed by Groq GPT-OSS 20B. Dashboard entries are not included."
        : "Sign in to Daylight to use AI chat. Only chat messages you send are processed by Groq GPT-OSS 20B.";
    }
    if (assistantSignIn) {
      assistantSignIn.hidden = Boolean(session);
      assistantSignIn.onclick = () => setAuthOpen(true);
    }
    let button = document.querySelector<HTMLButtonElement>("#daylightSyncBtn");
    if (!button) {
      button = document.createElement("button");
      button.id = "daylightSyncBtn";
      button.className = "account-sync-button";
      button.type = "button";
      button.setAttribute("aria-label", "Account and cloud sync");
      if (settings) topbar.insertBefore(button, settings);
      else topbar.append(button);
    }
    button.textContent = session ? (syncStatus === "Synced" ? "✓ Synced" : syncStatus) : "Sign in";
    button.onclick = () => setAuthOpen(true);
  }, [session, syncStatus]);

  useEffect(() => {
    const mount = dashboardRef.current;
    if (!ready || !mount) return;

    if (!dashboardLoadRef.current) {
      dashboardLoadRef.current = (async () => {
        const response = await fetch("/dashboard/index.html", { cache: "no-store" });
        if (!response.ok) throw new Error("Daylight dashboard could not be loaded.");
        const source = new DOMParser().parseFromString(await response.text(), "text/html");
        document.body.dataset.view = source.body.dataset.view || "today";
        source.body.querySelectorAll("script").forEach((script) => script.remove());
        mount.replaceChildren(...Array.from(source.body.childNodes, (node) => document.importNode(node, true)));

        for (const src of ["/dashboard/app.js", "/dashboard/assistant.js"]) {
          await new Promise<void>((resolve, reject) => {
            const script = document.createElement("script");
            script.src = src;
            script.onload = () => resolve();
            script.onerror = () => reject(new Error("Daylight dashboard scripts could not be loaded."));
            document.body.appendChild(script);
          });
        }
      })();
    }

    let active = true;
    void dashboardLoadRef.current.then(() => {
      if (active) setDashboardLoaded(true);
    }).catch((error: unknown) => {
      if (active) setConfigError(error instanceof Error ? error.message : "Daylight dashboard could not be loaded.");
    });
    return () => { active = false; };
  }, [ready]);

  useEffect(() => {
    if (dashboardLoaded) updateDashboardAccountButton();
  }, [dashboardLoaded, session, syncStatus, updateDashboardAccountButton]);

  const submitAuth = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const client = clientRef.current;
    if (!client) return;
    setBusy(true);
    setMessage("");
    try {
      if (authMode === "reset") {
        const redirectTo = new URL("/auth/callback?next=%2Freset-password", window.location.origin).toString();
        const { error } = await client.auth.resetPasswordForEmail(email.trim(), { redirectTo });
        if (error) throw error;
        setAuthMode("signin");
        setMessage("If an account uses that address, reset instructions are on their way. Check your inbox and spam folder.");
        return;
      }
      const { error } = await client.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
      setMessage("Signed in. Loading your Daylight data…");
      setAuthOpen(false);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not complete sign in. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const signOut = async () => {
    if (!clientRef.current) return;
    await clientRef.current.auth.signOut();
    setMessage("Signed out. Your copy on this device remains available.");
    setAuthOpen(false);
  };

  if (!ready) return <main className="loading-screen">Opening Daylight…</main>;

  return (
    <div className="daylight-host">
      {configError && <div className="config-notice" role="status">{configError} The dashboard is still available on this device.</div>}
      {!dashboardLoaded && <div className="dashboard-loading" role="status">Opening Daylight…</div>}
      <div ref={dashboardRef} className="dashboard-mount" />

      {authOpen && (
        <div className="auth-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setAuthOpen(false); }}>
          <section className="auth-card" role="dialog" aria-modal="true" aria-labelledby="auth-title">
            <div className="auth-heading"><div className="auth-brand">✳ Daylight sync</div><button className="auth-close" onClick={() => setAuthOpen(false)} aria-label="Close">×</button></div>
            {session ? <>
              <h1 id="auth-title">Your devices are connected.</h1>
              <p className="auth-copy">{session.user.email}<br />Dashboard changes sync to your private Supabase account. This device also keeps a local copy.</p>
              <p className="auth-message">Sync status: {syncStatus}</p>
              <div className="auth-actions"><button className="auth-signout" onClick={() => void signOut()}>Sign out</button><button className="auth-secondary" onClick={() => setAuthOpen(false)}>Back to Daylight</button></div>
            </> : <>
              <h1 id="auth-title">Sync your Daylight.</h1>
              <p className="auth-copy">{authMode === "reset" ? "We’ll send a secure, one-time link to reset your password." : "Sign in to sync your tasks, habits, study notes, and reviews across your devices. Signing in imports this device’s saved Daylight data. This Daylight account is reserved for its owner; account creation is disabled."}</p>
              <form onSubmit={submitAuth}>
                <label className="auth-field">Email<input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
                {authMode === "signin" && <label className="auth-field">Password<div className="auth-password-wrap"><input type={showPassword ? "text" : "password"} autoComplete="current-password" minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} /><button className="auth-password-toggle" type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(!showPassword)}>{showPassword ? "Hide" : "Show"}</button></div></label>}
                <div className="auth-actions"><button className="auth-primary" type="submit" disabled={busy}>{busy ? "Please wait…" : authMode === "reset" ? "Send reset link" : "Sign in and sync"}</button></div>
              </form>
              <button className="auth-switch" onClick={() => { setAuthMode(authMode === "signin" ? "reset" : "signin"); setMessage(""); }}>{authMode === "signin" ? "Forgot password?" : "Back to sign in"}</button>
              <p className="auth-message" role="status">{message}</p>
              <p className="auth-privacy">The app remains usable in local mode. Supabase stores one private JSON snapshot per signed-in account; Row Level Security prevents other users from reading it.</p>
            </>}
          </section>
        </div>
      )}
    </div>
  );
}
