"use client";

import Link from "next/link";
import { useActionState } from "react";
import {
  loginAction,
  registerAction,
  requestPasswordResetAction,
  resetPasswordAction,
  type ActionState,
} from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initial: ActionState = {};

function AuthMessage({ state }: { state: ActionState }) {
  if (!state.error && !state.success) {
    return null;
  }

  return (
    <div
      className={
        state.error
          ? "rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-100"
          : "rounded-xl border border-mint/30 bg-mint/10 px-3 py-2 text-sm text-mint"
      }
      role={state.error ? "alert" : "status"}
    >
      <p>{state.error ?? state.success}</p>
      {state.verifyUrl ? (
        <Link href={state.verifyUrl} className="mt-2 inline-block underline">
          Verify this account
        </Link>
      ) : null}
      {state.resetUrl ? (
        <Link href={state.resetUrl} className="mt-2 inline-block underline">
          Reset password
        </Link>
      ) : null}
    </div>
  );
}

function AuthField({
  label,
  name,
  type = "text",
  autoComplete,
}: {
  label: string;
  name: string;
  type?: string;
  autoComplete?: string;
}) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={name} className="text-white">
        {label}
      </Label>
      <Input
        id={name}
        name={name}
        type={type}
        required
        autoComplete={autoComplete}
        className="h-11 border-white/15 bg-white/5 text-white"
      />
    </div>
  );
}

export function RegisterForm() {
  const [state, action, pending] = useActionState(registerAction, initial);

  return (
    <form action={action} className="mt-8 grid gap-4">
      <AuthMessage state={state} />
      <AuthField label="Full name" name="fullName" autoComplete="name" />
      <AuthField label="Email" name="email" type="email" autoComplete="email" />
      <AuthField
        label="Password"
        name="password"
        type="password"
        autoComplete="new-password"
      />
      <Button type="submit" variant="mint" size="lg" disabled={pending}>
        {pending ? "Creating account..." : "Create account"}
      </Button>
      <p className="text-sm text-white/70">
        Already have an account?{" "}
        <Link href="/login" className="text-mint underline">
          Log in
        </Link>
      </p>
    </form>
  );
}

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(loginAction, initial);

  return (
    <form action={action} className="mt-8 grid gap-4">
      <AuthMessage state={state} />
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <AuthField label="Email" name="email" type="text" autoComplete="username" />
      <AuthField
        label="Password"
        name="password"
        type="password"
        autoComplete="current-password"
      />
      <Button type="submit" variant="mint" size="lg" disabled={pending}>
        {pending ? "Signing in..." : "Log in"}
      </Button>
      <p className="text-sm text-white/70">
        <Link href="/forgot-password" className="text-mint underline">
          Forgot password
        </Link>
        {" · "}
        <Link href="/register" className="text-mint underline">
          Start free trial
        </Link>
      </p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(
    requestPasswordResetAction,
    initial,
  );

  return (
    <form action={action} className="mt-8 grid gap-4">
      <AuthMessage state={state} />
      <AuthField label="Email" name="email" type="email" autoComplete="email" />
      <Button type="submit" variant="mint" size="lg" disabled={pending}>
        {pending ? "Preparing link..." : "Send reset link"}
      </Button>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(resetPasswordAction, initial);

  return (
    <form action={action} className="mt-8 grid gap-4">
      <AuthMessage state={state} />
      <input type="hidden" name="token" value={token} />
      <AuthField
        label="New password"
        name="password"
        type="password"
        autoComplete="new-password"
      />
      <Button type="submit" variant="mint" size="lg" disabled={pending}>
        {pending ? "Saving..." : "Update password"}
      </Button>
      {state.success ? (
        <Link href="/login" className="text-sm text-mint underline">
          Log in
        </Link>
      ) : null}
    </form>
  );
}
