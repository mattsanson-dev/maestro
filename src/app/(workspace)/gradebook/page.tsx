import type { Metadata } from "next";
import { Suspense } from "react";
import {
  createAssessmentAction,
  createPeriodAction,
  finalizePeriodAction,
  saveGradeFormAction,
} from "@/app/actions/workspace";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SelectField, TextField } from "@/components/shared/form-fields";
import { ActionForm } from "@/components/workspace/action-form";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/session";
import { computeFinalGrade } from "@/lib/calculations/grades";
import {
  listAssessments,
  listCategories,
  listClassStudents,
  listClasses,
  listGrades,
  listPeriods,
} from "@/lib/database/queries";
import { GraduationCap } from "lucide-react";

export const metadata: Metadata = { title: "Gradebook" };

export default function GradebookPage({
  searchParams,
}: {
  searchParams: Promise<{ classId?: string; periodId?: string }>;
}) {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Loading gradebook...</p>}>
      <GradebookContent searchParams={searchParams} />
    </Suspense>
  );
}

async function GradebookContent({
  searchParams,
}: {
  searchParams: Promise<{ classId?: string; periodId?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const classes = await listClasses(user.id);
  const classId = params.classId || classes[0]?.id || "";
  const periods = classId ? await listPeriods(user.id, classId) : [];
  const periodId = params.periodId || periods[0]?.id || "";
  const period = periods.find((item) => item.id === periodId);
  const categories = periodId ? await listCategories(user.id, periodId) : [];
  const assessments = classId
    ? (await listAssessments(user.id, classId)).filter(
        (item) => !periodId || item.period_id === periodId,
      )
    : [];
  const students = classId ? await listClassStudents(user.id, classId) : [];
  const grades = await listGrades(
    user.id,
    assessments.map((item) => item.id),
  );
  const gradeMap = new Map(
    grades.map((row) => [`${row.assessment_id}:${row.student_id}`, row.score]),
  );

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Grades"
        title="Gradebook"
        description="Missing scores stay blank. They are never treated as zero. Category weights must total 100%."
      />
      {classes.length === 0 ? (
        <EmptyState
          icon={GraduationCap}
          title="Create a class first"
          description="The gradebook needs a class, a grading period, and assessments."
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
            <SelectField
              key={periodId || "no-period"}
              label="Period"
              name="periodId"
              defaultValue={periodId}
            >
              <option value="">Choose a period</option>
              {periods.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </SelectField>
            <div className="flex items-end">
              <button
                type="submit"
                className="h-11 rounded-lg bg-navy px-4 text-sm font-medium text-white"
              >
                Load gradebook
              </button>
            </div>
          </form>
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="maestro-card p-5">
              <h2 className="text-lg font-semibold text-navy">New grading period</h2>
              <ActionForm action={createPeriodAction} submitLabel="Create period" className="mt-4 grid gap-4">
                <input type="hidden" name="classId" value={classId} />
                <TextField label="Period name" name="name" placeholder="Quarter 1" required />
                <TextField label="Written Work %" name="ww" type="number" defaultValue="30" />
                <TextField label="Performance Tasks %" name="pt" type="number" defaultValue="50" />
                <TextField label="Quarterly Assessment %" name="qa" type="number" defaultValue="20" />
                <TextField label="Rounding decimals" name="rounding" type="number" defaultValue="0" />
              </ActionForm>
            </section>
            <section className="maestro-card p-5">
              <h2 className="text-lg font-semibold text-navy">New assessment</h2>
              <ActionForm action={createAssessmentAction} submitLabel="Add assessment" className="mt-4 grid gap-4">
                <input type="hidden" name="classId" value={classId} />
                <input type="hidden" name="periodId" value={periodId} />
                <TextField label="Title" name="title" required />
                <SelectField label="Category" name="categoryId">
                  <option value="">Unassigned</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name} ({category.weight}%)
                    </option>
                  ))}
                </SelectField>
                <TextField label="Maximum score" name="maxScore" type="number" defaultValue="100" />
              </ActionForm>
            </section>
          </div>
          {period ? (
            <section className="maestro-card overflow-x-auto p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-semibold text-navy">
                  {period.name}
                  {period.finalized ? " · Finalized" : ""}
                </h2>
                {!period.finalized ? (
                  <form action={finalizePeriodAction.bind(null, period.id)}>
                    <Button type="submit" variant="outline">
                      Finalize period
                    </Button>
                  </form>
                ) : null}
              </div>
              {students.length === 0 || assessments.length === 0 ? (
                <p className="mt-4 text-sm text-muted-foreground">
                  Add students to this class and at least one assessment to enter scores.
                </p>
              ) : (
                <table className="mt-4 w-full min-w-[720px] text-left text-sm">
                  <thead>
                    <tr className="border-b text-muted-foreground">
                      <th className="py-2">Student</th>
                      {assessments.map((assessment) => (
                        <th key={assessment.id}>{assessment.title}</th>
                      ))}
                      <th>Final</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((student) => {
                      const finalGrade = computeStudentGrade(
                        categories,
                        assessments,
                        gradeMap,
                        student.id,
                        period.rounding,
                      );
                      return (
                        <tr key={student.id} className="border-b border-border/70 align-top">
                          <td className="py-3 font-medium text-navy">{student.full_name}</td>
                          {assessments.map((assessment) => {
                            const score = gradeMap.get(`${assessment.id}:${student.id}`);
                            return (
                              <td key={assessment.id} className="py-2">
                                <form action={saveGradeFormAction} className="flex gap-2">
                                  <input type="hidden" name="assessmentId" value={assessment.id} />
                                  <input type="hidden" name="studentId" value={student.id} />
                                  <input
                                    name="score"
                                    type="number"
                                    step="0.01"
                                    defaultValue={score ?? ""}
                                    placeholder="—"
                                    className="h-10 w-20 rounded-lg border border-input bg-white px-2"
                                    disabled={Boolean(period.finalized)}
                                  />
                                  {!period.finalized ? (
                                    <button type="submit" className="text-xs font-medium text-navy underline">
                                      Save
                                    </button>
                                  ) : null}
                                </form>
                              </td>
                            );
                          })}
                          <td className="py-3">{finalGrade ?? "Incomplete"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}

function computeStudentGrade(
  categories: Array<{ id: string; name: string; weight: number }>,
  assessments: Array<{
    id: string;
    category_id: string | null;
    max_score: number;
  }>,
  gradeMap: Map<string, number | null>,
  studentId: string,
  rounding: number,
) {
  try {
    return computeFinalGrade(
      categories.map((category) => {
        const categoryAssessments = assessments.filter(
          (assessment) => assessment.category_id === category.id,
        );
        const maxScore = categoryAssessments[0]?.max_score ?? 100;
        return {
          name: category.name,
          weight: category.weight,
          maxScore,
          scores: categoryAssessments.map((assessment) => {
            const value = gradeMap.get(`${assessment.id}:${studentId}`);
            return value === undefined ? null : value;
          }),
        };
      }),
      rounding,
    );
  } catch {
    return null;
  }
}
