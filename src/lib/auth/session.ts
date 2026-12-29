import "server-only";

import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { SessionUser } from "@/lib/auth/types";
import { getDb, newId, nowIso } from "@/lib/database/client";
import { isDatabaseUnavailableError } from "@/lib/database/errors";

export type { SessionUser };

export const SESSION_COOKIE = "maestro_session";
const SESSION_DAYS = 14;

export async function createSession(userId: string) {
  const db = await getDb();
  const id = newId();
  const expires = new Date();
  expires.setDate(expires.getDate() + SESSION_DAYS);

  await db.run(
    "INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)",
    [id, userId, expires.toISOString()],
  );

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });
}

export async function clearSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    try {
      const db = await getDb();
      await db.run("DELETE FROM sessions WHERE id = ?", [token]);
    } catch (error) {
      if (!isDatabaseUnavailableError(error)) {
        throw error;
      }
    }
  }
  cookieStore.delete(SESSION_COOKIE);
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  await io();
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) {
    return null;
  }

  let db;
  try {
    db = await getDb();
  } catch (error) {
    if (isDatabaseUnavailableError(error)) {
      return null;
    }
    throw error;
  }
  const session = await db.get<{ user_id: string; expires_at: string }>(
    "SELECT user_id, expires_at FROM sessions WHERE id = ?",
    [token],
  );

  if (!session || session.expires_at < nowIso()) {
    if (session) {
      await db.run("DELETE FROM sessions WHERE id = ?", [token]);
    }
    return null;
  }

  await refreshSubscription(session.user_id);

  const row = await db.get<{
        id: string;
        email: string;
        email_verified: number;
        created_at: string;
        full_name: string;
        display_name: string;
        school: string | null;
        position: string | null;
        teaching_subjects: string | null;
        specialization: string | null;
        grade_levels: string | null;
        contact: string | null;
        teacher_code: string | null;
        photo_path: string | null;
        timezone: string;
        plan: string;
        status: string;
        trial_ends_at: string | null;
      }>(
      `SELECT
        users.id,
        users.email,
        users.email_verified,
        users.created_at,
        profiles.full_name,
        profiles.display_name,
        profiles.school,
        profiles.position,
        profiles.teaching_subjects,
        profiles.specialization,
        profiles.grade_levels,
        profiles.contact,
        profiles.teacher_code,
        profiles.photo_path,
        profiles.timezone,
        subscriptions.plan,
        subscriptions.status,
        subscriptions.trial_ends_at
      FROM users
      JOIN profiles ON profiles.user_id = users.id
      JOIN subscriptions ON subscriptions.user_id = users.id
      WHERE users.id = ?`,
      [session.user_id],
    );

  if (!row) {
    return null;
  }

  return {
    id: row.id,
    email: row.email,
    emailVerified: Boolean(row.email_verified),
    fullName: row.full_name,
    displayName: row.display_name,
    school: row.school,
    position: row.position,
    teachingSubjects: row.teaching_subjects,
    specialization: row.specialization,
    gradeLevels: row.grade_levels,
    contact: row.contact,
    teacherCode: row.teacher_code ?? "TCH-PENDING",
    photoPath: row.photo_path,
    timezone: row.timezone,
    createdAt: row.created_at,
    plan: row.plan,
    subscriptionStatus: row.status,
    trialEndsAt: row.trial_ends_at,
  };
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}

export function canEdit(user: SessionUser) {
  return user.subscriptionStatus !== "expired";
}

async function refreshSubscription(userId: string) {
  const db = await getDb();
  const subscription = await db.get<{
    status: string;
    trial_ends_at: string | null;
  }>("SELECT status, trial_ends_at FROM subscriptions WHERE user_id = ?", [
    userId,
  ]);

  if (
    subscription?.status === "trialing" &&
    subscription.trial_ends_at &&
    subscription.trial_ends_at < nowIso()
  ) {
    await db.run(
      "UPDATE subscriptions SET status = 'expired' WHERE user_id = ?",
      [userId],
    );
  }
}
