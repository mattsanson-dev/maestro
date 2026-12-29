"use client";

import { useActionState, type ReactNode } from "react";
import type { WorkspaceState } from "@/app/actions/workspace";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/shared/form-fields";

const initial: WorkspaceState = {};

export function ActionForm({
  action,
  children,
  submitLabel,
  className,
}: {
  action: (
    state: WorkspaceState,
    formData: FormData,
  ) => Promise<WorkspaceState>;
  children: ReactNode;
  submitLabel: string;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState(action, initial);

  return (
    <form action={formAction} className={className ?? "grid gap-4"}>
      <FormMessage error={state.error} success={state.success} />
      {children}
      <Button type="submit" variant="mint" disabled={pending}>
        {pending ? "Saving..." : submitLabel}
      </Button>
    </form>
  );
}
