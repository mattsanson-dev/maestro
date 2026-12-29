"use client";

import { useActionState, useRef } from "react";
import { updateProfileAction, type ActionState } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { FormMessage, TextField } from "@/components/shared/form-fields";
import type { SessionUser } from "@/lib/auth/types";

const initial: ActionState = {};

export function ProfileForm({ user }: { user: SessionUser }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState(updateProfileAction, initial);

  return (
    <form ref={formRef} action={action} className="grid gap-4">
      <FormMessage error={state.error} success={state.success} />
      <div className="grid gap-4 md:grid-cols-2">
        <TextField
          label="Full name"
          name="fullName"
          defaultValue={user.fullName}
          required
        />
        <TextField
          label="Display name"
          name="displayName"
          defaultValue={user.displayName}
          required
        />
        <TextField
          label="Contact number"
          name="contact"
          defaultValue={user.contact}
        />
        <TextField
          label="School or institution"
          name="school"
          defaultValue={user.school}
        />
        <TextField
          label="Teaching position"
          name="position"
          defaultValue={user.position}
        />
        <TextField
          label="Specialization"
          name="specialization"
          defaultValue={user.specialization}
        />
        <TextField
          label="Grade levels handled"
          name="gradeLevels"
          defaultValue={user.gradeLevels}
          placeholder="Grade 7, Grade 8"
        />
        <TextField
          label="Teaching subjects"
          name="teachingSubjects"
          defaultValue={user.teachingSubjects}
        />
        <TextField
          label="Timezone"
          name="timezone"
          defaultValue={user.timezone}
        />
      </div>
      <div className="flex flex-wrap gap-3">
        <Button type="submit" variant="mint" disabled={pending}>
          {pending ? "Saving..." : "Save Changes"}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => formRef.current?.reset()}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
