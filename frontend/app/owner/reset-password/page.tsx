"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  MIN_NEW_PASSWORD_LENGTH,
  setPasswordFromRecovery,
} from "@/lib/auth/password";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";

/**
 * Landing page for the emailed "reset password" link.
 * Supabase (detectSessionInUrl) turns the link into a recovery session, then
 * the user picks a new password here.
 */
export default function OwnerResetPasswordPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [checked, setChecked] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState(false);

  const supabaseMissing = !createBrowserSupabaseClient();

  useEffect(() => {
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;

    const { data: subscription } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") {
        setReady(true);
        setChecked(true);
      }
    });

    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) setReady(true);
      setChecked(true);
    });

    return () => subscription.subscription.unsubscribe();
  }, []);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setError("Supabase env vars are missing. Add them to frontend/.env.");
      return;
    }

    setPending(true);
    try {
      await setPasswordFromRecovery(supabase, { newPassword, confirmPassword });
      setDone(true);
      window.setTimeout(() => router.push("/owner/create"), 1200);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reset password.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f4f6f8] text-slate-900">
      <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-12">
        <Link
          href="/"
          className="mb-10 inline-block font-[family-name:var(--font-display)] text-xl"
        >
          SiteCraft
        </Link>

        <h1 className="owner-heading text-3xl tracking-tight">
          Choose a new password
        </h1>

        {supabaseMissing ? (
          <p className="mt-6 border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            Supabase env vars are missing. Add them to frontend/.env.
          </p>
        ) : !checked ? (
          <p className="mt-4 text-sm owner-muted-text">Checking your link…</p>
        ) : done ? (
          <p className="mt-6 border border-teal-200 bg-teal-50 px-3 py-2 text-sm text-teal-800">
            Password updated. Taking you to the builder…
          </p>
        ) : !ready ? (
          <div className="mt-6 space-y-4">
            <p className="border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error ??
                "This reset link is invalid or has expired. Request a new one from the sign-in page."}
            </p>
            <Link
              href="/owner/login"
              className="font-medium text-[#0f766e] underline underline-offset-4 hover:text-[#0d9488]"
            >
              Back to sign in
            </Link>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="mt-8 space-y-5">
            <label className="block text-sm font-medium text-[#1e293b]">
              New password
              <input
                type="password"
                required
                minLength={MIN_NEW_PASSWORD_LENGTH}
                autoComplete="new-password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                className="mt-2 w-full border border-[#d7dde5] bg-white px-3 py-2.5 text-slate-900 outline-none transition focus:border-[#0f766e]"
              />
            </label>
            <label className="block text-sm font-medium text-[#1e293b]">
              Confirm new password
              <input
                type="password"
                required
                minLength={MIN_NEW_PASSWORD_LENGTH}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                className="mt-2 w-full border border-[#d7dde5] bg-white px-3 py-2.5 text-slate-900 outline-none transition focus:border-[#0f766e]"
              />
            </label>

            {error ? (
              <p className="border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={pending}
              className="w-full bg-[#0f172a] px-4 py-3.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-white transition hover:bg-[#0f766e] disabled:opacity-50"
            >
              {pending ? "Saving…" : "Save new password"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
