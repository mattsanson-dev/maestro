import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { verifyEmailAction } from "@/app/actions/auth";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Verify email",
};

async function verifyFormAction(formData: FormData) {
  "use server";
  await verifyEmailAction(String(formData.get("token") ?? ""));
}

export default function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <section className="maestro-panel maestro-glow w-full max-w-lg p-8">
          <p className="text-white/70">Loading...</p>
        </section>
      }
    >
      <VerifyEmailContent searchParams={searchParams} />
    </Suspense>
  );
}

async function VerifyEmailContent({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;

  if (!token) {
    return (
      <section className="maestro-panel maestro-glow w-full max-w-lg p-8">
        <p className="maestro-kicker">Account</p>
        <h1 className="mt-4 text-3xl font-semibold text-white">
          Verification link missing
        </h1>
        <p className="mt-3 text-base leading-7 text-white/70">
          Open the verification link from registration to activate your trial.
        </p>
        <Link
          href="/register"
          className={cn(buttonVariants({ variant: "mint", size: "lg" }), "mt-8")}
        >
          Back to registration
        </Link>
      </section>
    );
  }

  return (
    <section className="maestro-panel maestro-glow w-full max-w-lg p-8">
      <p className="maestro-kicker">Account</p>
      <h1 className="mt-4 text-3xl font-semibold text-white">Verify your email</h1>
      <p className="mt-3 text-base leading-7 text-white/70">
        Confirm this account to start the 14-day free trial and open your
        classroom.
      </p>
      <form action={verifyFormAction} className="mt-8">
        <input type="hidden" name="token" value={token} />
        <Button type="submit" variant="mint" size="lg">
          Verify email and start trial
        </Button>
      </form>
    </section>
  );
}
