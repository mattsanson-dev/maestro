"use client";

import { useActionState, useState } from "react";
import {
  confirmAddonPurchaseAction,
  quoteAddonPurchaseAction,
  type BillingState,
} from "@/app/actions/billing";
import { Button } from "@/components/ui/button";
import {
  CAPACITY_PACKAGE_LIST,
  formatPhp,
  type CapacityPackageId,
} from "@/lib/billing/catalog";

const initial: BillingState = {};

export function CapacityPurchase({
  trialEndsAt,
}: {
  trialEndsAt: string | null;
}) {
  const [selected, setSelected] = useState<CapacityPackageId | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());
  const [quoteState, quoteAction, quoting] = useActionState(
    quoteAddonPurchaseAction,
    initial,
  );
  const [purchaseState, purchaseAction, purchasing] = useActionState(
    confirmAddonPurchaseAction,
    initial,
  );

  return (
    <section className="maestro-card p-5">
      <h2 className="text-lg font-semibold text-navy">Need more student slots?</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Choose an additional capacity package.
      </p>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        {CAPACITY_PACKAGE_LIST.map((item) => {
          const active = selected === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSelected(item.id);
                setIdempotencyKey(crypto.randomUUID());
              }}
              className={`rounded-2xl border p-4 text-left transition-colors ${
                active
                  ? "border-mint bg-mint/10"
                  : "border-border bg-white hover:border-mint/50"
              }`}
            >
              <p className="text-lg font-semibold text-navy">{item.name}</p>
              <p className="mt-2 text-2xl font-semibold text-navy">
                {formatPhp(item.pricePhp)}
                <span className="text-sm font-normal text-muted-foreground">
                  /month
                </span>
              </p>
            </button>
          );
        })}
      </div>

      {selected ? (
        <form action={quoteAction} className="mt-4">
          <input type="hidden" name="packageId" value={selected} />
          <Button type="submit" variant="outline" disabled={quoting}>
            {quoting ? "Preparing summary..." : "Review purchase"}
          </Button>
        </form>
      ) : null}

      {quoteState.error ? (
        <p className="mt-3 text-sm text-red-700">{quoteState.error}</p>
      ) : null}

      {quoteState.quote && selected ? (
        <div className="mt-5 rounded-2xl bg-secondary p-4">
          <h3 className="font-semibold text-navy">Purchase confirmation</h3>
          <dl className="mt-3 grid gap-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt>Selected package</dt>
              <dd>Additional {quoteState.quote.additionalSlots} students</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt>Monthly package price</dt>
              <dd>{formatPhp(quoteState.quote.packagePricePhp)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt>Current monthly total</dt>
              <dd>{formatPhp(quoteState.quote.currentMonthlyTotalPhp)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt>Prorated amount due today</dt>
              <dd>{formatPhp(quoteState.quote.proratedAmountDueTodayPhp)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt>New recurring monthly total</dt>
              <dd>{formatPhp(quoteState.quote.nextMonthlyTotalPhp)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt>Next billing date</dt>
              <dd>
                {new Intl.DateTimeFormat("en-PH", {
                  dateStyle: "medium",
                  timeStyle: "short",
                  timeZone: "Asia/Manila",
                }).format(new Date(quoteState.quote.nextBillingDate))}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt>Updated capacity</dt>
              <dd>{quoteState.quote.nextCapacity} students</dd>
            </div>
          </dl>
          {trialEndsAt ? (
            <p className="mt-3 text-sm text-muted-foreground">
              Extra slots stay unpaid until checkout is verified. If you buy
              during the trial, recurring add-on billing starts after a verified
              payment. Trial capacity stays 50 until then.
            </p>
          ) : null}
          <form action={purchaseAction} className="mt-4 grid gap-3">
            <input type="hidden" name="packageId" value={selected} />
            <input type="hidden" name="confirmPurchase" value="yes" />
            <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
            <Button type="submit" variant="mint" disabled={purchasing}>
              {purchasing ? "Starting checkout..." : "Confirm purchase"}
            </Button>
          </form>
        </div>
      ) : null}

      {purchaseState.error ? (
        <p className="mt-3 text-sm text-red-700" role="alert">
          {purchaseState.error}
        </p>
      ) : null}
      {purchaseState.success ? (
        <p className="mt-3 text-sm text-navy">{purchaseState.success}</p>
      ) : null}
    </section>
  );
}
