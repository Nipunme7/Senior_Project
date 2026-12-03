import type { SupabaseClient } from "@supabase/supabase-js";

/** Minimum length for a *new* password (sign-up still accepts Supabase's floor of 6). */
export const MIN_NEW_PASSWORD_LENGTH = 8;

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

/**
 * Client-side checks only — Supabase Auth remains the source of truth.
 * Returns a user-facing message, or null when the input looks valid.
 */
export function validateNewPassword(
  input: ChangePasswordInput,
  options: { requireCurrent?: boolean } = {},
): string | null {
  const requireCurrent = options.requireCurrent ?? true;

  if (requireCurrent && !input.currentPassword) {
    return "Enter your current password.";
  }
  if (input.newPassword.length < MIN_NEW_PASSWORD_LENGTH) {
    return `New password must be at least ${MIN_NEW_PASSWORD_LENGTH} characters.`;
  }
  if (input.newPassword !== input.confirmPassword) {
    return "New password and confirmation do not match.";
  }
  if (requireCurrent && input.newPassword === input.currentPassword) {
    return "New password must be different from your current password.";
  }
  return null;
}

/**
 * Change the signed-in owner's password.
 * Re-verifies the current password first so a stolen/unlocked session alone
 * cannot silently take over the account.
 */
export async function changePassword(
  supabase: SupabaseClient,
  email: string,
  input: ChangePasswordInput,
): Promise<void> {
  const problem = validateNewPassword(input);
  if (problem) {
    throw new Error(problem);
  }

  const { error: verifyError } = await supabase.auth.signInWithPassword({
    email,
    password: input.currentPassword,
  });
  if (verifyError) {
    throw new Error("Current password is incorrect.");
  }

  const { error: updateError } = await supabase.auth.updateUser({
    password: input.newPassword,
  });
  if (updateError) {
    throw new Error(updateError.message);
  }
}

/** Where Supabase sends the user after they click the emailed reset link. */
export function passwordResetRedirectUrl(origin: string): string {
  return `${origin.replace(/\/$/, "")}/owner/reset-password`;
}

/** Send a password-reset email (the "forgot password" flow). */
export async function requestPasswordReset(
  supabase: SupabaseClient,
  email: string,
  origin: string,
): Promise<void> {
  const trimmed = email.trim();
  if (!trimmed) {
    throw new Error("Enter your email address first.");
  }
  const { error } = await supabase.auth.resetPasswordForEmail(trimmed, {
    redirectTo: passwordResetRedirectUrl(origin),
  });
  if (error) {
    throw new Error(error.message);
  }
}

/** Set a new password from a recovery session (no current password needed). */
export async function setPasswordFromRecovery(
  supabase: SupabaseClient,
  input: Pick<ChangePasswordInput, "newPassword" | "confirmPassword">,
): Promise<void> {
  const problem = validateNewPassword(
    { currentPassword: "", ...input },
    { requireCurrent: false },
  );
  if (problem) {
    throw new Error(problem);
  }
  const { error } = await supabase.auth.updateUser({
    password: input.newPassword,
  });
  if (error) {
    throw new Error(error.message);
  }
}
