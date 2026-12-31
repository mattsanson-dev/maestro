import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { buttonVariants } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/session";
import { getTeacherCapacity } from "@/lib/billing/student-capacity-service";
import {
  dashboardStats,
  listEvents,
  listLessons,
  listNotifications,
} from "@/lib/database/queries";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default function DashboardPage() {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Loading dashboard...</p>}>
      <DashboardContent />
    </Suspense>
  );
}

async function DashboardContent() {
  const user = await requireUser();
  const stats = await dashboardStats(user.id);
  const capacity = await getTeacherCapacity(user.id);
  const events = (await listEvents(user.id)).slice(0, 5);
  const lessons = (await listLessons(user.id)).slice(0, 5);
  const notifications = (await listNotifications(user.id)).slice(0, 4);

  return (
    <div className="grid gap-6">
      <PageHeader
        className="maestro-welcome"
        eyebrow="Today"
        title={`Welcome, Teacher ${user.displayName}!`}
        description="Your live classroom counts, upcoming lessons, and reminders."
        actions={
          <Link href="/classroom" className={cn(buttonVariants({ variant: "mint" }))}>
            Open classroom
          </Link>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Students"
          value={`${capacity.usedSlots} / ${capacity.totalCapacity}`}
          href="/classroom"
        />
        <StatCard label="Subjects" value={stats.subjects} href="/classroom" />
        <StatCard label="Classes" value={stats.classes} href="/classroom" />
        <StatCard
          label="Open assessments"
          value={stats.pendingAssessments}
          href="/assessments"
        />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="maestro-card p-5">
          <h2 className="text-lg font-semibold text-navy">Upcoming events</h2>
          <ItemList
            empty="No calendar events yet."
            items={events.map((event) => ({
              title: event.title,
              detail: event.starts_at,
            }))}
          />
        </section>
        <section className="maestro-card p-5">
          <h2 className="text-lg font-semibold text-navy">Recent lessons</h2>
          <ItemList
            empty="No lesson plans yet."
            items={lessons.map((lesson) => ({
              title: lesson.title,
              detail: lesson.lesson_date ?? lesson.status,
            }))}
          />
        </section>
        <section className="maestro-card p-5">
          <h2 className="text-lg font-semibold text-navy">Notifications</h2>
          <ItemList
            empty="No notifications yet."
            items={notifications.map((item) => ({
              title: item.title,
              detail: item.body,
            }))}
          />
        </section>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  href,
}: {
  label: string;
  value: number | string;
  href: string;
}) {
  return (
    <Link href={href} className="maestro-card p-5">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-2 text-3xl font-semibold text-navy">{value}</p>
    </Link>
  );
}

function ItemList({
  items,
  empty,
}: {
  items: Array<{ title: string; detail: string }>;
  empty: string;
}) {
  if (items.length === 0) {
    return <p className="mt-3 text-sm text-muted-foreground">{empty}</p>;
  }

  return (
    <ul className="mt-3 grid gap-3">
      {items.map((item) => (
        <li key={`${item.title}-${item.detail}`}>
          <p className="font-medium text-navy">{item.title}</p>
          <p className="text-sm text-muted-foreground">{item.detail}</p>
        </li>
      ))}
    </ul>
  );
}
