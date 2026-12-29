import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { logoutAction } from "@/app/actions/auth";
import { updateSettingsAction } from "@/app/actions/workspace";
import { PageHeader } from "@/components/shared/page-header";
import { TextField } from "@/components/shared/form-fields";
import { ActionForm } from "@/components/workspace/action-form";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Loading settings...</p>}>
      <SettingsContent />
    </Suspense>
  );
}

async function SettingsContent() {
  const user = await requireUser();

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Workspace"
        title="Settings"
        description="Adjust workspace preferences for this teacher account."
      />
      <section className="maestro-card grid gap-3 p-5">
        <h2 className="text-lg font-semibold text-navy">Account settings</h2>
        <p className="text-sm text-muted-foreground">
          Signed in as {user.email}. Teacher ID {user.teacherCode}.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href="/profile" className="text-sm font-medium text-navy underline">
            Edit profile
          </Link>
          <Link href="/subscription" className="text-sm font-medium text-navy underline">
            View subscription
          </Link>
        </div>
        <form action={logoutAction}>
          <Button type="submit" variant="outline">
            Sign out
          </Button>
        </form>
      </section>
      <section className="maestro-card p-5">
        <ActionForm action={updateSettingsAction} submitLabel="Save settings">
          <TextField
            label="Timezone"
            name="timezone"
            defaultValue={user.timezone}
            required
          />
        </ActionForm>
      </section>
    </div>
  );
}
