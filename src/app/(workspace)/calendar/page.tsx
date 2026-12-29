import type { Metadata } from "next";
import { Suspense } from "react";
import { deleteEventAction, saveEventAction } from "@/app/actions/workspace";
import { PageHeader } from "@/components/shared/page-header";
import { AreaField, SelectField, TextField } from "@/components/shared/form-fields";
import { ActionForm } from "@/components/workspace/action-form";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/session";
import { listEvents } from "@/lib/database/queries";

export const metadata: Metadata = { title: "Calendar" };

export default function CalendarPage() {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Loading calendar...</p>}>
      <CalendarContent />
    </Suspense>
  );
}

async function CalendarContent() {
  const user = await requireUser();
  const events = await listEvents(user.id);

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Schedule"
        title="Calendar"
        description="Track classes, exams, deadlines, and reminders."
      />
      <section className="maestro-card p-5">
        <ActionForm action={saveEventAction} submitLabel="Save event">
          <div className="grid gap-4 md:grid-cols-2">
            <TextField label="Title" name="title" required />
            <TextField label="Starts at" name="startsAt" type="datetime-local" required />
            <SelectField label="Type" name="eventType" defaultValue="class">
              <option value="class">Class</option>
              <option value="exam">Exam</option>
              <option value="deadline">Deadline</option>
              <option value="reminder">Reminder</option>
            </SelectField>
          </div>
          <AreaField label="Notes" name="notes" />
        </ActionForm>
      </section>
      <section className="maestro-card p-5">
        <h2 className="text-lg font-semibold text-navy">Upcoming and saved events</h2>
        {events.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">No events yet.</p>
        ) : (
          <ul className="mt-4 grid gap-3">
            {events.map((event) => (
              <li
                key={event.id}
                className="flex items-start justify-between gap-3 rounded-xl bg-secondary p-4"
              >
                <div>
                  <p className="font-medium text-navy">{event.title}</p>
                  <p className="text-sm text-muted-foreground">
                    {event.starts_at} · {event.event_type}
                  </p>
                  {event.notes ? <p className="mt-1 text-sm">{event.notes}</p> : null}
                </div>
                <form action={deleteEventAction.bind(null, event.id)}>
                  <Button type="submit" variant="ghost" size="sm">
                    Delete
                  </Button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
