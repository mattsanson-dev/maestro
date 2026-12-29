import type { Metadata } from "next";
import { Suspense } from "react";
import { addQuestionAction, createAssessmentAction } from "@/app/actions/workspace";
import { PageHeader } from "@/components/shared/page-header";
import {
  AreaField,
  SelectField,
  TextField,
} from "@/components/shared/form-fields";
import { ActionForm } from "@/components/workspace/action-form";
import { requireUser } from "@/lib/auth/session";
import {
  listAssessments,
  listClasses,
  listQuestions,
} from "@/lib/database/queries";

export const metadata: Metadata = { title: "Assessment Studio" };

export default function AssessmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ assessmentId?: string }>;
}) {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Loading assessments...</p>}>
      <AssessmentsContent searchParams={searchParams} />
    </Suspense>
  );
}

async function AssessmentsContent({
  searchParams,
}: {
  searchParams: Promise<{ assessmentId?: string }>;
}) {
  const user = await requireUser();
  const { assessmentId } = await searchParams;
  const classes = await listClasses(user.id);
  const assessments = await listAssessments(user.id);
  const selected = assessments.find((item) => item.id === assessmentId) ?? assessments[0];
  const questions = selected ? await listQuestions(user.id, selected.id) : [];

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Assessments"
        title="Assessment Studio"
        description="Create quizzes and exams, then add questions and answer keys. Scores are recorded in the Gradebook."
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="maestro-card p-5">
          <h2 className="text-lg font-semibold text-navy">Create assessment</h2>
          <ActionForm action={createAssessmentAction} submitLabel="Save assessment" className="mt-4 grid gap-4">
            <TextField label="Title" name="title" required />
            <SelectField label="Class" name="classId" required>
              <option value="">Choose a class</option>
              {classes.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </SelectField>
            <TextField label="Maximum score" name="maxScore" type="number" defaultValue="100" />
          </ActionForm>
        </section>
        <section className="maestro-card p-5">
          <h2 className="text-lg font-semibold text-navy">Saved assessments</h2>
          {assessments.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">No assessments yet.</p>
          ) : (
            <ul className="mt-3 grid gap-2">
              {assessments.map((item) => (
                <li key={item.id}>
                  <a href={`/assessments?assessmentId=${item.id}`} className="font-medium text-navy underline">
                    {item.title}
                  </a>
                  <span className="text-sm text-muted-foreground"> · {item.max_score} points</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      {selected ? (
        <section className="maestro-card p-5">
          <h2 className="text-lg font-semibold text-navy">{selected.title}</h2>
          <ActionForm action={addQuestionAction} submitLabel="Add question" className="mt-4 grid gap-4">
            <input type="hidden" name="assessmentId" value={selected.id} />
            <AreaField label="Question" name="prompt" />
            <SelectField label="Type" name="questionType" defaultValue="multiple_choice">
              <option value="multiple_choice">Multiple choice</option>
              <option value="true_false">True or false</option>
              <option value="identification">Identification</option>
              <option value="essay">Essay</option>
            </SelectField>
            <TextField label="Choices" name="choices" placeholder="A, B, C, D" />
            <TextField label="Answer key" name="answerKey" />
            <TextField label="Points" name="points" type="number" defaultValue="1" />
          </ActionForm>
          <ul className="mt-6 grid gap-3">
            {questions.map((question, index) => (
              <li key={question.id} className="rounded-xl bg-secondary p-3">
                <p className="font-medium text-navy">
                  {index + 1}. {question.prompt}
                </p>
                <p className="text-sm text-muted-foreground">
                  {question.question_type} · {question.points} pt
                  {question.answer_key ? ` · Answer: ${question.answer_key}` : ""}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
