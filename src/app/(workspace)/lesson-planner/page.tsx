import type { Metadata } from "next";
import { Suspense } from "react";
import { saveLessonAction } from "@/app/actions/workspace";
import { PageHeader } from "@/components/shared/page-header";
import {
  AreaField,
  SelectField,
  TextField,
} from "@/components/shared/form-fields";
import { ActionForm } from "@/components/workspace/action-form";
import { requireUser } from "@/lib/auth/session";
import { listClasses, listLessons, listSubjects } from "@/lib/database/queries";

export const metadata: Metadata = { title: "Lesson Planner" };

export default function LessonPlannerPage() {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Loading lessons...</p>}>
      <LessonPlannerContent />
    </Suspense>
  );
}

async function LessonPlannerContent() {
  const user = await requireUser();
  const subjects = await listSubjects(user.id);
  const classes = await listClasses(user.id);
  const lessons = await listLessons(user.id);

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Planning"
        title="Lesson Planner"
        description="Save daily lesson plans with objectives, activities, and materials."
      />
      <section className="maestro-card p-5">
        <ActionForm action={saveLessonAction} submitLabel="Save lesson">
          <div className="grid gap-4 md:grid-cols-2">
            <TextField label="Title" name="title" required />
            <TextField label="Date" name="lessonDate" type="date" />
            <SelectField label="Subject" name="subjectId">
              <option value="">No subject</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </SelectField>
            <SelectField label="Class" name="classId">
              <option value="">No class</option>
              {classes.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </SelectField>
            <SelectField label="Status" name="status" defaultValue="draft">
              <option value="draft">Draft</option>
              <option value="ready">Ready</option>
              <option value="taught">Taught</option>
            </SelectField>
          </div>
          <AreaField label="Objectives" name="objectives" />
          <AreaField label="Activities" name="activities" />
          <AreaField label="Materials" name="materials" />
        </ActionForm>
      </section>
      <section className="maestro-card p-5">
        <h2 className="text-lg font-semibold text-navy">Saved lessons</h2>
        {lessons.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">No lessons yet.</p>
        ) : (
          <ul className="mt-4 grid gap-3">
            {lessons.map((lesson) => (
              <li key={lesson.id} className="rounded-xl bg-secondary p-4">
                <p className="font-medium text-navy">{lesson.title}</p>
                <p className="text-sm text-muted-foreground">
                  {lesson.lesson_date ?? "No date"} · {lesson.status}
                </p>
                {lesson.objectives ? (
                  <p className="mt-2 text-sm">{lesson.objectives}</p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
