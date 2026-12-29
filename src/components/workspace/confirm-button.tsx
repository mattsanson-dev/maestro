"use client";

import { Button } from "@/components/ui/button";

export function ConfirmButton({
  label,
  confirmMessage,
  variant = "ghost",
}: {
  label: string;
  confirmMessage: string;
  variant?: "ghost" | "destructive" | "outline";
}) {
  return (
    <Button
      type="submit"
      variant={variant}
      size="sm"
      onClick={(event) => {
        if (!window.confirm(confirmMessage)) {
          event.preventDefault();
        }
      }}
    >
      {label}
    </Button>
  );
}
