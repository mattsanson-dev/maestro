import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/auth-forms";

export const metadata: Metadata = {
  title: "Log in",
};

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  return (
    <section className="maestro-panel maestro-glow w-full max-w-lg p-8">
      <p className="maestro-kicker">Account</p>
      <h1 className="mt-4 text-3xl font-semibold text-white">Log in</h1>
      <p className="mt-3 text-base leading-7 text-white/70">
        Sign in to your teacher workspace. Your classes, attendance, and grades
        stay private to this account.
      </p>
      <Suspense fallback={<p className="mt-8 text-sm text-white/70">Loading...</p>}>
        <LoginFormWithNext searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

async function LoginFormWithNext({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  return <LoginForm next={params.next} />;
}
