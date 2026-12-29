import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/auth/auth-forms";

export const metadata: Metadata = {
  title: "Forgot password",
};

export default function ForgotPasswordPage() {
  return (
    <section className="maestro-panel maestro-glow w-full max-w-lg p-8">
      <p className="maestro-kicker">Account</p>
      <h1 className="mt-4 text-3xl font-semibold text-white">Forgot password</h1>
      <p className="mt-3 text-base leading-7 text-white/70">
        Email sending is not configured yet. If the account exists, a local reset
        link will appear here.
      </p>
      <ForgotPasswordForm />
    </section>
  );
}
