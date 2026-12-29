import "server-only";

import { hashPassword, verifyPassword } from "@/lib/auth/password";
import type { AppDatabase } from "@/lib/database/client";

const ACCOUNT_EMAIL = (
  process.env.MAESTRO_ACCOUNT_EMAIL ?? "maestro.online@matt"
).toLowerCase();
const ACCOUNT_PASSWORD = process.env.MAESTRO_ACCOUNT_PASSWORD ?? "MattMaestro";

export async function ensureWorkspaceAccount(db: AppDatabase) {
  const existing = await db.get<{ id: string; password_hash: string }>(
    "SELECT id, password_hash FROM users WHERE email = ?",
    [ACCOUNT_EMAIL],
  );

  if (existing) {
    await ensureProfileCodes(db, existing.id);
    if (!verifyPassword(ACCOUNT_PASSWORD, existing.password_hash)) {
      await db.run("UPDATE users SET password_hash = ? WHERE id = ?", [
        hashPassword(ACCOUNT_PASSWORD),
        existing.id,
      ]);
    }
    await db.run("UPDATE users SET email_verified = 1 WHERE id = ?", [
      existing.id,
    ]);
    await db.run(
      "UPDATE subscriptions SET status = 'trialing', plan = 'trial' WHERE user_id = ? AND status = 'pending'",
      [existing.id],
    );
    return;
  }

  const userId = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const trialEnds = new Date();
  trialEnds.setDate(trialEnds.getDate() + 14);

  await db.run(
    "INSERT INTO users (id, email, password_hash, email_verified, created_at) VALUES (?, ?, ?, 1, ?)",
    [userId, ACCOUNT_EMAIL, hashPassword(ACCOUNT_PASSWORD), createdAt],
  );
  await db.run(
    `INSERT INTO profiles (
      user_id, full_name, display_name, teacher_code, school, position,
      teaching_subjects, specialization, grade_levels, contact, timezone, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Asia/Manila', ?)`,
    [
      userId,
      "Matthew",
      "Matthew",
      nextTeacherCode(),
      null,
      "Teacher",
      null,
      null,
      null,
      null,
      createdAt,
    ],
  );
  await db.run(
    `INSERT INTO subscriptions (user_id, plan, status, trial_ends_at)
     VALUES (?, 'trial', 'trialing', ?)`,
    [userId, trialEnds.toISOString()],
  );
}

export function nextTeacherCode() {
  return `TCH-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
}

export async function nextStudentCode(db: AppDatabase, userId: string) {
  const count = await db.get<{ count: number | string }>(
    "SELECT COUNT(*) AS count FROM students WHERE user_id = ?",
    [userId],
  );
  return `STU-${String(Number(count?.count ?? 0) + 1).padStart(4, "0")}`;
}

async function ensureProfileCodes(db: AppDatabase, userId: string) {
  const profile = await db.get<{ teacher_code: string | null }>(
    "SELECT teacher_code FROM profiles WHERE user_id = ?",
    [userId],
  );

  if (profile && !profile.teacher_code) {
    await db.run("UPDATE profiles SET teacher_code = ? WHERE user_id = ?", [
      nextTeacherCode(),
      userId,
    ]);
  }
}
