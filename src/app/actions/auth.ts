"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import {
  clearSession,
  createSession,
  getCurrentUser,
} from "@/lib/auth/session";
import { nextTeacherCode } from "@/lib/auth/seed-account";
import { deletePhotoFile, savePhotoFile } from "@/lib/photos/storage";
import { getDb, newId, nowIso } from "@/lib/database/client";
import {
  DATABASE_UNAVAILABLE_MESSAGE,
  isDatabaseUnavailableError,
} from "@/lib/database/errors";

const emailSchema = z
  .string()
  .trim()
  .min(3, "Enter your email.")
  .refine((value) => value.includes("@"), "Enter a valid email.");

const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name."),
  email: emailSchema,
  password: z.string().min(8, "Use at least 8 characters."),
});

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password."),
});

export type ActionState = {
  error?: string;
  success?: string;
  verifyUrl?: string;
  resetUrl?: string;
};

export async function registerAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = registerSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form." };
  }

  let db;
  try {
    db = await getDb();
  } catch (error) {
    if (isDatabaseUnavailableError(error)) {
      return { error: DATABASE_UNAVAILABLE_MESSAGE };
    }
    throw error;
  }
  const email = parsed.data.email.toLowerCase();
  const existing = await db.get<{ id: string }>(
    "SELECT id FROM users WHERE email = ?",
    [email],
  );

  if (existing) {
    return { error: "An account with this email already exists." };
  }

  const userId = newId();
  const createdAt = nowIso();
  const trialEnds = new Date();
  trialEnds.setDate(trialEnds.getDate() + 14);
  const displayName = parsed.data.fullName.split(" ")[0] ?? parsed.data.fullName;

  await db.run(
    "INSERT INTO users (id, email, password_hash, email_verified, created_at) VALUES (?, ?, ?, 0, ?)",
    [userId, email, hashPassword(parsed.data.password), createdAt],
  );
  await db.run(
    `INSERT INTO profiles (user_id, full_name, display_name, teacher_code, created_at)
     VALUES (?, ?, ?, ?, ?)`,
    [userId, parsed.data.fullName, displayName, nextTeacherCode(), createdAt],
  );
  await db.run(
    `INSERT INTO subscriptions (user_id, plan, status, trial_ends_at)
     VALUES (?, 'trial', 'pending', ?)`,
    [userId, trialEnds.toISOString()],
  );

  const token = newId();
  const expires = new Date();
  expires.setDate(expires.getDate() + 2);
  await db.run(
    "INSERT INTO email_tokens (token, user_id, purpose, expires_at) VALUES (?, ?, 'verify', ?)",
    [token, userId, expires.toISOString()],
  );

  return {
    success:
      "Account created. Email sending is not configured, so verify your account with the link below.",
    verifyUrl: `/verify-email?token=${token}`,
  };
}

export async function verifyEmailAction(token: string) {
  let db;
  try {
    db = await getDb();
  } catch (error) {
    if (isDatabaseUnavailableError(error)) {
      return { error: DATABASE_UNAVAILABLE_MESSAGE };
    }
    throw error;
  }
  const record = await db.get<{ user_id: string; expires_at: string }>(
    "SELECT user_id, expires_at FROM email_tokens WHERE token = ? AND purpose = 'verify'",
    [token],
  );

  if (!record || record.expires_at < nowIso()) {
    return { error: "This verification link is invalid or expired." };
  }

  await db.run("UPDATE users SET email_verified = 1 WHERE id = ?", [
    record.user_id,
  ]);
  await db.run(
    "UPDATE subscriptions SET status = 'trialing', plan = 'trial' WHERE user_id = ?",
    [record.user_id],
  );
  await db.run("DELETE FROM email_tokens WHERE token = ?", [token]);
  await db.run(
    `INSERT INTO notifications (id, user_id, title, body, created_at)
     VALUES (?, ?, ?, ?, ?)`,
    [
      newId(),
      record.user_id,
      "Welcome to Maestro.Online",
      "Your 14-day free trial is active. Add your first subject and class to get started.",
      nowIso(),
    ],
  );

  try {
    await createSession(record.user_id);
  } catch (error) {
    if (isDatabaseUnavailableError(error)) {
      return { error: DATABASE_UNAVAILABLE_MESSAGE };
    }
    throw error;
  }
  redirect("/classroom");
}

export async function loginAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = loginSchema.safeParse({
    email: String(formData.get("email") ?? "")
      .replace(/[\u200B-\u200D\uFEFF]/g, "")
      .trim(),
    password: String(formData.get("password") ?? "").trim(),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form." };
  }

  let db;
  try {
    db = await getDb();
  } catch (error) {
    if (isDatabaseUnavailableError(error)) {
      return { error: DATABASE_UNAVAILABLE_MESSAGE };
    }
    throw error;
  }
  let user:
    | {
        id: string;
        password_hash: string;
        email_verified: number;
      }
    | undefined;
  try {
    user = await db.get<{
      id: string;
      password_hash: string;
      email_verified: number;
    }>("SELECT id, password_hash, email_verified FROM users WHERE email = ?", [
      parsed.data.email.toLowerCase(),
    ]);
  } catch (error) {
    if (isDatabaseUnavailableError(error)) {
      return { error: DATABASE_UNAVAILABLE_MESSAGE };
    }
    return { error: "Login could not be completed. Reload and try again." };
  }

  if (!user || !verifyPassword(parsed.data.password, user.password_hash)) {
    return { error: "Email or password is incorrect." };
  }

  if (!user.email_verified) {
    return { error: "Verify your email before logging in." };
  }

  try {
    await createSession(user.id);
  } catch (error) {
    if (isDatabaseUnavailableError(error)) {
      return { error: DATABASE_UNAVAILABLE_MESSAGE };
    }
    throw error;
  }
  const next = String(formData.get("next") ?? "/dashboard");
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard");
}

export async function logoutAction() {
  await clearSession();
  redirect("/login");
}

export async function requestPasswordResetAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  if (!email) {
    return { error: "Enter your email." };
  }

  let db;
  try {
    db = await getDb();
  } catch (error) {
    if (isDatabaseUnavailableError(error)) {
      return { error: DATABASE_UNAVAILABLE_MESSAGE };
    }
    throw error;
  }
  const user = await db.get<{ id: string }>(
    "SELECT id FROM users WHERE email = ?",
    [email],
  );

  if (!user) {
    return {
      success:
        "If that email is registered, a reset link is ready. Email sending is not configured.",
    };
  }

  const token = newId();
  const expires = new Date();
  expires.setHours(expires.getHours() + 2);
  await db.run(
    "INSERT INTO email_tokens (token, user_id, purpose, expires_at) VALUES (?, ?, 'reset', ?)",
    [token, user.id, expires.toISOString()],
  );

  return {
    success:
      "Email sending is not configured, so use this reset link to choose a new password.",
    resetUrl: `/reset-password?token=${token}`,
  };
}

export async function resetPasswordAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const token = String(formData.get("token") ?? "");
  const password = String(formData.get("password") ?? "");
  if (password.length < 8) {
    return { error: "Use at least 8 characters." };
  }

  let db;
  try {
    db = await getDb();
  } catch (error) {
    if (isDatabaseUnavailableError(error)) {
      return { error: DATABASE_UNAVAILABLE_MESSAGE };
    }
    throw error;
  }
  const record = await db.get<{ user_id: string; expires_at: string }>(
    "SELECT user_id, expires_at FROM email_tokens WHERE token = ? AND purpose = 'reset'",
    [token],
  );

  if (!record || record.expires_at < nowIso()) {
    return { error: "This reset link is invalid or expired." };
  }

  await db.run("UPDATE users SET password_hash = ? WHERE id = ?", [
    hashPassword(password),
    record.user_id,
  ]);
  await db.run("DELETE FROM email_tokens WHERE token = ?", [token]);
  await db.run("DELETE FROM sessions WHERE user_id = ?", [record.user_id]);

  return { success: "Password updated. You can log in now." };
}

export async function updateProfileAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) {
    return { error: "You need to log in first." };
  }

  const fullName = String(formData.get("fullName") ?? "").trim();
  const displayName = String(formData.get("displayName") ?? "").trim();
  if (fullName.length < 2 || displayName.length < 1) {
    return { error: "Enter your full name and display name." };
  }

  const db = await getDb();
  await db.run(
    `UPDATE profiles
     SET full_name = ?, display_name = ?, school = ?, position = ?,
         teaching_subjects = ?, specialization = ?, grade_levels = ?,
         contact = ?, timezone = ?
     WHERE user_id = ?`,
    [
      fullName,
      displayName,
      String(formData.get("school") ?? "").trim() || null,
      String(formData.get("position") ?? "").trim() || null,
      String(formData.get("teachingSubjects") ?? "").trim() || null,
      String(formData.get("specialization") ?? "").trim() || null,
      String(formData.get("gradeLevels") ?? "").trim() || null,
      String(formData.get("contact") ?? "").trim() || null,
      String(formData.get("timezone") ?? "Asia/Manila"),
      user.id,
    ],
  );

  revalidatePath("/profile");
  revalidatePath("/dashboard");
  revalidatePath("/settings");
  revalidatePath("/", "layout");
  return { success: "Changes saved." };
}

export async function updateProfilePhotoAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return { error: "You need to log in first." };
    }

    const file = formData.get("photo");
    if (!(file instanceof File) || file.size === 0) {
      return { error: "Choose a profile photo to upload." };
    }

    const saved = await savePhotoFile(user.id, "teacher", user.id, file);
    if ("error" in saved) {
      return { error: saved.error };
    }

    if (user.photoPath && user.photoPath !== saved.path) {
      await deletePhotoFile(user.photoPath);
    }

    const db = await getDb();
    await db.run("UPDATE profiles SET photo_path = ? WHERE user_id = ?", [
      saved.path,
      user.id,
    ]);
    revalidatePath("/profile");
    revalidatePath("/", "layout");
    return { success: "Profile photo saved." };
  } catch (error) {
    if (isDatabaseUnavailableError(error)) {
      return { error: DATABASE_UNAVAILABLE_MESSAGE };
    }
    return { error: "Could not save this photo." };
  }
}

export async function removeProfilePhotoAction() {
  const user = await getCurrentUser();
  if (!user) {
    return;
  }

  await deletePhotoFile(user.photoPath);
  const db = await getDb();
  await db.run("UPDATE profiles SET photo_path = NULL WHERE user_id = ?", [
    user.id,
  ]);
  revalidatePath("/profile");
  revalidatePath("/", "layout");
}
