"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { OwnerTopBar } from "@/components/owner/OwnerTopBar";
import {
  MIN_NEW_PASSWORD_LENGTH,
  changePassword,
} from "@/lib/auth/password";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";

export default function OwnerAccountPage() {
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      const supabase = createBrowserSupabaseClient();
      if (!supabase) {
        if (!active) return;
        setError("Supabase env vars are missing. Add them to frontend/.env.");
        setLoading(false);
        return;
      }
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!active) return;
      if (!user?.email) {
        router.replace("/owner/login");
        return;
      }
      setEmail(user.email);
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [router]);

  async function onSignOut() {
    const supabase = createBrowserSupabaseClient();
    await supabase?.auth.signOut();
    router.push("/owner/login");
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setStatus(null);

    const supabase = createBrowserSupabaseClient();
    if (!supabase || !email) {
      setError("You need to be signed in to change your password.");
      return;
    }

    setPending(true);
    try {
      await changePassword(supabase, email, {
        currentPassword,
        newPassword,
        confirmPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setStatus("Password updated. Use the new password next time you sign in.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not change password.");
    } finally {
      setPending(false);
    }
  }

  if (loading) {
    return (
      <main className="owner-shell">
        <p className="text-sm owner-muted-text">Loading account…</p>
      </main>
    );
  }

  return (
    <main className="owner-shell">
      <div className="relative mx-auto max-w-5xl">
        <OwnerTopBar active="account" onSignOut={() => void onSignOut()} />

        <header className="mt-10 max-w-2xl">
          <h1 className="owner-heading text-4xl tracking-tight sm:text-5xl">
            Account
          </h1>
          <p className="mt-3 text-sm leading-relaxed owner-muted-text">
            Signed in as <span className="font-medium">{email}</span>.
          </p>
        </header>

        <section className="owner-panel mt-10 max-w-xl space-y-5">
          <h2 className="owner-heading text-2xl">Change password</h2>
          <form onSubmit={onSubmit} className="space-y-4">
            <label className="owner-label">
              Current password
              <input
                type="password"
                required
                autoComplete="current-password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                className="owner-input mt-2"
              />
            </label>
            <label className="owner-label">
              New password
              <input
                type="password"
                required
                minLength={MIN_NEW_PASSWORD_LENGTH}
                autoComplete="new-password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                className="owner-input mt-2"
              />
              <span className="mt-1 block text-xs owner-muted-text">
                At least {MIN_NEW_PASSWORD_LENGTH} characters.
              </span>
            </label>
            <label className="owner-label">
              Confirm new password
              <input
                type="password"
                required
                minLength={MIN_NEW_PASSWORD_LENGTH}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                className="owner-input mt-2"
              />
            </label>

            {error ? (
              <p className="border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </p>
            ) : null}
            {status ? (
              <p className="border border-teal-200 bg-teal-50 px-3 py-2 text-sm text-teal-800">
                {status}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={pending}
              className="owner-btn-primary disabled:opacity-50"
            >
              {pending ? "Updating…" : "Update password"}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
