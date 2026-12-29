import type { Metadata } from "next";
import { Suspense } from "react";
import { saveDocumentAction } from "@/app/actions/workspace";
import { PageHeader } from "@/components/shared/page-header";
import { AreaField, SelectField, TextField } from "@/components/shared/form-fields";
import { ActionForm } from "@/components/workspace/action-form";
import { requireUser } from "@/lib/auth/session";
import { getDocument, listDocuments } from "@/lib/database/queries";

export const metadata: Metadata = { title: "Maestro Docs" };

const TEMPLATES = [
  { id: "", label: "Blank document" },
  { id: "lesson", label: "Lesson notes" },
  { id: "letter", label: "Parent letter" },
  { id: "report", label: "Class report" },
];

export default function MaestroDocsPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Loading documents...</p>}>
      <DocsContent searchParams={searchParams} />
    </Suspense>
  );
}

async function DocsContent({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const user = await requireUser();
  const { id } = await searchParams;
  const documents = await listDocuments(user.id);
  const current = id ? await getDocument(user.id, id) : undefined;

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Documents"
        title="Maestro Docs"
        description="Write and save teaching documents in your workspace."
      />
      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <section className="maestro-card p-5">
          <h2 className="text-lg font-semibold text-navy">Saved documents</h2>
          <a href="/maestro-docs" className="mt-3 inline-block text-sm text-navy underline">
            New document
          </a>
          <ul className="mt-3 grid gap-2">
            {documents.map((document) => (
              <li key={document.id}>
                <a href={`/maestro-docs?id=${document.id}`} className="text-sm font-medium text-navy underline">
                  {document.title}
                </a>
              </li>
            ))}
          </ul>
        </section>
        <section className="maestro-card p-5">
          <ActionForm
            action={saveDocumentAction}
            submitLabel={current ? "Update document" : "Save document"}
          >
            {current ? <input type="hidden" name="id" value={current.id} /> : null}
            <TextField label="Title" name="title" defaultValue={current?.title} required />
            {!current ? (
              <SelectField label="Template" name="template">
                {TEMPLATES.map((template) => (
                  <option key={template.id} value={template.id}>
                    {template.label}
                  </option>
                ))}
              </SelectField>
            ) : null}
            <AreaField
              label="Content"
              name="content"
              defaultValue={current?.content}
              rows={14}
            />
          </ActionForm>
        </section>
      </div>
    </div>
  );
}
