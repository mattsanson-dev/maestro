import type { Metadata } from "next";
import { Suspense } from "react";
import { saveMaterialAction } from "@/app/actions/workspace";
import { PageHeader } from "@/components/shared/page-header";
import { AreaField, TextField } from "@/components/shared/form-fields";
import { ActionForm } from "@/components/workspace/action-form";
import { requireUser } from "@/lib/auth/session";
import { listMaterials } from "@/lib/database/queries";

export const metadata: Metadata = { title: "Maestro Snap" };

export default function MaestroSnapPage() {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Loading materials...</p>}>
      <SnapContent />
    </Suspense>
  );
}

async function SnapContent() {
  const user = await requireUser();
  const materials = await listMaterials(user.id);

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Materials"
        title="Maestro Snap"
        description="OCR is not connected yet. Paste or type the reviewed text from a lesson page, then save it as a learning material."
      />
      <section className="maestro-card p-5">
        <ActionForm action={saveMaterialAction} submitLabel="Save material">
          <TextField label="Title" name="title" required />
          <TextField label="Source name" name="sourceName" placeholder="Textbook page or filename" />
          <AreaField
            label="Reviewed text"
            name="extractedText"
            placeholder="Paste the text you reviewed from the material."
            rows={8}
          />
        </ActionForm>
      </section>
      <section className="maestro-card p-5">
        <h2 className="text-lg font-semibold text-navy">Saved materials</h2>
        {materials.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">No materials saved yet.</p>
        ) : (
          <ul className="mt-4 grid gap-3">
            {materials.map((material) => (
              <li key={material.id} className="rounded-xl bg-secondary p-4">
                <p className="font-medium text-navy">{material.title}</p>
                {material.source_name ? (
                  <p className="text-sm text-muted-foreground">{material.source_name}</p>
                ) : null}
                <p className="mt-2 whitespace-pre-wrap text-sm">{material.extracted_text}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
