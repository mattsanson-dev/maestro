import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function HeroSection() {
  return (
    <section className="relative overflow-hidden bg-[#0b1424] text-white">
      <div className="maestro-grid absolute inset-0 opacity-70" />
      <div className="absolute top-10 left-1/2 size-72 -translate-x-1/2 rounded-full bg-mint/15 blur-3xl" />
      <div className="maestro-container relative grid items-center gap-12 py-16 lg:grid-cols-[1.05fr_0.95fr] lg:py-24">
        <div>
          <p className="maestro-kicker">Teach Smarter. Achieve More.</p>
          <h1 className="mt-5 text-4xl font-semibold tracking-tight sm:text-5xl lg:text-[3.4rem] lg:leading-[1.05]">
            YOUR TEACHING.
            <span className="mt-2 block text-mint">ONE ORGANIZED WORKSPACE.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-white/70">
            Manage your students, classes, attendance, grades, lesson plans, and
            teaching materials in one simple platform.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/register"
              className={cn(buttonVariants({ variant: "mint", size: "lg" }))}
            >
              Start Your 14-Day Free Trial
              <ArrowRight className="size-4" />
            </Link>
            <Link
              href="/#features"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "border-white/15 bg-white/5 text-white hover:bg-white/10 hover:text-white",
              )}
            >
              Explore Features
            </Link>
          </div>
        </div>
        <DashboardPreview />
      </div>
    </section>
  );
}

function DashboardPreview() {
  return (
    <div
      className="maestro-panel maestro-glow overflow-hidden"
      aria-label="Product dashboard preview"
    >
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <div>
          <p className="text-xs tracking-[0.16em] text-mint uppercase">
            Maestro.Online
          </p>
          <p className="text-sm font-medium text-white">Teacher workspace preview</p>
        </div>
        <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/70">
          Layout only
        </span>
      </div>
      <div className="grid gap-3 p-4 sm:grid-cols-3">
        {["Students", "Classes", "Subjects"].map((label) => (
          <div
            key={label}
            className="rounded-2xl border border-white/10 bg-white/5 p-4"
          >
            <p className="text-xs text-white/55">{label}</p>
            <p className="mt-2 text-sm font-medium text-white">Ready after setup</p>
          </div>
        ))}
      </div>
      <div className="grid gap-3 px-4 pb-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
          <p className="text-sm font-medium text-white">Today&apos;s schedule</p>
          <p className="mt-2 text-sm leading-6 text-white/60">
            Class times will appear here from your calendar.
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
          <p className="text-sm font-medium text-white">Quick actions</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {["Attendance", "Gradebook", "Lesson"].map((action) => (
              <span
                key={action}
                className="rounded-full border border-mint/20 bg-mint/10 px-3 py-1 text-xs font-medium text-mint"
              >
                {action}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
