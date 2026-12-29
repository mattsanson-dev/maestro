import type { ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export function Field({
  label,
  htmlFor,
  children,
  className,
}: {
  label: string;
  htmlFor: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("grid gap-2", className)}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
    </div>
  );
}

export function TextField({
  label,
  name,
  id,
  type = "text",
  defaultValue,
  required,
  placeholder,
  autoComplete,
}: {
  label: string;
  name: string;
  id?: string;
  type?: string;
  defaultValue?: string | null;
  required?: boolean;
  placeholder?: string;
  autoComplete?: string;
}) {
  const fieldId = id ?? name;
  return (
    <Field label={label} htmlFor={fieldId}>
      <Input
        id={fieldId}
        name={name}
        type={type}
        defaultValue={defaultValue ?? ""}
        required={required}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className="h-11 bg-white"
      />
    </Field>
  );
}

export function AreaField({
  label,
  name,
  id,
  defaultValue,
  placeholder,
  rows = 4,
}: {
  label: string;
  name: string;
  id?: string;
  defaultValue?: string | null;
  placeholder?: string;
  rows?: number;
}) {
  const fieldId = id ?? name;
  return (
    <Field label={label} htmlFor={fieldId}>
      <Textarea
        id={fieldId}
        name={name}
        defaultValue={defaultValue ?? ""}
        placeholder={placeholder}
        rows={rows}
        className="bg-white"
      />
    </Field>
  );
}

export function SelectField({
  label,
  name,
  id,
  defaultValue,
  required,
  children,
}: {
  label: string;
  name: string;
  id?: string;
  defaultValue?: string | null;
  required?: boolean;
  children: ReactNode;
}) {
  const fieldId = id ?? name;
  return (
    <Field label={label} htmlFor={fieldId}>
      <select
        id={fieldId}
        name={name}
        defaultValue={defaultValue ?? ""}
        required={required}
        className="h-11 w-full rounded-lg border border-input bg-white px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {children}
      </select>
    </Field>
  );
}

export function FormMessage({
  error,
  success,
}: {
  error?: string;
  success?: string;
}) {
  if (!error && !success) {
    return null;
  }

  return (
    <p
      className={cn(
        "rounded-xl px-3 py-2 text-sm",
        error ? "bg-destructive/10 text-destructive" : "bg-mint/15 text-navy",
      )}
      role={error ? "alert" : "status"}
    >
      {error ?? success}
    </p>
  );
}
