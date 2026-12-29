import Link from "next/link";
import { logoutAction } from "@/app/actions/auth";
import { Button, buttonVariants } from "@/components/ui/button";
import { PersonAvatar } from "@/components/workspace/person-avatar";
import type { SessionUser } from "@/lib/auth/types";
import { teacherPhotoUrl } from "@/lib/photos/urls";
import { cn } from "@/lib/utils";

export function WorkspaceHeader({
  user,
  unreadCount,
}: {
  user: SessionUser;
  unreadCount: number;
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-border/80 bg-white/80 backdrop-blur-xl">
      <div className="flex min-h-16 items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/profile" className="flex min-w-0 items-center gap-3">
          <PersonAvatar
            name={user.fullName}
            src={teacherPhotoUrl(user.photoPath)}
            size="sm"
          />
          <div className="min-w-0">
            <p className="text-[11px] font-semibold tracking-[0.18em] text-mint-foreground/70 uppercase">
              Command workspace
            </p>
            <p className="truncate text-sm font-medium text-navy">
              {user.displayName}
              {user.school ? ` · ${user.school}` : ""}
            </p>
          </div>
        </Link>
        <div className="flex items-center gap-2">
          <Link
            href="/notifications"
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            Alerts{unreadCount > 0 ? ` (${unreadCount})` : ""}
          </Link>
          <form action={logoutAction}>
            <Button type="submit" variant="outline">
              Log out
            </Button>
          </form>
        </div>
      </div>
    </header>
  );
}
