"use client";

import { createBrowserClient } from "@supabase/ssr";
import { useEffect, useState, type FormEvent } from "react";
import type { Database } from "../../lib/supabase/database.types";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [message, setMessage] = useState("");
  const [errorCode, setErrorCode] = useState("");
  useEffect(() => {
    const url = new URL(window.location.href);
    const hash = new URLSearchParams(url.hash.replace(/^#/, ""));
    setErrorCode(url.searchParams.get("error_code") || hash.get("error_code") || "");
  }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");
    if (password.length < 8) return setMessage("Use at least 8 characters for your password.");
    if (password !== confirm) return setMessage("Those passwords do not match.");
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key) return setMessage("Password reset is not configured on this deployment.");
    setBusy(true);
    try {
      const supabase = createBrowserClient<Database>(url, key);
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setDone(true);
      setMessage("Your password has been changed. You can now sign in to Daylight.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "This reset link is invalid or has expired. Request a new one from Daylight.");
    } finally {
      setBusy(false);
    }
  };

  return <main className="reset-page"><section className="auth-card reset-card" aria-labelledby="reset-title">
    <div className="auth-brand">✳ Daylight</div>
    <h1 id="reset-title">Choose a new password.</h1>
    {errorCode ? <p className="reset-alert" role="alert">This password reset link has expired or was already used. Return to Daylight and request a fresh link.</p> : <p className="auth-copy">Use a password with at least 8 characters. Your new password takes effect immediately.</p>}
    {!errorCode && !done && <form onSubmit={submit}>
      <label className="auth-field">New password<input type={showPassword ? "text" : "password"} autoComplete="new-password" minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} /></label>
      <label className="auth-field">Confirm new password<input type={showPassword ? "text" : "password"} autoComplete="new-password" minLength={8} required value={confirm} onChange={(event) => setConfirm(event.target.value)} /></label>
      <label className="reset-show"><input type="checkbox" checked={showPassword} onChange={(event) => setShowPassword(event.target.checked)} /> Show passwords</label>
      <button className="auth-primary reset-submit" type="submit" disabled={busy}>{busy ? "Updating…" : "Update password"}</button>
    </form>}
    {message && <p className="auth-message" role={done ? "status" : "alert"}>{message}</p>}
    <a className="reset-back" href="/">{done ? "Return to Daylight sign in" : errorCode ? "Return to Daylight" : "Cancel and return to Daylight"}</a>
  </section></main>;
}
