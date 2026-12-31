import type { ReactNode } from "react";
import { Suspense } from "react";
import { SkipLink } from "@/components/layout/skip-link";
import { WorkspaceHeader } from "@/components/layout/workspace-header";
import { WorkspaceMobileNav } from "@/components/layout/workspace-mobile-nav";
import { WorkspaceSidebar } from "@/components/layout/workspace-sidebar";
import { requireUser } from "@/lib/auth/session";
import { dashboardStats } from "@/lib/database/queries";

export default function WorkspaceLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="maestro-grid-light flex min-h-full flex-1 bg-background">
      <SkipLink />
      <Suspense fallback={<div className="hidden w-72 shrink-0 lg:block" />}>
        <WorkspaceSidebar />
      </Suspense>
      <div className="flex min-w-0 flex-1 flex-col">
        <Suspense
          fallback={
            <div className="min-h-16 border-b border-border/80 bg-white/80" />
          }
        >
          <WorkspaceChrome>{children}</WorkspaceChrome>
        </Suspense>
      </div>
      <Suspense fallback={null}>
        <WorkspaceMobileNav />
      </Suspense>
    </div>
  );
}

async function WorkspaceChrome({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const stats = await dashboardStats(user.id);

  return (
    <>
      <WorkspaceHeader user={user} unreadCount={stats.unreadNotifications} />
      <main
        id="main-content"
        className="flex-1 px-4 py-6 pb-28 sm:px-6 lg:px-8 lg:pb-8"
      >
        <div className="mx-auto w-full max-w-6xl">
          {user.subscriptionStatus === "expired" ? (
            <p className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-navy">
              Your trial has ended. You can still view your records. Renew from
              Subscription & Student Capacity to edit again.
            </p>
          ) : null}
          {children}
        </div>
      </main>
    </>
  );
}
