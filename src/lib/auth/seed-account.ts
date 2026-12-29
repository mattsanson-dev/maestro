import "server-only";

import { hashPassword } from "@/lib/auth/password";
import type { DatabaseSync } from "node:sqlite";

const ACCOUNT_EMAIL = (
  process.env.MAESTRO_ACCOUNT_EMAIL ?? "maestro.online@matt"
).toLowerCase();
const ACCOUNT_PASSWORD = process.env.MAESTRO_ACCOUNT_PASSWORD ?? "MattMaestro";

export function ensureWorkspaceAccount(db: DatabaseSync) {
  const existing = db
    .prepare("SELECT id FROM users WHERE email = ?")
    .get(ACCOUNT_EMAIL) as { id: string } | undefined;

  if (existing) {
    ensureProfileCodes(db, existing.id);
    db.prepare("UPDATE users SET email_verified = 1 WHERE id = ?").run(existing.id);
    db.prepare(
      "UPDATE subscriptions SET status = 'trialing', plan = 'trial' WHERE user_id = ? AND status = 'pending'",
    ).run(existing.id);
    return;
  }

  const userId = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const trialEnds = new Date();
  trialEnds.setDate(trialEnds.getDate() + 14);

  db.prepare(
    "INSERT INTO users (id, email, password_hash, email_verified, created_at) VALUES (?, ?, ?, 1, ?)",
  ).run(userId, ACCOUNT_EMAIL, hashPassword(ACCOUNT_PASSWORD), createdAt);
  db.prepare(
    `INSERT INTO profiles (
      user_id, full_name, display_name, teacher_code, school, position,
      teaching_subjects, specialization, grade_levels, contact, timezone, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Asia/Manila', ?)`,
  ).run(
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
  );
  db.prepare(
    `INSERT INTO subscriptions (user_id, plan, status, trial_ends_at)
     VALUES (?, 'trial', 'trialing', ?)`,
  ).run(userId, trialEnds.toISOString());
}

export function nextTeacherCode() {
  return `TCH-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
}

export function nextStudentCode(db: DatabaseSync, userId: string) {
  const count = db
    .prepare("SELECT COUNT(*) AS count FROM students WHERE user_id = ?")
    .get(userId) as { count: number };
  return `STU-${String(count.count + 1).padStart(4, "0")}`;
}

function ensureProfileCodes(db: DatabaseSync, userId: string) {
  const profile = db
    .prepare("SELECT teacher_code FROM profiles WHERE user_id = ?")
    .get(userId) as { teacher_code: string | null } | undefined;

  if (profile && !profile.teacher_code) {
    db.prepare("UPDATE profiles SET teacher_code = ? WHERE user_id = ?").run(
      nextTeacherCode(),
      userId,
    );
  }
}
