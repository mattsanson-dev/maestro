import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  archiveClassAction,
  archiveStudentAction,
  archiveSubjectAction,
  createClassAction,
  createStudentAction,
  createSubjectAction,
} from "@/app/actions/workspace";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import {
  AreaField,
  SelectField,
  TextField,
} from "@/components/shared/form-fields";
import { ActionForm } from "@/components/workspace/action-form";
import { PersonAvatar } from "@/components/workspace/person-avatar";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/session";
import { CAPACITY_FULL_MESSAGE } from "@/lib/billing/catalog";
import { getTeacherCapacity } from "@/lib/billing/student-capacity-service";
import {
  listClasses,
  listStudentFilterOptions,
  listStudentSubjectLinks,
  listSubjects,
  searchStudents,
} from "@/lib/database/queries";
import { studentPhotoUrl } from "@/lib/photos/urls";
import { Users } from "lucide-react";

export const metadata: Metadata = { title: "My Classroom" };

export default function ClassroomPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    grade?: string;
    section?: string;
    subject?: string;
  }>;
}) {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Loading classroom...</p>}>
      <ClassroomContent searchParams={searchParams} />
    </Suspense>
  );
}

async function ClassroomContent({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    grade?: string;
    section?: string;
    subject?: string;
  }>;
}) {
  const user = await requireUser();
  const capacity = await getTeacherCapacity(user.id);
  const filters = await searchParams;
  const subjects = await listSubjects(user.id);
  const classes = await listClasses(user.id);
  const students = await searchStudents(user.id, {
    query: filters.q?.trim() || undefined,
    gradeLevel: filters.grade || undefined,
    section: filters.section || undefined,
    subjectId: filters.subject || undefined,
  });
  const options = await listStudentFilterOptions(user.id);
  const subjectLinks = await listStudentSubjectLinks(user.id);
  const subjectsByStudent = new Map<string, string[]>();
  for (const link of subjectLinks) {
    const current = subjectsByStudent.get(link.student_id) ?? [];
    if (!current.includes(link.subject_name)) {
      current.push(link.subject_name);
    }
    subjectsByStudent.set(link.student_id, current);
  }

  const grouped = new Map<string, typeof students>();
  for (const student of students) {
    const names = subjectsByStudent.get(student.id);
    const key = names && names.length > 0 ? names.join(", ") : "No subject yet";
    const list = grouped.get(key) ?? [];
    list.push(student);
    grouped.set(key, list);
  }

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Classroom"
        title="My Classroom"
        description="Create subjects, classes, and students. Everything here is saved to your workspace."
      />
      <section className="maestro-card p-5">
        <p className="text-sm text-muted-foreground">Current Student Capacity</p>
        <p className="mt-1 text-2xl font-semibold text-navy">
          {capacity.usedSlots} / {capacity.totalCapacity} Students
        </p>
        {capacity.atLimit ? (
          <p className="mt-3 text-sm text-navy">{CAPACITY_FULL_MESSAGE}</p>
        ) : capacity.atEightyPercent ? (
          <p className="mt-3 text-sm text-navy">
            You are using {capacity.usedSlots} of {capacity.totalCapacity} student
            slots.
          </p>
        ) : null}
        <Link href="/subscription" className="mt-3 inline-block text-sm text-navy underline">
          Get More Student Slots
        </Link>
      </section>
      <div className="grid gap-6 xl:grid-cols-3">
        <section className="maestro-card p-5">
          <h2 className="text-lg font-semibold text-navy">Subjects</h2>
          <ActionForm action={createSubjectAction} submitLabel="Add subject" className="mt-4 grid gap-4">
            <TextField id="subjectName" label="Subject name" name="name" required />
          </ActionForm>
          <ul className="mt-4 grid gap-2">
            {subjects.map((subject) => (
              <li
                key={subject.id}
                className="flex items-center justify-between rounded-xl bg-secondary px-3 py-2"
              >
                <span>{subject.name}</span>
                <form action={archiveSubjectAction.bind(null, subject.id)}>
                  <Button type="submit" variant="ghost" size="sm">
                    Archive
                  </Button>
                </form>
              </li>
            ))}
          </ul>
        </section>
        <section className="maestro-card p-5">
          <h2 className="text-lg font-semibold text-navy">Classes</h2>
          <ActionForm action={createClassAction} submitLabel="Add class" className="mt-4 grid gap-4">
            <TextField id="className" label="Class name" name="name" required />
            <SelectField id="classSubject" label="Subject" name="subjectId">
              <option value="">No subject yet</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </SelectField>
            <TextField id="classGradeLevel" label="Grade level" name="gradeLevel" />
            <TextField id="schoolYear" label="School year" name="schoolYear" placeholder="2026-2027" />
          </ActionForm>
          <ul className="mt-4 grid gap-2">
            {classes.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between rounded-xl bg-secondary px-3 py-2"
              >
                <span>
                  {item.name}
                  {item.subject_name ? ` · ${item.subject_name}` : ""}
                </span>
                <form action={archiveClassAction.bind(null, item.id)}>
                  <Button type="submit" variant="ghost" size="sm">
                    Archive
                  </Button>
                </form>
              </li>
            ))}
          </ul>
        </section>
        <section className="maestro-card p-5">
          <h2 className="text-lg font-semibold text-navy">Add student</h2>
          {capacity.atLimit ? (
            <p className="mt-3 text-sm text-muted-foreground">
              {CAPACITY_FULL_MESSAGE}
            </p>
          ) : (
          <ActionForm action={createStudentAction} submitLabel="Add student" className="mt-4 grid gap-4">
            <TextField id="studentFullName" label="Full name" name="fullName" required />
            <TextField
              id="studentCode"
              label="Student ID"
              name="studentCode"
              placeholder="Assigned automatically"
            />
            <TextField id="studentGradeLevel" label="Grade level" name="gradeLevel" />
            <TextField id="studentSection" label="Section" name="section" />
            <TextField id="studentAge" label="Age" name="age" type="number" />
            <SelectField id="studentGender" label="Gender (optional)" name="gender">
              <option value="">Prefer not to say</option>
              <option value="Female">Female</option>
              <option value="Male">Male</option>
              <option value="Other">Other</option>
            </SelectField>
            <SelectField id="studentClass" label="Class" name="classId">
              <option value="">Enroll later</option>
              {classes.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </SelectField>
            <TextField id="studentBirthday" label="Birthday" name="birthday" type="date" />
            <TextField
              id="studentEnrollment"
              label="Enrollment date"
              name="enrollmentDate"
              type="date"
            />
            <TextField id="studentGuardian" label="Parent or guardian" name="guardianName" />
            <TextField
              id="studentGuardianContact"
              label="Parent or guardian contact"
              name="guardianContact"
            />
            <TextField id="studentContact" label="Contact" name="contact" />
            <AreaField id="studentNotes" label="Notes" name="notes" />
          </ActionForm>
          )}
        </section>
      </div>
      <section className="maestro-card p-5">
        <h2 className="text-lg font-semibold text-navy">Find students</h2>
        <form className="mt-4 grid gap-4 md:grid-cols-4" method="get">
          <TextField
            id="studentSearch"
            label="Search by name or Student ID"
            name="q"
            defaultValue={filters.q}
          />
          <SelectField id="filterGrade" label="Grade level" name="grade" defaultValue={filters.grade}>
            <option value="">All grades</option>
            {options.gradeLevels.map((grade) => (
              <option key={grade} value={grade}>
                {grade}
              </option>
            ))}
          </SelectField>
          <SelectField
            id="filterSection"
            label="Section"
            name="section"
            defaultValue={filters.section}
          >
            <option value="">All sections</option>
            {options.sections.map((section) => (
              <option key={section} value={section}>
                {section}
              </option>
            ))}
          </SelectField>
          <SelectField
            id="filterSubject"
            label="Subject"
            name="subject"
            defaultValue={filters.subject}
          >
            <option value="">All subjects</option>
            {subjects.map((subject) => (
              <option key={subject.id} value={subject.id}>
                {subject.name}
              </option>
            ))}
          </SelectField>
          <div className="md:col-span-4">
            <Button type="submit" variant="mint">
              Apply filters
            </Button>
          </div>
        </form>
      </section>
      {students.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No students found"
          description="Add a student or change the search and filters."
        />
      ) : (
        [...grouped.entries()].map(([group, groupStudents]) => (
          <section key={group} className="maestro-card overflow-x-auto p-5">
            <h2 className="text-lg font-semibold text-navy">{group}</h2>
            <table className="mt-4 w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b text-muted-foreground">
                  <th className="py-2">Student</th>
                  <th>ID</th>
                  <th>Grade</th>
                  <th>Section</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {groupStudents.map((student) => (
                  <tr key={student.id} className="border-b border-border/70">
                    <td className="py-3">
                      <Link
                        href={`/classroom/students/${student.id}`}
                        className="flex items-center gap-3 font-medium text-navy"
                      >
                        <PersonAvatar
                          name={student.full_name}
                          src={studentPhotoUrl(student.id, student.photo_path)}
                          size="sm"
                          shape="rounded"
                        />
                        <span className="underline">{student.full_name}</span>
                      </Link>
                    </td>
                    <td>{student.student_code ?? "—"}</td>
                    <td>{student.grade_level ?? "—"}</td>
                    <td>{student.section ?? "—"}</td>
                    <td className="text-right">
                      <form action={archiveStudentAction.bind(null, student.id)}>
                        <Button type="submit" variant="ghost" size="sm">
                          Archive
                        </Button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        ))
      )}
    </div>
  );
}
