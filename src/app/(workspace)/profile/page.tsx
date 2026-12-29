import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  removeProfilePhotoAction,
  updateProfilePhotoAction,
} from "@/app/actions/auth";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { PhotoUploader } from "@/components/workspace/photo-uploader";
import { ProfileForm } from "@/components/workspace/profile-form";
import { requireUser } from "@/lib/auth/session";
import { teacherPhotoUrl } from "@/lib/photos/urls";

export const metadata: Metadata = { title: "My Profile" };

export default function ProfilePage() {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Loading profile...</p>}>
      <ProfileContent />
    </Suspense>
  );
}

async function ProfileContent() {
  const user = await requireUser();
  const created = new Date(user.createdAt).toLocaleDateString();

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Account"
        title="My Profile"
        description="Keep your teacher information, photo, and account details in one place."
      />
      <section className="maestro-card grid gap-5 p-5 md:grid-cols-[auto_1fr]">
        <PhotoUploader
          name={user.fullName}
          currentUrl={teacherPhotoUrl(user.photoPath)}
          action={updateProfilePhotoAction}
        />
        {user.photoPath ? (
          <form action={removeProfilePhotoAction} className="md:col-start-2">
            <Button type="submit" variant="outline">
              Remove photo
            </Button>
          </form>
        ) : null}
      </section>
      <section className="maestro-card grid gap-4 p-5 md:grid-cols-2">
        <Info label="Account email" value={user.email} />
        <Info label="Teacher ID" value={user.teacherCode} />
        <Info label="Account creation date" value={created} />
        <Info
          label="Subscription status"
          value={`${user.plan} · ${user.subscriptionStatus}`}
        />
        <div className="md:col-span-2">
          <Link href="/settings" className="text-sm font-medium text-navy underline">
            Open account settings
          </Link>
        </div>
      </section>
      <section className="maestro-card p-5">
        <h2 className="mb-4 text-lg font-semibold text-navy">Personal information</h2>
        <ProfileForm user={user} />
      </section>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 font-medium text-navy">{value}</p>
    </div>
  );
}
