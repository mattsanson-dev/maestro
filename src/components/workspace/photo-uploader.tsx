"use client";

import { useActionState, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/shared/form-fields";
import { PersonAvatar } from "@/components/workspace/person-avatar";
import { preparePhotoFile } from "@/lib/photos/compress";

type PhotoState = {
  error?: string;
  success?: string;
};

export function PhotoUploader({
  name,
  currentUrl,
  action,
  hiddenFields,
  shape = "circle",
}: {
  name: string;
  currentUrl?: string | null;
  action: (state: PhotoState, formData: FormData) => Promise<PhotoState>;
  hiddenFields?: Record<string, string>;
  shape?: "circle" | "rounded";
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [clientError, setClientError] = useState<string | null>(null);
  const [state, formAction, pending] = useActionState(action, {});

  async function onFileChange(file: File | undefined) {
    setClientError(null);
    if (preview) {
      URL.revokeObjectURL(preview);
      setPreview(null);
    }
    if (!file) {
      return;
    }

    const prepared = await preparePhotoFile(file);
    if ("error" in prepared) {
      setClientError(prepared.error ?? "Could not use this photo.");
      if (inputRef.current) {
        inputRef.current.value = "";
      }
      return;
    }

    const transfer = new DataTransfer();
    transfer.items.add(prepared.file);
    if (inputRef.current) {
      inputRef.current.files = transfer.files;
    }
    setPreview(prepared.previewUrl);
  }

  return (
    <form action={formAction} className="grid gap-4">
      <FormMessage error={clientError ?? state.error} success={state.success} />
      {hiddenFields
        ? Object.entries(hiddenFields).map(([field, value]) => (
            <input key={field} type="hidden" name={field} value={value} />
          ))
        : null}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <PersonAvatar
          name={name}
          src={preview ?? currentUrl}
          size="lg"
          shape={shape}
        />
        <div className="grid gap-2">
          <label className="text-sm font-medium text-navy" htmlFor="photo">
            Photo
          </label>
          <input
            ref={inputRef}
            id="photo"
            name="photo"
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-secondary file:px-3 file:py-2 file:font-medium file:text-navy"
            onChange={(event) => onFileChange(event.target.files?.[0])}
          />
          <p className="text-sm text-muted-foreground">
            JPG, JPEG, PNG, or WEBP. Maximum 5 MB.
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button type="submit" variant="mint" disabled={pending}>
          {pending ? "Saving photo..." : currentUrl ? "Replace photo" : "Save photo"}
        </Button>
      </div>
    </form>
  );
}
