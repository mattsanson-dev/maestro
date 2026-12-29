import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { RegisterForm } from "@/components/auth/auth-forms";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Sign up",
};

export default function RegisterPage() {
  return (
    <section className="maestro-panel maestro-glow w-full max-w-lg p-8">
      <p className="maestro-kicker">14-day free trial</p>
      <h1 className="mt-4 text-3xl font-semibold text-white">
        Sign up
      </h1>
      <p className="mt-3 text-base leading-7 text-white/70">
        One teacher, one workspace, one subscription. After you verify your
        email, the 14-day free trial starts.
      </p>
      <Suspense fallback={<p className="mt-8 text-sm text-white/70">Loading...</p>}>
        <RegisterFormGate />
      </Suspense>
    </section>
  );
}

async function RegisterFormGate() {
  const user = await getCurrentUser();
  if (user) {
    redirect("/dashboard");
  }

  return <RegisterForm />;
}
