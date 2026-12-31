import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { cancelAddonAction } from "@/app/actions/billing";
import { PageHeader } from "@/components/shared/page-header";
import { Button, buttonVariants } from "@/components/ui/button";
import { CapacityPurchase } from "@/components/workspace/capacity-purchase";
import { requireUser } from "@/lib/auth/session";
import {
  CAPACITY_FULL_MESSAGE,
  formatPhp,
} from "@/lib/billing/catalog";
import {
  getTeacherCapacity,
  notifyCapacityThresholds,
} from "@/lib/billing/student-capacity-service";
import { paymentProviderStatus } from "@/lib/payments/provider";
import { cn } from "@/lib/utils";

function formatWhen(value: string | null) {
  if (!value) {
    return "None";
  }
  return new Intl.DateTimeFormat("en-PH", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Manila",
  }).format(new Date(value));
}

export const metadata: Metadata = { title: "Subscription & Student Capacity" };

export default function SubscriptionPage({
  searchParams,
}: {
  searchParams: Promise<{ purchase?: string }>;
}) {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Loading subscription...</p>}>
      <SubscriptionContent searchParams={searchParams} />
    </Suspense>
  );
}

async function SubscriptionContent({
  searchParams,
}: {
  searchParams: Promise<{ purchase?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  await notifyCapacityThresholds(user.id);
  const capacity = await getTeacherCapacity(user.id);
  const payments = paymentProviderStatus();
  const usagePercent = Math.min(100, Math.round(capacity.usageRatio * 100));
  const activeAddons = capacity.addons.filter(
    (addon) =>
      addon.status === "active" || addon.status === "cancellation_scheduled",
  );

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Billing"
        title="Subscription & Student Capacity"
        description="Review your plan, student slots, and add-on packages. Capacity changes only after a verified payment."
      />

      {params.purchase === "success" ? (
        <p className="rounded-xl border border-mint/40 bg-mint/10 px-4 py-3 text-sm text-navy">
          Checkout returned, but capacity stays unchanged until the payment is
          verified on the server.
        </p>
      ) : null}

      <section className="maestro-card p-5">
        <h2 className="text-lg font-semibold text-navy">Current subscription</h2>
        <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground">Subscription plan</dt>
            <dd className="font-medium text-navy">
              {capacity.plan === "trial" ? "14-Day Free Trial" : "Teacher"}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Monthly base price</dt>
            <dd className="font-medium text-navy">
              {formatPhp(capacity.baseMonthlyPricePhp)}/month
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Subscription status</dt>
            <dd className="font-medium text-navy">{capacity.status}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Trial status</dt>
            <dd className="font-medium text-navy">
              {capacity.status === "trialing" ? "Active" : "Not in trial"}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Trial expiration date</dt>
            <dd className="font-medium text-navy">
              {formatWhen(capacity.trialEndsAt)}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Next billing date</dt>
            <dd className="font-medium text-navy">
              {capacity.nextBillingDate
                ? formatWhen(capacity.nextBillingDate)
                : "Not scheduled"}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Payment status</dt>
            <dd className="font-medium text-navy">{capacity.paymentStatus}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Monthly total</dt>
            <dd className="font-medium text-navy">
              {formatPhp(capacity.monthlyTotalPhp)}/month
            </dd>
          </div>
        </dl>
        {!payments.configured ? (
          <p className="mt-4 text-sm text-muted-foreground">
            Payment checkout is not connected yet, so no payment is marked
            successful here.
          </p>
        ) : null}
      </section>

      <section className="maestro-card p-5" id="capacity">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-navy">
              Current Student Capacity
            </h2>
            <p className="mt-2 text-3xl font-semibold text-navy">
              {capacity.usedSlots} / {capacity.totalCapacity} Students
            </p>
          </div>
          <Link
            href="#packages"
            className={cn(buttonVariants({ variant: "mint" }))}
          >
            Get More Student Slots
          </Link>
        </div>
        <div className="mt-4 h-3 overflow-hidden rounded-full bg-secondary">
          <div
            className="h-full rounded-full bg-mint transition-all"
            style={{ width: `${usagePercent}%` }}
          />
        </div>
        <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
          <div>Total capacity: {capacity.totalCapacity}</div>
          <div>Active student enrollments: {capacity.activeStudents}</div>
          <div>Pending enrollments: {capacity.pendingStudents}</div>
          <div>Available slots: {capacity.availableSlots}</div>
          <div>Additional capacity purchased: {capacity.addonCapacity}</div>
        </dl>
        {capacity.atLimit ? (
          <p className="mt-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-navy">
            {CAPACITY_FULL_MESSAGE}
          </p>
        ) : capacity.atEightyPercent ? (
          <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-navy">
            You are using {capacity.usedSlots} of {capacity.totalCapacity} student
            slots. Add more slots if you expect more enrollments.
          </p>
        ) : null}
        {capacity.overCapacity ? (
          <p className="mt-3 text-sm text-navy">
            Existing student records are kept. New enrollments stay paused until
            capacity is increased.
          </p>
        ) : null}
      </section>

      <div id="packages">
        <CapacityPurchase trialEndsAt={capacity.trialEndsAt} />
      </div>

      <section className="maestro-card p-5">
        <h2 className="text-lg font-semibold text-navy">Current add-ons</h2>
        {activeAddons.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">
            No additional capacity packages are active.
          </p>
        ) : (
          <ul className="mt-4 grid gap-3">
            {activeAddons.map((addon) => (
              <li
                key={addon.id}
                className="rounded-xl bg-secondary p-4 text-sm"
              >
                <p className="font-medium text-navy">
                  {addon.package_id} · +{addon.package_size} students
                </p>
                <p>{formatPhp(addon.monthly_price)}/month</p>
                <p>Purchase date: {addon.purchased_at ?? "Pending"}</p>
                <p>Renewal date: {addon.renewal_date ?? "Not scheduled"}</p>
                <p>Status: {addon.status}</p>
                {addon.status === "active" ? (
                  <form action={cancelAddonAction.bind(null, addon.id)} className="mt-3">
                    <Button type="submit" variant="outline" size="sm">
                      Request cancellation
                    </Button>
                  </form>
                ) : (
                  <p className="mt-2">Cancellation scheduled for the end of the paid period.</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="maestro-card p-5">
        <h2 className="text-lg font-semibold text-navy">Purchase history</h2>
        {capacity.purchases.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">
            No capacity purchases yet.
          </p>
        ) : (
          <ul className="mt-4 grid gap-3">
            {capacity.purchases.map((purchase) => (
              <li key={purchase.id} className="rounded-xl bg-secondary p-4 text-sm">
                <p className="font-medium text-navy">{purchase.package_id}</p>
                <p>
                  {formatPhp(purchase.amount)} · {purchase.payment_status}
                </p>
                <p>{formatWhen(purchase.created_at)}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
