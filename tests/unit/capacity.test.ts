import { describe, expect, it } from "vitest";
import {
  BASE_MONTHLY_PRICE_PHP,
  BASE_STUDENT_CAPACITY,
  CAPACITY_PACKAGES,
} from "@/lib/billing/catalog";
import {
  canEnrollStudent,
  monthlySubscriptionTotal,
  prorateAmount,
  quoteCapacityPurchase,
  totalStudentCapacity,
} from "@/lib/billing/calculate";

function addon(packageId: keyof typeof CAPACITY_PACKAGES) {
  const selected = CAPACITY_PACKAGES[packageId];
  return {
    packageSize: selected.slots,
    monthlyPrice: selected.pricePhp,
    status: "active",
  };
}

describe("student capacity billing", () => {
  it("gives a new teacher 50 base slots", () => {
    expect(BASE_STUDENT_CAPACITY).toBe(50);
    expect(totalStudentCapacity([])).toBe(50);
    expect(monthlySubscriptionTotal([])).toBe(299);
    expect(BASE_MONTHLY_PRICE_PHP).toBe(299);
  });

  it("adds 25 slots for PHP 398", () => {
    const addons = [addon("plus25")];
    expect(totalStudentCapacity(addons)).toBe(75);
    expect(monthlySubscriptionTotal(addons)).toBe(398);
  });

  it("adds 50 slots for PHP 478", () => {
    const addons = [addon("plus50")];
    expect(totalStudentCapacity(addons)).toBe(100);
    expect(monthlySubscriptionTotal(addons)).toBe(478);
  });

  it("adds 100 slots for PHP 598", () => {
    const addons = [addon("plus100")];
    expect(totalStudentCapacity(addons)).toBe(150);
    expect(monthlySubscriptionTotal(addons)).toBe(598);
  });

  it("combines 25 and 50 slot packages", () => {
    const addons = [addon("plus25"), addon("plus50")];
    expect(totalStudentCapacity(addons)).toBe(125);
    expect(monthlySubscriptionTotal(addons)).toBe(577);
  });

  it("combines all three packages", () => {
    const addons = [addon("plus25"), addon("plus50"), addon("plus100")];
    expect(totalStudentCapacity(addons)).toBe(225);
    expect(monthlySubscriptionTotal(addons)).toBe(876);
  });

  it("allows two identical packages", () => {
    const addons = [addon("plus25"), addon("plus25")];
    expect(totalStudentCapacity(addons)).toBe(100);
    expect(monthlySubscriptionTotal(addons)).toBe(497);
  });

  it("blocks enrollment at the capacity limit", () => {
    expect(canEnrollStudent(50, 49)).toBe(true);
    expect(canEnrollStudent(50, 50)).toBe(false);
  });

  it("prorates from the actual billing period", () => {
    expect(
      prorateAmount(
        99,
        "2026-01-01T00:00:00.000Z",
        "2026-01-31T00:00:00.000Z",
        "2026-01-16T00:00:00.000Z",
      ),
    ).toBe(50);
  });

  it("quotes the next monthly total from server package prices", () => {
    const quote = quoteCapacityPurchase({
      packageId: "plus25",
      currentAddons: [],
      periodStartIso: "2026-01-01T00:00:00.000Z",
      periodEndIso: "2026-01-31T00:00:00.000Z",
      nowIso: "2026-01-16T00:00:00.000Z",
    });
    expect(quote.nextCapacity).toBe(75);
    expect(quote.nextMonthlyTotalPhp).toBe(398);
    expect(quote.packagePricePhp).toBe(99);
  });
});
