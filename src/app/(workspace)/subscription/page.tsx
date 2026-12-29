import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { requireUser } from "@/lib/auth/session";
import { SUBSCRIPTION_PLANS } from "@/lib/brand";

export const metadata: Metadata = { title: "Subscription" };

export default function SubscriptionPage() {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Loading subscription...</p>}>
      <SubscriptionContent />
    </Suspense>
  );
}

async function SubscriptionContent() {
  const user = await requireUser();

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Billing"
        title="Subscription"
        description="Your current plan and trial status. Payment checkout is not connected yet, so no payment is marked successful here."
      />
      <section className="maestro-card p-5">
        <p className="text-sm text-muted-foreground">Current plan</p>
        <p className="mt-1 text-2xl font-semibold text-navy">
          {user.plan === "trial" ? "14-Day Free Trial" : user.plan}
        </p>
        <p className="mt-2 text-sm">Status: {user.subscriptionStatus}</p>
        {user.trialEndsAt ? (
          <p className="text-sm text-muted-foreground">
            Trial ends: {new Date(user.trialEndsAt).toLocaleString()}
          </p>
        ) : null}
      </section>
      <div className="grid gap-4 md:grid-cols-2">
        {[SUBSCRIPTION_PLANS.basic, SUBSCRIPTION_PLANS.plus].map((plan) => (
          <section key={plan.id} className="maestro-card p-5">
            <h2 className="text-lg font-semibold text-navy">{plan.name}</h2>
            <p className="mt-2 text-3xl font-semibold text-navy">
              PHP {plan.pricePhp}
              <span className="text-base font-normal text-muted-foreground">
                /{plan.period}
              </span>
            </p>
            <p className="mt-3 text-sm text-muted-foreground">
              Checkout will be available after a payment provider is connected.
            </p>
          </section>
        ))}
      </div>
    </div>
  );
}
