import "server-only";

import {
  BASE_MONTHLY_PRICE_PHP,
  BASE_STUDENT_CAPACITY,
  CAPACITY_FULL_MESSAGE,
  CAPACITY_PACKAGES,
  type CapacityPackageId,
} from "@/lib/billing/catalog";
import {
  availableStudentSlots,
  canEnrollStudent,
  capacityUsageRatio,
  countedAddonCapacity,
  monthlySubscriptionTotal,
  quoteCapacityPurchase,
  totalStudentCapacity,
  type CapacityAddonInput,
} from "@/lib/billing/calculate";
import { getDb, newId, nowIso, type AppDatabase } from "@/lib/database/client";

export type CapacityAddonRecord = {
  id: string;
  user_id: string;
  subscription_item_id: string | null;
  package_id: string;
  package_size: number;
  monthly_price: number;
  status: string;
  purchased_at: string | null;
  effective_at: string | null;
  renewal_date: string | null;
  cancellation_requested_at: string | null;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
};

export type CapacityPurchaseRecord = {
  id: string;
  user_id: string;
  package_id: string;
  payment_reference: string | null;
  payment_provider: string | null;
  amount: number;
  currency: string;
  payment_status: string;
  proration_amount: number;
  created_at: string;
};

export type TeacherCapacitySnapshot = {
  baseCapacity: number;
  addonCapacity: number;
  totalCapacity: number;
  activeStudents: number;
  pendingStudents: number;
  usedSlots: number;
  availableSlots: number;
  monthlyTotalPhp: number;
  baseMonthlyPricePhp: number;
  usageRatio: number;
  atEightyPercent: boolean;
  atNinetyPercent: boolean;
  atLimit: boolean;
  overCapacity: boolean;
  addons: CapacityAddonRecord[];
  purchases: CapacityPurchaseRecord[];
  plan: string;
  status: string;
  trialEndsAt: string | null;
  nextBillingDate: string | null;
  paymentStatus: string;
  billingPeriodStart: string;
  billingPeriodEnd: string;
};

function asCount(value: number | string | null | undefined) {
  return Number(value ?? 0);
}

function toAddonInput(addons: CapacityAddonRecord[]): CapacityAddonInput[] {
  return addons.map((addon) => ({
    packageSize: Number(addon.package_size),
    monthlyPrice: Number(addon.monthly_price),
    status: addon.status,
  }));
}

async function dbOrDefault(db?: AppDatabase) {
  return db ?? (await getDb());
}

export async function synchronizeCapacity(userId: string, db?: AppDatabase) {
  const database = await dbOrDefault(db);
  const now = nowIso();
  await database.run(
    `UPDATE capacity_addons
     SET status = 'expired', updated_at = ?
     WHERE user_id = ?
       AND status IN ('active', 'cancellation_scheduled')
       AND expires_at IS NOT NULL
       AND expires_at < ?`,
    [now, userId, now],
  );
}

export async function listCapacityAddons(userId: string, db?: AppDatabase) {
  const database = await dbOrDefault(db);
  return database.all<CapacityAddonRecord>(
    `SELECT id, user_id, subscription_item_id, package_id, package_size, monthly_price,
            status, purchased_at, effective_at, renewal_date, cancellation_requested_at,
            expires_at, created_at, updated_at
     FROM capacity_addons
     WHERE user_id = ?
     ORDER BY created_at DESC`,
    [userId],
  );
}

export async function getTeacherCapacity(
  userId: string,
  db?: AppDatabase,
): Promise<TeacherCapacitySnapshot> {
  const database = await dbOrDefault(db);
  await synchronizeCapacity(userId, database);

  const subscription = await database.get<{
    plan: string;
    status: string;
    trial_ends_at: string | null;
    renews_at: string | null;
    billing_period_start: string | null;
    billing_period_end: string | null;
    payment_status: string | null;
  }>(
    `SELECT plan, status, trial_ends_at, renews_at, billing_period_start,
            billing_period_end, payment_status
     FROM subscriptions WHERE user_id = ?`,
    [userId],
  );

  const addons = await listCapacityAddons(userId, database);
  const purchases = await database.all<CapacityPurchaseRecord>(
    `SELECT id, user_id, package_id, payment_reference, payment_provider, amount,
            currency, payment_status, proration_amount, created_at
     FROM capacity_purchases
     WHERE user_id = ?
     ORDER BY created_at DESC`,
    [userId],
  );
  const active = await database.get<{ count: number | string }>(
    "SELECT COUNT(*) AS count FROM students WHERE user_id = ? AND archived = 0",
    [userId],
  );

  const addonInputs = toAddonInput(addons);
  const totalCapacity = totalStudentCapacity(addonInputs);
  const activeStudents = asCount(active?.count);
  const pendingStudents = 0;
  const usedSlots = activeStudents + pendingStudents;
  const usageRatio = capacityUsageRatio(totalCapacity, usedSlots);
  const trialEndsAt = subscription?.trial_ends_at ?? null;
  const billingPeriodEnd =
    subscription?.billing_period_end ??
    subscription?.renews_at ??
    trialEndsAt ??
    nowIso();
  const billingPeriodStart =
    subscription?.billing_period_start ??
    new Date(Date.parse(billingPeriodEnd) - 14 * 24 * 60 * 60 * 1000).toISOString();

  return {
    baseCapacity: BASE_STUDENT_CAPACITY,
    addonCapacity: countedAddonCapacity(addonInputs),
    totalCapacity,
    activeStudents,
    pendingStudents,
    usedSlots,
    availableSlots: availableStudentSlots(totalCapacity, usedSlots),
    monthlyTotalPhp: monthlySubscriptionTotal(addonInputs),
    baseMonthlyPricePhp: BASE_MONTHLY_PRICE_PHP,
    usageRatio,
    atEightyPercent: usageRatio >= 0.8,
    atNinetyPercent: usageRatio >= 0.9,
    atLimit: usedSlots >= totalCapacity,
    overCapacity: usedSlots > totalCapacity,
    addons,
    purchases,
    plan: subscription?.plan ?? "trial",
    status: subscription?.status ?? "trialing",
    trialEndsAt,
    nextBillingDate: billingPeriodEnd,
    paymentStatus:
      subscription?.payment_status ??
      (subscription?.status === "trialing" ? "trial" : "unpaid"),
    billingPeriodStart,
    billingPeriodEnd,
  };
}

export async function getBaseCapacity() {
  return BASE_STUDENT_CAPACITY;
}

export async function getActiveAddonCapacity(userId: string, db?: AppDatabase) {
  const snapshot = await getTeacherCapacity(userId, db);
  return snapshot.addonCapacity;
}

export async function getActiveStudentCount(userId: string, db?: AppDatabase) {
  const snapshot = await getTeacherCapacity(userId, db);
  return snapshot.activeStudents;
}

export async function getAvailableStudentSlots(userId: string, db?: AppDatabase) {
  const snapshot = await getTeacherCapacity(userId, db);
  return snapshot.availableSlots;
}

export async function calculateMonthlySubscriptionTotal(
  userId: string,
  db?: AppDatabase,
) {
  const snapshot = await getTeacherCapacity(userId, db);
  return snapshot.monthlyTotalPhp;
}

export async function canTeacherEnrollStudent(userId: string, db?: AppDatabase) {
  const snapshot = await getTeacherCapacity(userId, db);
  return canEnrollStudent(snapshot.totalCapacity, snapshot.usedSlots);
}

export async function quoteAddonPurchase(
  userId: string,
  packageId: CapacityPackageId,
  db?: AppDatabase,
) {
  const snapshot = await getTeacherCapacity(userId, db);
  return quoteCapacityPurchase({
    packageId,
    currentAddons: toAddonInput(snapshot.addons),
    periodStartIso: snapshot.billingPeriodStart,
    periodEndIso: snapshot.billingPeriodEnd,
    nowIso: nowIso(),
  });
}

export async function notifyCapacityThresholds(
  userId: string,
  db?: AppDatabase,
) {
  const database = await dbOrDefault(db);
  const snapshot = await getTeacherCapacity(userId, database);
  const notices: Array<{ key: string; title: string; body: string }> = [];

  if (snapshot.atLimit) {
    notices.push({
      key: `capacity-100-${snapshot.totalCapacity}`,
      title: "Student capacity reached",
      body: CAPACITY_FULL_MESSAGE,
    });
  } else if (snapshot.atNinetyPercent) {
    notices.push({
      key: `capacity-90-${snapshot.totalCapacity}`,
      title: "Student capacity is almost full",
      body: `You are using ${snapshot.usedSlots} of ${snapshot.totalCapacity} student slots.`,
    });
  } else if (snapshot.atEightyPercent) {
    notices.push({
      key: `capacity-80-${snapshot.totalCapacity}`,
      title: "Student capacity is getting full",
      body: `You are using ${snapshot.usedSlots} of ${snapshot.totalCapacity} student slots. You can add more slots from Subscription.`,
    });
  }

  if (snapshot.overCapacity) {
    notices.push({
      key: `capacity-over-${snapshot.totalCapacity}`,
      title: "Enrollment is paused",
      body: "Your current student count is above the remaining capacity. Existing records are kept. New students cannot be added until capacity is increased.",
    });
  }

  for (const notice of notices) {
    await insertUniqueNotification(database, userId, notice);
  }
}

async function insertUniqueNotification(
  db: AppDatabase,
  userId: string,
  notice: { key: string; title: string; body: string },
) {
  const existing = await db.get<{ id: string }>(
    "SELECT id FROM notifications WHERE user_id = ? AND event_key = ?",
    [userId, notice.key],
  );
  if (existing) {
    return;
  }
  await db.run(
    `INSERT INTO notifications (id, user_id, title, body, read, created_at, event_key)
     VALUES (?, ?, ?, ?, 0, ?, ?)`,
    [newId(), userId, notice.title, notice.body, nowIso(), notice.key],
  );
}

export async function createPendingCapacityPurchase(input: {
  userId: string;
  packageId: CapacityPackageId;
  idempotencyKey: string;
  db?: AppDatabase;
}) {
  const database = await dbOrDefault(input.db);
  const existing = await database.get<CapacityPurchaseRecord>(
    `SELECT id, user_id, package_id, payment_reference, payment_provider, amount,
            currency, payment_status, proration_amount, created_at
     FROM capacity_purchases WHERE idempotency_key = ? AND user_id = ?`,
    [input.idempotencyKey, input.userId],
  );
  if (existing) {
    return existing;
  }

  const quote = await quoteAddonPurchase(input.userId, input.packageId, database);
  const purchaseId = newId();
  const createdAt = nowIso();
  await database.run(
    `INSERT INTO capacity_purchases (
      id, user_id, subscription_id, addon_id, package_id, payment_reference,
      payment_provider, amount, currency, payment_status, proration_amount,
      idempotency_key, created_at, updated_at
    ) VALUES (?, ?, ?, NULL, ?, NULL, NULL, ?, 'PHP', 'pending', ?, ?, ?, ?)`,
    [
      purchaseId,
      input.userId,
      input.userId,
      input.packageId,
      quote.proratedAmountDueTodayPhp,
      quote.proratedAmountDueTodayPhp,
      input.idempotencyKey,
      createdAt,
      createdAt,
    ],
  );

  return {
    id: purchaseId,
    user_id: input.userId,
    package_id: input.packageId,
    payment_reference: null,
    payment_provider: null,
    amount: quote.proratedAmountDueTodayPhp,
    currency: "PHP",
    payment_status: "pending",
    proration_amount: quote.proratedAmountDueTodayPhp,
    created_at: createdAt,
  } satisfies CapacityPurchaseRecord;
}

export async function markPurchaseFailed(
  purchaseId: string,
  userId: string,
  status: "failed" | "cancelled" | "unavailable",
  db?: AppDatabase,
) {
  const database = await dbOrDefault(db);
  await database.run(
    `UPDATE capacity_purchases
     SET payment_status = ?, updated_at = ?
     WHERE id = ? AND user_id = ? AND payment_status = 'pending'`,
    [status, nowIso(), purchaseId, userId],
  );
}

export async function activateCapacityAddon(
  addonId: string,
  db?: AppDatabase,
) {
  const database = await dbOrDefault(db);
  const addon = await database.get<CapacityAddonRecord>(
    `SELECT id, user_id, subscription_item_id, package_id, package_size, monthly_price,
            status, purchased_at, effective_at, renewal_date, cancellation_requested_at,
            expires_at, created_at, updated_at
     FROM capacity_addons WHERE id = ?`,
    [addonId],
  );
  if (!addon) {
    throw new Error("Add-on was not found.");
  }
  if (addon.status === "active") {
    return addon;
  }

  const now = nowIso();
  await database.run(
    `UPDATE capacity_addons
     SET status = 'active', effective_at = ?, updated_at = ?
     WHERE id = ?`,
    [now, now, addonId],
  );
  await database.run(
    `UPDATE subscription_items
     SET status = 'active', updated_at = ?
     WHERE id = ?`,
    [now, addon.subscription_item_id],
  );
  return { ...addon, status: "active", effective_at: now, updated_at: now };
}

export async function applyVerifiedCapacityPayment(input: {
  purchaseId: string;
  providerEventId: string;
  eventType: string;
  paymentReference: string;
  paymentProvider: string;
  db?: AppDatabase;
}) {
  const database = await dbOrDefault(input.db);
  const existingEvent = await database.get<{
    id: string;
    processing_status: string;
  }>(
    "SELECT id, processing_status FROM payment_webhook_events WHERE provider_event_id = ?",
    [input.providerEventId],
  );
  if (existingEvent?.processing_status === "processed") {
    return { duplicate: true, activated: false };
  }

  if (!existingEvent) {
    await database.run(
      `INSERT INTO payment_webhook_events (
        id, provider_event_id, event_type, processing_status, processed_at, created_at
      ) VALUES (?, ?, ?, 'processing', NULL, ?)`,
      [newId(), input.providerEventId, input.eventType, nowIso()],
    );
  }

  const purchase = await database.get<{
    id: string;
    user_id: string;
    package_id: string;
    payment_status: string;
    addon_id: string | null;
  }>(
    `SELECT id, user_id, package_id, payment_status, addon_id
     FROM capacity_purchases WHERE id = ?`,
    [input.purchaseId],
  );

  if (!purchase) {
    await database.run(
      `UPDATE payment_webhook_events
       SET processing_status = 'failed', processed_at = ?
       WHERE provider_event_id = ?`,
      [nowIso(), input.providerEventId],
    );
    throw new Error("Purchase was not found.");
  }

  if (purchase.payment_status === "paid" && purchase.addon_id) {
    await database.run(
      `UPDATE payment_webhook_events
       SET processing_status = 'processed', processed_at = ?
       WHERE provider_event_id = ?`,
      [nowIso(), input.providerEventId],
    );
    return { duplicate: true, activated: false };
  }

  if (!isCapacityPackage(purchase.package_id)) {
    throw new Error("Invalid package.");
  }

  const selected = CAPACITY_PACKAGES[purchase.package_id];
  const snapshot = await getTeacherCapacity(purchase.user_id, database);
  const now = nowIso();
  const periodEnd =
    Date.parse(snapshot.billingPeriodEnd) > Date.parse(now)
      ? snapshot.billingPeriodEnd
      : new Date(Date.parse(now) + 30 * 24 * 60 * 60 * 1000).toISOString();
  const itemId = newId();
  const addonId = newId();

  await database.run(
    `INSERT INTO subscription_items (
      id, subscription_id, user_id, item_type, package_size, unit_price, quantity,
      status, billing_period_start, billing_period_end, created_at, updated_at
    ) VALUES (?, ?, ?, 'capacity_addon', ?, ?, 1, 'active', ?, ?, ?, ?)`,
    [
      itemId,
      purchase.user_id,
      purchase.user_id,
      selected.slots,
      selected.pricePhp,
      snapshot.billingPeriodStart,
      periodEnd,
      now,
      now,
    ],
  );
  await database.run(
    `INSERT INTO capacity_addons (
      id, user_id, subscription_item_id, package_id, package_size, monthly_price,
      status, purchased_at, effective_at, renewal_date, cancellation_requested_at,
      expires_at, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, 'active', ?, ?, ?, NULL, ?, ?, ?)`,
    [
      addonId,
      purchase.user_id,
      itemId,
      selected.id,
      selected.slots,
      selected.pricePhp,
      now,
      now,
      periodEnd,
      periodEnd,
      now,
      now,
    ],
  );
  await database.run(
    `UPDATE capacity_purchases
     SET payment_status = 'paid', payment_reference = ?, payment_provider = ?,
         addon_id = ?, updated_at = ?
     WHERE id = ?`,
    [input.paymentReference, input.paymentProvider, addonId, now, purchase.id],
  );
  await database.run(
    `UPDATE payment_webhook_events
     SET processing_status = 'processed', processed_at = ?
     WHERE provider_event_id = ?`,
    [now, input.providerEventId],
  );
  await insertUniqueNotification(database, purchase.user_id, {
    key: `capacity-purchase-${purchase.id}`,
    title: "Student capacity upgraded",
    body: "Your student capacity has been successfully upgraded!",
  });

  return { duplicate: false, activated: true, addonId };
}

function isCapacityPackage(value: string): value is CapacityPackageId {
  return value in CAPACITY_PACKAGES;
}

export async function cancelCapacityAddon(
  userId: string,
  addonId: string,
  db?: AppDatabase,
) {
  const database = await dbOrDefault(db);
  const addon = await database.get<CapacityAddonRecord>(
    `SELECT id, user_id, subscription_item_id, package_id, package_size, monthly_price,
            status, purchased_at, effective_at, renewal_date, cancellation_requested_at,
            expires_at, created_at, updated_at
     FROM capacity_addons WHERE id = ? AND user_id = ?`,
    [addonId, userId],
  );
  if (!addon) {
    throw new Error("Add-on was not found.");
  }
  if (addon.status !== "active") {
    throw new Error("Only an active add-on can be cancelled.");
  }

  const now = nowIso();
  const expiresAt = addon.renewal_date ?? addon.expires_at ?? now;
  await database.run(
    `UPDATE capacity_addons
     SET status = 'cancellation_scheduled', cancellation_requested_at = ?,
         expires_at = ?, updated_at = ?
     WHERE id = ? AND user_id = ?`,
    [now, expiresAt, now, addonId, userId],
  );
  await insertUniqueNotification(database, userId, {
    key: `addon-cancel-${addonId}`,
    title: "Add-on cancellation scheduled",
    body: "This capacity package stays active until the end of the paid billing period. Student records will not be deleted.",
  });
}

export async function getPurchaseForTeacher(
  userId: string,
  purchaseId: string,
  db?: AppDatabase,
) {
  const database = await dbOrDefault(db);
  return database.get<CapacityPurchaseRecord>(
    `SELECT id, user_id, package_id, payment_reference, payment_provider, amount,
            currency, payment_status, proration_amount, created_at
     FROM capacity_purchases WHERE id = ? AND user_id = ?`,
    [purchaseId, userId],
  );
}

export async function insertStudentWithinCapacity(
  input: {
    userId: string;
    studentId: string;
    studentCode: string;
    fullName: string;
    gender: string | null;
    birthday: string | null;
    guardianName: string | null;
    guardianContact: string | null;
    contact: string | null;
    notes: string | null;
    gradeLevel: string | null;
    section: string | null;
    age: number | null;
    enrollmentDate: string;
  },
  db?: AppDatabase,
) {
  const database = await dbOrDefault(db);
  const snapshot = await getTeacherCapacity(input.userId, database);
  const inserted = await database.get<{ id: string }>(
    `INSERT INTO students (
      id, user_id, student_code, full_name, gender, birthday,
      guardian_name, guardian_contact, contact, notes, grade_level,
      section, age, enrollment_date, created_at
    )
    SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
    WHERE (
      SELECT COUNT(*) FROM students WHERE user_id = ? AND archived = 0
    ) < ?
    RETURNING id`,
    [
      input.studentId,
      input.userId,
      input.studentCode,
      input.fullName,
      input.gender,
      input.birthday,
      input.guardianName,
      input.guardianContact,
      input.contact,
      input.notes,
      input.gradeLevel,
      input.section,
      input.age,
      input.enrollmentDate,
      nowIso(),
      input.userId,
      snapshot.totalCapacity,
    ],
  );

  if (!inserted) {
    throw new Error(CAPACITY_FULL_MESSAGE);
  }

  await notifyCapacityThresholds(input.userId, database);
  return inserted.id;
}

export { CAPACITY_FULL_MESSAGE };
