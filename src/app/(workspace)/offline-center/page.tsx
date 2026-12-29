import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { requireUser } from "@/lib/auth/session";
import { localDataCounts } from "@/lib/database/queries";

export const metadata: Metadata = { title: "Offline and Sync Center" };

export default function OfflineCenterPage() {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Loading local status...</p>}>
      <OfflineContent />
    </Suspense>
  );
}

async function OfflineContent() {
  const user = await requireUser();
  const counts = await localDataCounts(user.id);

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Storage"
        title="Offline and Sync Center"
        description="This workspace currently saves to the local Maestro database on this computer. Cloud sync is not connected yet, so there is no pending cloud queue."
      />
      <section className="maestro-card p-5">
        <h2 className="text-lg font-semibold text-navy">Saved records</h2>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {Object.entries(counts).map(([label, value]) => (
            <li key={label} className="flex justify-between rounded-xl bg-secondary px-3 py-2">
              <span className="capitalize">{label}</span>
              <span className="font-medium text-navy">{value}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
