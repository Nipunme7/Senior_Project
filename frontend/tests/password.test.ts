import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  MIN_NEW_PASSWORD_LENGTH,
  changePassword,
  passwordResetRedirectUrl,
  requestPasswordReset,
  setPasswordFromRecovery,
  validateNewPassword,
} from "@/lib/auth/password";

function mockSupabase(overrides: {
  signIn?: { error: { message: string } | null };
  update?: { error: { message: string } | null };
  reset?: { error: { message: string } | null };
} = {}) {
  const signInWithPassword = vi
    .fn()
    .mockResolvedValue(overrides.signIn ?? { error: null });
  const updateUser = vi
    .fn()
    .mockResolvedValue(overrides.update ?? { error: null });
  const resetPasswordForEmail = vi
    .fn()
    .mockResolvedValue(overrides.reset ?? { error: null });
  const client = {
    auth: { signInWithPassword, updateUser, resetPasswordForEmail },
  } as unknown as SupabaseClient;
  return { client, signInWithPassword, updateUser, resetPasswordForEmail };
}

const valid = {
  currentPassword: "old-password-1",
  newPassword: "new-password-1",
  confirmPassword: "new-password-1",
};

describe("validateNewPassword", () => {
  it("accepts a valid change", () => {
    expect(validateNewPassword(valid)).toBeNull();
  });

  it("requires the current password", () => {
    expect(validateNewPassword({ ...valid, currentPassword: "" })).toMatch(
      /current password/i,
    );
  });

  it("enforces the minimum length", () => {
    const short = "a".repeat(MIN_NEW_PASSWORD_LENGTH - 1);
    expect(
      validateNewPassword({
        ...valid,
        newPassword: short,
        confirmPassword: short,
      }),
    ).toMatch(/at least/i);
  });

  it("rejects mismatched confirmation", () => {
    expect(
      validateNewPassword({ ...valid, confirmPassword: "different-1" }),
    ).toMatch(/do not match/i);
  });

  it("rejects reusing the current password", () => {
    expect(
      validateNewPassword({
        currentPassword: "same-password-1",
        newPassword: "same-password-1",
        confirmPassword: "same-password-1",
      }),
    ).toMatch(/different/i);
  });

  it("skips current-password checks for recovery", () => {
    expect(
      validateNewPassword(
        { currentPassword: "", newPassword: "recover-pass-1", confirmPassword: "recover-pass-1" },
        { requireCurrent: false },
      ),
    ).toBeNull();
  });
});

describe("changePassword", () => {
  it("verifies the current password, then updates", async () => {
    const { client, signInWithPassword, updateUser } = mockSupabase();
    await changePassword(client, "me@example.com", valid);
    expect(signInWithPassword).toHaveBeenCalledWith({
      email: "me@example.com",
      password: valid.currentPassword,
    });
    expect(updateUser).toHaveBeenCalledWith({ password: valid.newPassword });
  });

  it("does not update when the current password is wrong", async () => {
    const { client, updateUser } = mockSupabase({
      signIn: { error: { message: "Invalid login credentials" } },
    });
    await expect(
      changePassword(client, "me@example.com", valid),
    ).rejects.toThrow(/current password is incorrect/i);
    expect(updateUser).not.toHaveBeenCalled();
  });

  it("does not hit Supabase when input is invalid", async () => {
    const { client, signInWithPassword } = mockSupabase();
    await expect(
      changePassword(client, "me@example.com", {
        ...valid,
        confirmPassword: "nope",
      }),
    ).rejects.toThrow();
    expect(signInWithPassword).not.toHaveBeenCalled();
  });

  it("surfaces update failures", async () => {
    const { client } = mockSupabase({
      update: { error: { message: "Password is too weak" } },
    });
    await expect(
      changePassword(client, "me@example.com", valid),
    ).rejects.toThrow(/too weak/i);
  });
});

describe("password reset", () => {
  it("builds the redirect URL without a double slash", () => {
    expect(passwordResetRedirectUrl("https://app.example.com/")).toBe(
      "https://app.example.com/owner/reset-password",
    );
  });

  it("requests a reset email with the redirect", async () => {
    const { client, resetPasswordForEmail } = mockSupabase();
    await requestPasswordReset(client, " me@example.com ", "http://localhost:3000");
    expect(resetPasswordForEmail).toHaveBeenCalledWith("me@example.com", {
      redirectTo: "http://localhost:3000/owner/reset-password",
    });
  });

  it("requires an email", async () => {
    const { client, resetPasswordForEmail } = mockSupabase();
    await expect(
      requestPasswordReset(client, "  ", "http://localhost:3000"),
    ).rejects.toThrow(/email/i);
    expect(resetPasswordForEmail).not.toHaveBeenCalled();
  });

  it("sets a new password from a recovery session", async () => {
    const { client, updateUser, signInWithPassword } = mockSupabase();
    await setPasswordFromRecovery(client, {
      newPassword: "recover-pass-1",
      confirmPassword: "recover-pass-1",
    });
    expect(updateUser).toHaveBeenCalledWith({ password: "recover-pass-1" });
    expect(signInWithPassword).not.toHaveBeenCalled();
  });
});
