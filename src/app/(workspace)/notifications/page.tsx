import type { Metadata } from "next";
import { Suspense } from "react";
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/app/actions/workspace";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/session";
import { listNotifications } from "@/lib/database/queries";

export const metadata: Metadata = { title: "Notifications" };

export default function NotificationsPage() {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Loading notifications...</p>}>
      <NotificationsContent />
    </Suspense>
  );
}

async function NotificationsContent() {
  const user = await requireUser();
  const notifications = await listNotifications(user.id);

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Inbox"
        title="Notifications"
        description="Workspace reminders and account updates."
        actions={
          <form action={markAllNotificationsReadAction}>
            <Button type="submit" variant="outline">
              Mark all read
            </Button>
          </form>
        }
      />
      <section className="maestro-card p-5">
        {notifications.length === 0 ? (
          <p className="text-sm text-muted-foreground">No notifications yet.</p>
        ) : (
          <ul className="grid gap-3">
            {notifications.map((item) => (
              <li
                key={item.id}
                className="flex items-start justify-between gap-3 rounded-xl bg-secondary p-4"
              >
                <div>
                  <p className="font-medium text-navy">
                    {item.title}
                    {item.read ? "" : " · New"}
                  </p>
                  <p className="text-sm text-muted-foreground">{item.body}</p>
                </div>
                {!item.read ? (
                  <form action={markNotificationReadAction.bind(null, item.id)}>
                    <Button type="submit" variant="ghost" size="sm">
                      Mark read
                    </Button>
                  </form>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
