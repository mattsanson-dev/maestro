import type { Metadata } from "next";
import { Suspense } from "react";
import { saveAttendanceAction } from "@/app/actions/workspace";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SelectField, TextField } from "@/components/shared/form-fields";
import { ActionForm } from "@/components/workspace/action-form";
import { requireUser } from "@/lib/auth/session";
import {
  getAttendanceSession,
  listAttendanceRecords,
  listAttendanceSessions,
  listClassStudents,
  listClasses,
} from "@/lib/database/queries";
import { ClipboardCheck } from "lucide-react";

export const metadata: Metadata = { title: "Smart Attendance" };

const STATUSES = ["present", "late", "absent", "excused"] as const;

export default function AttendancePage({
  searchParams,
}: {
  searchParams: Promise<{ classId?: string; date?: string }>;
}) {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Loading attendance...</p>}>
      <AttendanceContent searchParams={searchParams} />
    </Suspense>
  );
}

async function AttendanceContent({
  searchParams,
}: {
  searchParams: Promise<{ classId?: string; date?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const classes = await listClasses(user.id);
  const classId = params.classId ?? classes[0]?.id ?? "";
  const sessionDate = params.date ?? new Date().toISOString().slice(0, 10);
  const students = classId ? await listClassStudents(user.id, classId) : [];
  const existing = classId
    ? await getAttendanceSession(user.id, classId, sessionDate)
    : undefined;
  const records = existing
    ? Object.fromEntries(
        (await listAttendanceRecords(user.id, existing.id)).map((row) => [
          row.student_id,
          row.status,
        ]),
      )
    : {};
  const history = (
    await listAttendanceSessions(user.id, classId || undefined)
  ).slice(0, 12);

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Attendance"
        title="Smart Attendance"
        description="Choose a class and date, mark each student, then save. Existing records for that date can be updated."
      />
      {classes.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="Create a class first"
          description="Attendance needs a class with enrolled students."
        />
      ) : (
        <>
          <form className="maestro-card grid gap-4 p-5 md:grid-cols-3" method="get">
            <SelectField label="Class" name="classId" defaultValue={classId}>
              {classes.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </SelectField>
            <TextField label="Date" name="date" type="date" defaultValue={sessionDate} />
            <div className="flex items-end">
              <button
                type="submit"
                className="h-11 rounded-lg bg-navy px-4 text-sm font-medium text-white"
              >
                Load class
              </button>
            </div>
          </form>
          {students.length === 0 ? (
            <EmptyState
              icon={ClipboardCheck}
              title="No students in this class"
              description="Enroll students in My Classroom before taking attendance."
            />
          ) : (
            <section className="maestro-card p-5">
              <ActionForm
                action={saveAttendanceAction}
                submitLabel={existing ? "Update attendance" : "Save attendance"}
              >
                <input type="hidden" name="classId" value={classId} />
                <input type="hidden" name="sessionDate" value={sessionDate} />
                <ul className="grid gap-3">
                  {students.map((student) => (
                    <li
                      key={student.id}
                      className="grid gap-2 rounded-xl bg-secondary p-3 md:grid-cols-[1fr_220px] md:items-center"
                    >
                      <p className="font-medium text-navy">{student.full_name}</p>
                      <select
                        name={`status-${student.id}`}
                        defaultValue={records[student.id] ?? "present"}
                        className="h-11 rounded-lg border border-input bg-white px-3 text-sm"
                      >
                        {STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {status.charAt(0).toUpperCase() + status.slice(1)}
                          </option>
                        ))}
                      </select>
                    </li>
                  ))}
                </ul>
              </ActionForm>
            </section>
          )}
          <section className="maestro-card p-5">
            <h2 className="text-lg font-semibold text-navy">Recent sessions</h2>
            {history.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No attendance saved yet.</p>
            ) : (
              <ul className="mt-3 grid gap-2">
                {history.map((session) => (
                  <li key={session.id} className="text-sm">
                    {session.session_date} · {session.class_name}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
