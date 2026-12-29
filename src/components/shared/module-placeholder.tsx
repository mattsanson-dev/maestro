import Link from "next/link";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { buttonVariants } from "@/components/ui/button";
import { getNavItem } from "@/lib/navigation";
import { cn } from "@/lib/utils";

type ModulePlaceholderProps = {
  href: string;
};

export function ModulePlaceholder({ href }: ModulePlaceholderProps) {
  const item = getNavItem(href);

  if (!item) {
    return null;
  }

  const Icon = item.icon;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Workspace"
        title={item.label}
        description={item.description}
      />
      <EmptyState
        icon={Icon}
        title={`${item.label} is ready for the next phase`}
        description="This screen uses the shared Maestro layout. Live records, saving, and teacher data will be connected when this module is implemented. No sample classroom data is shown here."
        action={
          <Link
            href="/dashboard"
            className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
          >
            Back to Dashboard
          </Link>
        }
      />
    </div>
  );
}
