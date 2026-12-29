import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function NotFound() {
  return (
    <main className="relative flex flex-1 flex-col items-center justify-center overflow-hidden bg-[#0b1424] px-4 py-24 text-center text-white">
      <div className="maestro-grid pointer-events-none absolute inset-0 opacity-40" />
      <div className="relative">
        <p className="maestro-kicker">Page not found</p>
        <h1 className="mt-4 text-3xl font-semibold">This page is not available</h1>
        <p className="mt-3 max-w-md text-base leading-7 text-white/70">
          The link may be outdated. Return home or open the teacher workspace
          layout.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            href="/"
            className={cn(buttonVariants({ variant: "mint", size: "lg" }))}
          >
            Go home
          </Link>
          <Link
            href="/dashboard"
            className={cn(
              buttonVariants({ variant: "outline", size: "lg" }),
              "border-white/15 bg-transparent text-white hover:bg-white/10 hover:text-white",
            )}
          >
            Open workspace
          </Link>
        </div>
      </div>
    </main>
  );
}
