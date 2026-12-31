import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import {
  applyVerifiedCapacityPayment,
  cancelCapacityAddon,
  createPendingCapacityPurchase,
  getPurchaseForTeacher,
  getTeacherCapacity,
  insertStudentWithinCapacity,
  markPurchaseFailed,
} from "@/lib/billing/student-capacity-service";
import type { AppDatabase, SqlValue } from "@/lib/database/client";

function openTestDb() {
  const dir = mkdtempSync(path.join(tmpdir(), "maestro-capacity-"));
  const sqlite = new DatabaseSync(path.join(dir, "test.db"));
  sqlite.exec("PRAGMA foreign_keys = ON;");
  sqlite.exec(`
    CREATE TABLE users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      email_verified INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
    CREATE TABLE subscriptions (
      user_id TEXT PRIMARY KEY,
      plan TEXT NOT NULL,
      status TEXT NOT NULL,
      trial_ends_at TEXT,
      renews_at TEXT,
      billing_period_start TEXT,
      billing_period_end TEXT,
      payment_status TEXT
    );
    CREATE TABLE students (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      student_code TEXT,
      full_name TEXT NOT NULL,
      gender TEXT,
      birthday TEXT,
      guardian_name TEXT,
      guardian_contact TEXT,
      contact TEXT,
      notes TEXT,
      photo_path TEXT,
      grade_level TEXT,
      section TEXT,
      age INTEGER,
      enrollment_date TEXT,
      archived INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
    CREATE TABLE notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      event_key TEXT
    );
    CREATE TABLE subscription_items (
      id TEXT PRIMARY KEY,
      subscription_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      item_type TEXT NOT NULL,
      package_size INTEGER NOT NULL DEFAULT 0,
      unit_price INTEGER NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL,
      billing_period_start TEXT,
      billing_period_end TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE capacity_addons (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      subscription_item_id TEXT,
      package_id TEXT NOT NULL,
      package_size INTEGER NOT NULL,
      monthly_price INTEGER NOT NULL,
      status TEXT NOT NULL,
      purchased_at TEXT,
      effective_at TEXT,
      renewal_date TEXT,
      cancellation_requested_at TEXT,
      expires_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE capacity_purchases (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      subscription_id TEXT NOT NULL,
      addon_id TEXT,
      package_id TEXT NOT NULL,
      payment_reference TEXT,
      payment_provider TEXT,
      amount INTEGER NOT NULL,
      currency TEXT NOT NULL DEFAULT 'PHP',
      payment_status TEXT NOT NULL,
      proration_amount INTEGER NOT NULL DEFAULT 0,
      idempotency_key TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE payment_webhook_events (
      id TEXT PRIMARY KEY,
      provider_event_id TEXT NOT NULL UNIQUE,
      event_type TEXT NOT NULL,
      processing_status TEXT NOT NULL,
      processed_at TEXT,
      created_at TEXT NOT NULL
    );
  `);

  const db: AppDatabase = {
    async get<T>(sql: string, params: SqlValue[] = []) {
      return sqlite.prepare(sql).get(...params) as T | undefined;
    },
    async all<T>(sql: string, params: SqlValue[] = []) {
      return sqlite.prepare(sql).all(...params) as T[];
    },
    async run(sql: string, params: SqlValue[] = []) {
      return Number(sqlite.prepare(sql).run(...params).changes ?? 0);
    },
    async exec(sql: string) {
      sqlite.exec(sql);
    },
  };

  return { db, sqlite };
}

async function seedTeacher(db: AppDatabase, userId: string) {
  await db.run(
    "INSERT INTO users (id, email, password_hash, email_verified, created_at) VALUES (?, ?, 'x', 1, ?)",
    [userId, `${userId}@example.com`, "2026-12-01T00:00:00.000Z"],
  );
  await db.run(
    `INSERT INTO subscriptions (
      user_id, plan, status, trial_ends_at, billing_period_start, billing_period_end, payment_status
    ) VALUES (?, 'trial', 'trialing', '2027-01-15T00:00:00.000Z', '2026-12-01T00:00:00.000Z', '2027-01-15T00:00:00.000Z', 'trial')`,
    [userId],
  );
}

async function addStudents(db: AppDatabase, userId: string, count: number) {
  for (let index = 0; index < count; index += 1) {
    await insertStudentWithinCapacity(
      {
        userId,
        studentId: `${userId}-s${index}`,
        studentCode: `STU-${index}`,
        fullName: `Student ${index}`,
        gender: null,
        birthday: null,
        guardianName: null,
        guardianContact: null,
        contact: null,
        notes: null,
        gradeLevel: null,
        section: null,
        age: null,
        enrollmentDate: "2026-01-02",
      },
      db,
    );
  }
}

describe("capacity service", () => {
  it("starts a teacher at 50 slots", async () => {
    const { db } = openTestDb();
    await seedTeacher(db, "teacher-a");
    const snapshot = await getTeacherCapacity("teacher-a", db);
    expect(snapshot.totalCapacity).toBe(50);
    expect(snapshot.monthlyTotalPhp).toBe(299);
  });

  it("does not activate capacity when payment fails", async () => {
    const { db } = openTestDb();
    await seedTeacher(db, "teacher-a");
    const purchase = await createPendingCapacityPurchase({
      userId: "teacher-a",
      packageId: "plus25",
      idempotencyKey: "fail-1",
      db,
    });
    await markPurchaseFailed(purchase.id, "teacher-a", "failed", db);
    const snapshot = await getTeacherCapacity("teacher-a", db);
    expect(snapshot.totalCapacity).toBe(50);
    expect(snapshot.purchases[0]?.payment_status).toBe("failed");
  });

  it("activates capacity only after verified payment and ignores duplicate webhooks", async () => {
    const { db } = openTestDb();
    await seedTeacher(db, "teacher-a");
    const purchase = await createPendingCapacityPurchase({
      userId: "teacher-a",
      packageId: "plus25",
      idempotencyKey: "pay-1",
      db,
    });
    const first = await applyVerifiedCapacityPayment({
      purchaseId: purchase.id,
      providerEventId: "evt-1",
      eventType: "payment.paid",
      paymentReference: "ref-1",
      paymentProvider: "test",
      db,
    });
    const second = await applyVerifiedCapacityPayment({
      purchaseId: purchase.id,
      providerEventId: "evt-1",
      eventType: "payment.paid",
      paymentReference: "ref-1",
      paymentProvider: "test",
      db,
    });
    const snapshot = await getTeacherCapacity("teacher-a", db);
    expect(first.activated).toBe(true);
    expect(second.duplicate).toBe(true);
    expect(snapshot.totalCapacity).toBe(75);
    expect(snapshot.monthlyTotalPhp).toBe(398);
    expect(snapshot.addons).toHaveLength(1);
  });

  it("blocks enrollment at capacity and keeps records after an add-on expires", async () => {
    const { db } = openTestDb();
    await seedTeacher(db, "teacher-a");
    await addStudents(db, "teacher-a", 50);
    await expect(
      insertStudentWithinCapacity(
        {
          userId: "teacher-a",
          studentId: "overflow",
          studentCode: "STU-X",
          fullName: "Overflow",
          gender: null,
          birthday: null,
          guardianName: null,
          guardianContact: null,
          contact: null,
          notes: null,
          gradeLevel: null,
          section: null,
          age: null,
          enrollmentDate: "2026-01-02",
        },
        db,
      ),
    ).rejects.toThrow(/enrollment limit/);

    const purchase = await createPendingCapacityPurchase({
      userId: "teacher-a",
      packageId: "plus25",
      idempotencyKey: "expire-1",
      db,
    });
    await applyVerifiedCapacityPayment({
      purchaseId: purchase.id,
      providerEventId: "evt-expire",
      eventType: "payment.paid",
      paymentReference: "ref-expire",
      paymentProvider: "test",
      db,
    });
    await addStudentsAfterOffset(db, "teacher-a", 50, 10);
    const addon = (await getTeacherCapacity("teacher-a", db)).addons[0];
    await db.run(
      "UPDATE capacity_addons SET expires_at = '2020-01-01T00:00:00.000Z' WHERE id = ?",
      [addon.id],
    );
    const snapshot = await getTeacherCapacity("teacher-a", db);
    expect(snapshot.totalCapacity).toBe(50);
    expect(snapshot.activeStudents).toBe(60);
    expect(snapshot.overCapacity).toBe(true);
    await expect(
      insertStudentWithinCapacity(
        {
          userId: "teacher-a",
          studentId: "after-expire",
          studentCode: "STU-Y",
          fullName: "After Expire",
          gender: null,
          birthday: null,
          guardianName: null,
          guardianContact: null,
          contact: null,
          notes: null,
          gradeLevel: null,
          section: null,
          age: null,
          enrollmentDate: "2026-01-02",
        },
        db,
      ),
    ).rejects.toThrow(/enrollment limit/);
  });

  it("schedules cancellation without deleting students", async () => {
    const { db } = openTestDb();
    await seedTeacher(db, "teacher-a");
    const purchase = await createPendingCapacityPurchase({
      userId: "teacher-a",
      packageId: "plus50",
      idempotencyKey: "cancel-1",
      db,
    });
    await applyVerifiedCapacityPayment({
      purchaseId: purchase.id,
      providerEventId: "evt-cancel",
      eventType: "payment.paid",
      paymentReference: "ref-cancel",
      paymentProvider: "test",
      db,
    });
    await addStudents(db, "teacher-a", 2);
    const addon = (await getTeacherCapacity("teacher-a", db)).addons[0];
    await cancelCapacityAddon("teacher-a", addon.id, db);
    const snapshot = await getTeacherCapacity("teacher-a", db);
    expect(snapshot.addons[0]?.status).toBe("cancellation_scheduled");
    expect(snapshot.activeStudents).toBe(2);
    expect(snapshot.totalCapacity).toBe(100);
  });

  it("denies another teacher access to a purchase record", async () => {
    const { db } = openTestDb();
    await seedTeacher(db, "teacher-a");
    await seedTeacher(db, "teacher-b");
    const purchase = await createPendingCapacityPurchase({
      userId: "teacher-a",
      packageId: "plus25",
      idempotencyKey: "owner-1",
      db,
    });
    expect(await getPurchaseForTeacher("teacher-b", purchase.id, db)).toBeUndefined();
    expect(await getPurchaseForTeacher("teacher-a", purchase.id, db)).toBeTruthy();
  });

  it("lets only one of two simultaneous inserts take the last slot", async () => {
    const { db } = openTestDb();
    await seedTeacher(db, "teacher-a");
    await addStudents(db, "teacher-a", 49);
    const results = await Promise.allSettled([
      insertStudentWithinCapacity(
        {
          userId: "teacher-a",
          studentId: "race-1",
          studentCode: "STU-R1",
          fullName: "Race One",
          gender: null,
          birthday: null,
          guardianName: null,
          guardianContact: null,
          contact: null,
          notes: null,
          gradeLevel: null,
          section: null,
          age: null,
          enrollmentDate: "2026-01-02",
        },
        db,
      ),
      insertStudentWithinCapacity(
        {
          userId: "teacher-a",
          studentId: "race-2",
          studentCode: "STU-R2",
          fullName: "Race Two",
          gender: null,
          birthday: null,
          guardianName: null,
          guardianContact: null,
          contact: null,
          notes: null,
          gradeLevel: null,
          section: null,
          age: null,
          enrollmentDate: "2026-01-02",
        },
        db,
      ),
    ]);
    const fulfilled = results.filter((result) => result.status === "fulfilled");
    const snapshot = await getTeacherCapacity("teacher-a", db);
    expect(fulfilled).toHaveLength(1);
    expect(snapshot.activeStudents).toBe(50);
  });
});

async function addStudentsAfterOffset(
  db: AppDatabase,
  userId: string,
  start: number,
  count: number,
) {
  for (let index = start; index < start + count; index += 1) {
    await insertStudentWithinCapacity(
      {
        userId,
        studentId: `${userId}-s${index}`,
        studentCode: `STU-${index}`,
        fullName: `Student ${index}`,
        gender: null,
        birthday: null,
        guardianName: null,
        guardianContact: null,
        contact: null,
        notes: null,
        gradeLevel: null,
        section: null,
        age: null,
        enrollmentDate: "2026-01-02",
      },
      db,
    );
  }
}
