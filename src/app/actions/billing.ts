"use server";

import { revalidatePath } from "next/cache";
import { canEdit, requireUser } from "@/lib/auth/session";
import { isCapacityPackageId } from "@/lib/billing/catalog";
import {
  cancelCapacityAddon,
  createPendingCapacityPurchase,
  markPurchaseFailed,
  quoteAddonPurchase,
} from "@/lib/billing/student-capacity-service";
import { createCheckout } from "@/lib/payments/provider";
import { newId } from "@/lib/database/client";

export type BillingState = {
  error?: string;
  success?: string;
  quote?: {
    packageName: string;
    additionalSlots: number;
    packagePricePhp: number;
    currentMonthlyTotalPhp: number;
    proratedAmountDueTodayPhp: number;
    nextMonthlyTotalPhp: number;
    nextBillingDate: string;
    nextCapacity: number;
  };
};

export async function quoteAddonPurchaseAction(
  _prev: BillingState,
  formData: FormData,
): Promise<BillingState> {
  const user = await requireUser();
  const packageId = String(formData.get("packageId") ?? "");
  if (!isCapacityPackageId(packageId)) {
    return { error: "Choose a valid capacity package." };
  }

  const quote = await quoteAddonPurchase(user.id, packageId);
  return {
    quote: {
      packageName: quote.packageName,
      additionalSlots: quote.additionalSlots,
      packagePricePhp: quote.packagePricePhp,
      currentMonthlyTotalPhp: quote.currentMonthlyTotalPhp,
      proratedAmountDueTodayPhp: quote.proratedAmountDueTodayPhp,
      nextMonthlyTotalPhp: quote.nextMonthlyTotalPhp,
      nextBillingDate: quote.nextBillingDate,
      nextCapacity: quote.nextCapacity,
    },
  };
}

export async function confirmAddonPurchaseAction(
  _prev: BillingState,
  formData: FormData,
): Promise<BillingState> {
  const user = await requireUser();
  if (!canEdit(user)) {
    return { error: "Your subscription is expired. Renew to buy more slots." };
  }

  const packageId = String(formData.get("packageId") ?? "");
  if (!isCapacityPackageId(packageId)) {
    return { error: "Choose a valid capacity package." };
  }

  const confirmed = String(formData.get("confirmPurchase") ?? "") === "yes";
  if (!confirmed) {
    return { error: "Confirm the purchase before checkout." };
  }

  const idempotencyKey =
    String(formData.get("idempotencyKey") ?? "").trim() || newId();
  const purchase = await createPendingCapacityPurchase({
    userId: user.id,
    packageId,
    idempotencyKey,
  });
  const quote = await quoteAddonPurchase(user.id, packageId);
  const checkout = await createCheckout({
    purchaseId: purchase.id,
    amountPhp: quote.proratedAmountDueTodayPhp,
    description: `MAESTRO.ONLINE ${quote.packageName}`,
    successUrl: "/subscription?purchase=success",
    cancelUrl: "/subscription?purchase=cancelled",
  });

  if (!checkout.ok) {
    await markPurchaseFailed(
      purchase.id,
      user.id,
      checkout.reason === "unavailable" ? "unavailable" : "failed",
    );
    revalidatePath("/subscription");
    return { error: checkout.message };
  }

  return { error: "Checkout could not be started. Capacity was not changed." };
}

export async function cancelAddonAction(addonId: string) {
  const user = await requireUser();
  if (!canEdit(user)) {
    throw new Error("Your subscription is expired. Renew to manage add-ons.");
  }
  await cancelCapacityAddon(user.id, addonId);
  revalidatePath("/subscription");
  revalidatePath("/notifications");
}
