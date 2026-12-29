import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { requireUser } from "@/lib/auth/session";
import { attendancePercentage, computeFinalGrade } from "@/lib/calculations/grades";
import {
  attendanceSummary,
  listAssessments,
  listCategories,
  listClassStudents,
  listClasses,
  listGrades,
  listPeriods,
} from "@/lib/database/queries";

export const metadata: Metadata = { title: "Reports Center" };

export default function ReportsPage() {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Loading reports...</p>}>
      <ReportsContent />
    </Suspense>
  );
}

async function ReportsContent() {
  const user = await requireUser();
  const attendance = attendanceSummary(user.id);
  const classes = listClasses(user.id);

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Reports"
        title="Reports Center"
        description="Attendance and grade summaries are calculated from saved records only."
      />
      <section className="maestro-card p-5">
        <h2 className="text-lg font-semibold text-navy">Attendance</h2>
        {attendance.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">No attendance records yet.</p>
        ) : (
          <ul className="mt-4 grid gap-2">
            {attendance.map((row) => (
              <li key={row.class_name} className="flex justify-between rounded-xl bg-secondary px-3 py-2">
                <span>{row.class_name}</span>
                <span>
                  {attendancePercentage(row.present_like, row.total)}% present or late
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="maestro-card p-5">
        <h2 className="text-lg font-semibold text-navy">Class grades</h2>
        {classes.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">No classes yet.</p>
        ) : (
          <div className="mt-4 grid gap-4">
            {classes.map((item) => {
              const period = listPeriods(user.id, item.id)[0];
              if (!period) {
                return (
                  <p key={item.id} className="text-sm text-muted-foreground">
                    {item.name}: no grading period yet.
                  </p>
                );
              }
              const categories = listCategories(user.id, period.id);
              const assessments = listAssessments(user.id, item.id).filter(
                (assessment) => assessment.period_id === period.id,
              );
              const students = listClassStudents(user.id, item.id);
              const grades = listGrades(
                user.id,
                assessments.map((assessment) => assessment.id),
              );
              const gradeMap = new Map(
                grades.map((row) => [`${row.assessment_id}:${row.student_id}`, row.score]),
              );
              const finals = students
                .map((student) => {
                  try {
                    return computeFinalGrade(
                      categories.map((category) => ({
                        name: category.name,
                        weight: category.weight,
                        maxScore:
                          assessments.find((assessment) => assessment.category_id === category.id)
                            ?.max_score ?? 100,
                        scores: assessments
                          .filter((assessment) => assessment.category_id === category.id)
                          .map((assessment) => {
                            const value = gradeMap.get(`${assessment.id}:${student.id}`);
                            return value === undefined ? null : value;
                          }),
                      })),
                      period.rounding,
                    );
                  } catch {
                    return null;
                  }
                })
                .filter((value): value is number => value !== null);
              const average =
                finals.length === 0
                  ? null
                  : Math.round(
                      (finals.reduce((sum, value) => sum + value, 0) / finals.length) * 10,
                    ) / 10;

              return (
                <div key={item.id} className="rounded-xl bg-secondary p-4">
                  <p className="font-medium text-navy">{item.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {period.name}: {average === null ? "Incomplete" : `Class average ${average}`}
                    {` · ${finals.length} complete grade${finals.length === 1 ? "" : "s"}`}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
