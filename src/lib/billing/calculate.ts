import {
  BASE_MONTHLY_PRICE_PHP,
  BASE_STUDENT_CAPACITY,
  CAPACITY_PACKAGES,
  type CapacityPackageId,
} from "@/lib/billing/catalog";

export type CapacityAddonInput = {
  packageSize: number;
  monthlyPrice: number;
  status: string;
};

const COUNTED_ADDON_STATUSES = new Set(["active", "cancellation_scheduled"]);

export function countedAddonCapacity(addons: CapacityAddonInput[]) {
  return addons
    .filter((addon) => COUNTED_ADDON_STATUSES.has(addon.status))
    .reduce((sum, addon) => sum + addon.packageSize, 0);
}

export function countedAddonMonthlyTotal(addons: CapacityAddonInput[]) {
  return addons
    .filter((addon) => COUNTED_ADDON_STATUSES.has(addon.status))
    .reduce((sum, addon) => sum + addon.monthlyPrice, 0);
}

export function totalStudentCapacity(addons: CapacityAddonInput[]) {
  return BASE_STUDENT_CAPACITY + countedAddonCapacity(addons);
}

export function monthlySubscriptionTotal(addons: CapacityAddonInput[]) {
  return BASE_MONTHLY_PRICE_PHP + countedAddonMonthlyTotal(addons);
}

export function availableStudentSlots(capacity: number, usedSlots: number) {
  return Math.max(0, capacity - usedSlots);
}

export function canEnrollStudent(capacity: number, usedSlots: number) {
  return usedSlots < capacity;
}

export function capacityUsageRatio(capacity: number, usedSlots: number) {
  if (capacity <= 0) {
    return 1;
  }
  return usedSlots / capacity;
}

export function prorateAmount(
  monthlyPrice: number,
  periodStartIso: string,
  periodEndIso: string,
  nowIso: string,
) {
  const start = Date.parse(periodStartIso);
  const end = Date.parse(periodEndIso);
  const now = Date.parse(nowIso);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    return monthlyPrice;
  }
  if (now >= end) {
    return 0;
  }
  if (now <= start) {
    return monthlyPrice;
  }
  return Math.round((monthlyPrice * (end - now)) / (end - start));
}

export function quoteCapacityPurchase(input: {
  packageId: CapacityPackageId;
  currentAddons: CapacityAddonInput[];
  periodStartIso: string;
  periodEndIso: string;
  nowIso: string;
}) {
  const selected = CAPACITY_PACKAGES[input.packageId];
  const currentMonthly = monthlySubscriptionTotal(input.currentAddons);
  const nextAddons = [
    ...input.currentAddons,
    {
      packageSize: selected.slots,
      monthlyPrice: selected.pricePhp,
      status: "active",
    },
  ];

  return {
    packageId: selected.id,
    packageName: selected.name,
    additionalSlots: selected.slots,
    packagePricePhp: selected.pricePhp,
    currentCapacity: totalStudentCapacity(input.currentAddons),
    nextCapacity: totalStudentCapacity(nextAddons),
    currentMonthlyTotalPhp: currentMonthly,
    proratedAmountDueTodayPhp: prorateAmount(
      selected.pricePhp,
      input.periodStartIso,
      input.periodEndIso,
      input.nowIso,
    ),
    nextMonthlyTotalPhp: monthlySubscriptionTotal(nextAddons),
    nextBillingDate: input.periodEndIso,
  };
}
