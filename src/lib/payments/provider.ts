import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

export type CheckoutRequest = {
  purchaseId: string;
  amountPhp: number;
  description: string;
  successUrl: string;
  cancelUrl: string;
};

export type CheckoutResult =
  | { ok: true; checkoutUrl: string; reference: string }
  | { ok: false; reason: "unavailable" | "failed"; message: string };

export function paymentProviderStatus() {
  const provider = process.env.PAYMENT_PROVIDER?.trim() ?? "";
  const secret = process.env.PAYMENT_SECRET_KEY?.trim() ?? "";
  const webhookSecret = process.env.PAYMENT_WEBHOOK_SECRET?.trim() ?? "";
  return {
    configured: Boolean(provider && secret && webhookSecret),
    provider: provider || null,
  };
}

export async function createCheckout(
  request: CheckoutRequest,
): Promise<CheckoutResult> {
  const status = paymentProviderStatus();
  if (!request.purchaseId || request.amountPhp < 0) {
    return {
      ok: false,
      reason: "failed",
      message: "Checkout could not be started. Capacity was not changed.",
    };
  }
  if (!status.configured) {
    return {
      ok: false,
      reason: "unavailable",
      message:
        "Payment checkout is not connected yet. Capacity was not changed.",
    };
  }

  return {
    ok: false,
    reason: "unavailable",
    message:
      "A payment provider key is present, but live checkout is not enabled until the provider integration is completed and tested. Capacity was not changed.",
  };
}

export function verifyWebhookSignature(rawBody: string, signature: string | null) {
  const secret = process.env.PAYMENT_WEBHOOK_SECRET?.trim() ?? "";
  if (!secret || !signature) {
    return false;
  }

  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  const actual = signature.replace(/^sha256=/, "");
  const expectedBuffer = Buffer.from(expected, "hex");
  const actualBuffer = Buffer.from(actual, "hex");
  return (
    expectedBuffer.length === actualBuffer.length &&
    timingSafeEqual(expectedBuffer, actualBuffer)
  );
}
