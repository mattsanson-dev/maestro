"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/shared/logo";
import { WORKSPACE_NAV_GROUPS } from "@/lib/navigation";
import { cn } from "@/lib/utils";

export function WorkspaceSidebar() {
  const pathname = usePathname();

  return (
    <aside className="relative hidden w-72 shrink-0 flex-col overflow-hidden border-r border-white/10 bg-sidebar text-sidebar-foreground lg:flex">
      <div className="maestro-grid pointer-events-none absolute inset-0 opacity-30" />
      <div className="relative border-b border-sidebar-border px-5 py-5">
        <Logo href="/dashboard" inverted />
      </div>
      <nav
        className="relative flex-1 space-y-6 overflow-y-auto px-3 py-5"
        aria-label="Workspace"
      >
        <NavGroup
          title="Main Workspace"
          items={WORKSPACE_NAV_GROUPS.workspace}
          pathname={pathname}
        />
        <NavGroup
          title="Personal"
          items={WORKSPACE_NAV_GROUPS.personal}
          pathname={pathname}
        />
      </nav>
    </aside>
  );
}

function NavGroup({
  title,
  items,
  pathname,
}: {
  title: string;
  items: typeof WORKSPACE_NAV_GROUPS.workspace;
  pathname: string;
}) {
  return (
    <div>
      <p className="px-3 text-[11px] font-semibold tracking-[0.18em] text-mint/70 uppercase">
        {title}
      </p>
      <ul className="mt-2 space-y-1">
        {items.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className={cn(
                  "flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-mint text-navy shadow-[0_0_20px_rgba(86,214,194,0.22)]"
                    : "text-white/75 hover:bg-sidebar-accent hover:text-white",
                )}
                aria-current={active ? "page" : undefined}
              >
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
