import type { Metadata } from "next";
import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/auth/auth-forms";

export const metadata: Metadata = {
  title: "Reset password",
};

export default function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  return (
    <section className="maestro-panel maestro-glow w-full max-w-lg p-8">
      <p className="maestro-kicker">Account</p>
      <h1 className="mt-4 text-3xl font-semibold text-white">Reset password</h1>
      <p className="mt-3 text-base leading-7 text-white/70">
        Choose a new password with at least 8 characters.
      </p>
      <Suspense fallback={<p className="mt-6 text-sm text-white/70">Loading...</p>}>
        <ResetPasswordContent searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

async function ResetPasswordContent({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  if (!token) {
    return (
      <p className="mt-6 text-sm text-white/70">
        Open the reset link from the forgot-password page.
      </p>
    );
  }
  return <ResetPasswordForm token={token} />;
}
