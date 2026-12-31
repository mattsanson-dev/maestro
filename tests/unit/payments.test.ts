import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  createCheckout,
  paymentProviderStatus,
  verifyWebhookSignature,
} from "@/lib/payments/provider";

describe("payment provider", () => {
  it("does not report a configured provider without credentials", () => {
    expect(paymentProviderStatus().configured).toBe(false);
  });

  it("does not start checkout or invent a successful payment", async () => {
    const result = await createCheckout({
      purchaseId: "purchase-1",
      amountPhp: 99,
      description: "Capacity",
      successUrl: "/subscription",
      cancelUrl: "/subscription",
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.message).toContain("Capacity was not changed");
    }
  });

  it("rejects webhook events without a valid signature", () => {
    expect(verifyWebhookSignature("{}", "abc")).toBe(false);
  });

  it("accepts a webhook only when the signature matches", () => {
    process.env.PAYMENT_WEBHOOK_SECRET = "test-secret";
    const body = '{"id":"evt-1"}';
    const signature = createHmac("sha256", "test-secret").update(body).digest("hex");
    expect(verifyWebhookSignature(body, signature)).toBe(true);
    delete process.env.PAYMENT_WEBHOOK_SECRET;
  });
});
