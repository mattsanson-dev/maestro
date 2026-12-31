import { applyVerifiedCapacityPayment } from "@/lib/billing/student-capacity-service";
import { verifyWebhookSignature } from "@/lib/payments/provider";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature =
    request.headers.get("x-maestro-signature") ??
    request.headers.get("x-payment-signature");

  if (!verifyWebhookSignature(rawBody, signature)) {
    return Response.json({ error: "Invalid webhook signature." }, { status: 401 });
  }

  let payload: {
    id?: string;
    type?: string;
    purchaseId?: string;
    paymentReference?: string;
    status?: string;
  };
  try {
    payload = JSON.parse(rawBody) as typeof payload;
  } catch {
    return Response.json({ error: "Invalid webhook payload." }, { status: 400 });
  }

  if (!payload.id || !payload.purchaseId) {
    return Response.json({ error: "Missing payment event details." }, { status: 400 });
  }

  if (payload.status !== "paid") {
    return Response.json({ ok: true, ignored: true });
  }

  try {
    const result = await applyVerifiedCapacityPayment({
      purchaseId: payload.purchaseId,
      providerEventId: payload.id,
      eventType: payload.type ?? "payment.paid",
      paymentReference: payload.paymentReference ?? payload.id,
      paymentProvider: process.env.PAYMENT_PROVIDER ?? "provider",
    });
    return Response.json({ ok: true, duplicate: result.duplicate });
  } catch {
    return Response.json(
      { error: "Payment verification could not be completed." },
      { status: 500 },
    );
  }
}
