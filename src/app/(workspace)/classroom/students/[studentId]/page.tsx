import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  deleteStudentAction,
  enrollStudentAction,
  removeStudentPhotoAction,
  updateStudentAction,
  updateStudentPhotoAction,
} from "@/app/actions/workspace";
import { PageHeader } from "@/components/shared/page-header";
import {
  AreaField,
  SelectField,
  TextField,
} from "@/components/shared/form-fields";
import { ActionForm } from "@/components/workspace/action-form";
import { ConfirmButton } from "@/components/workspace/confirm-button";
import { PersonAvatar } from "@/components/workspace/person-avatar";
import { PhotoUploader } from "@/components/workspace/photo-uploader";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/session";
import {
  getStudent,
  listClasses,
  listStudentAttendance,
  listStudentClasses,
  listStudentPerformance,
  listStudentSubjects,
} from "@/lib/database/queries";
import { studentPhotoUrl } from "@/lib/photos/urls";

export const metadata: Metadata = { title: "Student profile" };

export default function StudentProfilePage({
  params,
}: {
  params: Promise<{ studentId: string }>;
}) {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Loading student...</p>}>
      <StudentProfileContent params={params} />
    </Suspense>
  );
}

async function StudentProfileContent({
  params,
}: {
  params: Promise<{ studentId: string }>;
}) {
  const user = await requireUser();
  const { studentId } = await params;
  const student = await getStudent(user.id, studentId);
  if (!student) {
    notFound();
  }

  const classes = await listClasses(user.id);
  const enrolled = await listStudentClasses(user.id, student.id);
  const subjects = await listStudentSubjects(user.id, student.id);
  const performance = await listStudentPerformance(user.id, student.id);
  const attendance = await listStudentAttendance(user.id, student.id);
  const scored = performance.filter((item) => item.score !== null);
  const average =
    scored.length > 0
      ? Math.round(
          (scored.reduce(
            (sum, item) => sum + ((item.score ?? 0) / item.max_score) * 100,
            0,
          ) /
            scored.length) *
            10,
        ) / 10
      : null;

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Student"
        title={student.full_name}
        description="View and update this student's profile, photo, and class records."
        actions={
          <Link href="/classroom" className="text-sm font-medium text-navy underline">
            Back to classroom
          </Link>
        }
      />
      <section className="maestro-card grid gap-5 p-5 md:grid-cols-[auto_1fr]">
        <div className="flex items-center gap-4">
          <PersonAvatar
            name={student.full_name}
            src={studentPhotoUrl(student.id, student.photo_path)}
            size="lg"
            shape="rounded"
          />
          <div>
            <p className="text-sm text-muted-foreground">Student ID</p>
            <p className="font-medium text-navy">{student.student_code ?? "Pending"}</p>
          </div>
        </div>
        <PhotoUploader
          name={student.full_name}
          currentUrl={studentPhotoUrl(student.id, student.photo_path)}
          action={updateStudentPhotoAction}
          hiddenFields={{ studentId: student.id }}
          shape="rounded"
        />
        {student.photo_path ? (
          <form action={removeStudentPhotoAction.bind(null, student.id)}>
            <Button type="submit" variant="outline">
              Remove photo
            </Button>
          </form>
        ) : null}
      </section>
      <section className="maestro-card p-5">
        <ActionForm action={updateStudentAction} submitLabel="Save student">
          <input type="hidden" name="studentId" value={student.id} />
          <div className="grid gap-4 md:grid-cols-2">
            <TextField label="Full name" name="fullName" defaultValue={student.full_name} required />
            <TextField label="Student ID" name="studentCode" defaultValue={student.student_code} />
            <TextField label="Grade level" name="gradeLevel" defaultValue={student.grade_level} />
            <TextField label="Section" name="section" defaultValue={student.section} />
            <TextField
              label="Age"
              name="age"
              type="number"
              defaultValue={student.age === null ? "" : String(student.age)}
            />
            <SelectField label="Gender (optional)" name="gender" defaultValue={student.gender}>
              <option value="">Prefer not to say</option>
              <option value="Female">Female</option>
              <option value="Male">Male</option>
              <option value="Other">Other</option>
            </SelectField>
            <TextField label="Birthday" name="birthday" type="date" defaultValue={student.birthday} />
            <TextField
              label="Enrollment date"
              name="enrollmentDate"
              type="date"
              defaultValue={student.enrollment_date}
            />
            <TextField
              label="Parent or guardian"
              name="guardianName"
              defaultValue={student.guardian_name}
            />
            <TextField
              label="Parent or guardian contact"
              name="guardianContact"
              defaultValue={student.guardian_contact}
            />
            <TextField label="Contact" name="contact" defaultValue={student.contact} />
          </div>
          <AreaField label="Teacher's personal notes" name="notes" defaultValue={student.notes} />
        </ActionForm>
        <form action={deleteStudentAction.bind(null, student.id)} className="mt-4">
          <ConfirmButton
            label="Delete student"
            confirmMessage="Delete this student profile and related records?"
            variant="destructive"
          />
        </form>
      </section>
      <section className="maestro-card p-5">
        <h2 className="text-lg font-semibold text-navy">Subjects enrolled</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {subjects.length > 0
            ? subjects.map((item) => item.name).join(", ")
            : "No subjects enrolled yet."}
        </p>
        <h3 className="mt-4 font-medium text-navy">Classes</h3>
        <p className="mt-2 text-sm text-muted-foreground">
          {enrolled.length > 0
            ? enrolled.map((item) => item.name).join(", ")
            : "Not enrolled in a class yet."}
        </p>
        <ActionForm action={enrollStudentAction} submitLabel="Enroll" className="mt-4 grid gap-4">
          <input type="hidden" name="studentId" value={student.id} />
          <SelectField label="Class" name="classId" required>
            <option value="">Choose a class</option>
            {classes.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </SelectField>
        </ActionForm>
      </section>
      <section className="maestro-card p-5">
        <h2 className="text-lg font-semibold text-navy">Academic performance</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {average === null
            ? "No scored assessments yet. Missing scores are left blank."
            : `Average of scored assessments: ${average}%`}
        </p>
        {performance.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">No assessments recorded yet.</p>
        ) : (
          <ul className="mt-4 grid gap-3">
            {performance.map((item) => (
              <li key={`${item.title}-${item.created_at}`} className="rounded-xl bg-secondary px-3 py-2">
                <p className="font-medium text-navy">{item.title}</p>
                <p className="text-sm text-muted-foreground">
                  {item.class_name ?? "Class"} ·{" "}
                  {item.score === null ? "No score yet" : `${item.score} / ${item.max_score}`}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="maestro-card p-5">
        <h2 className="text-lg font-semibold text-navy">Activity history</h2>
        {attendance.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">No attendance records yet.</p>
        ) : (
          <ul className="mt-4 grid gap-3">
            {attendance.map((item) => (
              <li
                key={`${item.class_name}-${item.session_date}`}
                className="rounded-xl bg-secondary px-3 py-2"
              >
                <p className="font-medium text-navy">{item.class_name}</p>
                <p className="text-sm text-muted-foreground">
                  {item.session_date} · {item.status}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
