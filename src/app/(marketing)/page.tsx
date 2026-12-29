import Link from "next/link";
import {
  Bell,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  FileText,
  GraduationCap,
  ScanLine,
  Users,
} from "lucide-react";
import { FaqSection } from "@/components/marketing/faq-section";
import { HeroSection } from "@/components/marketing/hero-section";
import { SectionHeading } from "@/components/shared/section-heading";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { SUBSCRIPTION_PLANS } from "@/lib/brand";
import { cn } from "@/lib/utils";

const FEATURES = [
  {
    icon: Users,
    title: "My Classroom",
    description: "Keep subjects, classes, and students organized in one place.",
  },
  {
    icon: ClipboardCheck,
    title: "Smart Attendance",
    description: "Mark present, absent, late, or excused in a few taps.",
  },
  {
    icon: GraduationCap,
    title: "Gradebook",
    description: "Record scores and let Maestro calculate grades for you.",
  },
  {
    icon: BookOpen,
    title: "Lesson Planner",
    description: "Plan daily and weekly lessons without extra paperwork.",
  },
  {
    icon: FileText,
    title: "Maestro Docs",
    description: "Write worksheets, exams, and class documents in one workspace.",
  },
  {
    icon: CalendarDays,
    title: "Calendar",
    description: "See classes, exams, deadlines, and reminders together.",
  },
  {
    icon: ScanLine,
    title: "Maestro Snap",
    description: "Scan lesson materials and questions, then review the text.",
  },
  {
    icon: Bell,
    title: "Notifications",
    description: "Get reminders for classes, grading, and upcoming exams.",
  },
] as const;

const STEPS = [
  {
    step: "01",
    title: "Create your teacher account",
    description: "Start your 14-day free trial and set up a simple profile.",
  },
  {
    step: "02",
    title: "Add your classes and students",
    description: "Create subjects, classes, and student lists in a few steps.",
  },
  {
    step: "03",
    title: "Teach from one workspace",
    description:
      "Take attendance, record grades, plan lessons, and review reports.",
  },
] as const;

export default function HomePage() {
  return (
    <div className="bg-[#0b1424] text-white">
      <HeroSection />

      <section id="features" className="relative py-20">
        <div className="maestro-container">
          <SectionHeading
            tone="dark"
            eyebrow="Features"
            title="Everything a teacher needs, kept simple"
            description="Each tool is designed for daily classroom work, with clear labels and short steps."
          />
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <article
                  key={feature.title}
                  className="maestro-panel p-5 transition-colors hover:border-mint/30"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex size-11 items-center justify-center rounded-xl border border-mint/20 bg-mint/10 text-mint">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <span className="text-xs tracking-[0.18em] text-white/35">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-white">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-white/65">
                    {feature.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section id="maestro-snap" className="relative py-20">
        <div className="maestro-container">
          <div className="maestro-panel grid items-center gap-10 overflow-hidden p-6 lg:grid-cols-2 lg:p-10">
            <div>
              <p className="maestro-kicker">Maestro Snap</p>
              <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
                Turn paper into organized teaching work
              </h2>
              <p className="mt-4 text-base leading-7 text-white/70">
                Photograph a lesson page, quiz, or answer sheet. Review the
                extracted text, correct anything that looks wrong, and save it to
                your workspace.
              </p>
              <ul className="mt-6 space-y-3 text-sm text-white/75">
                <li className="rounded-xl border border-white/10 bg-white/5 px-4 py-3">
                  Scan lesson materials and keep the text editable.
                </li>
                <li className="rounded-xl border border-white/10 bg-white/5 px-4 py-3">
                  Extract questions from an existing quiz or exam.
                </li>
                <li className="rounded-xl border border-white/10 bg-white/5 px-4 py-3">
                  Check answer sheets, then approve scores yourself.
                </li>
              </ul>
            </div>
            <div className="rounded-3xl border border-mint/20 bg-[#0b1424] p-6">
              <p className="text-sm font-medium text-mint">Scan workflow</p>
              <ol className="mt-4 space-y-3">
                {[
                  "Open the camera or upload a photo.",
                  "Review the extracted text.",
                  "Edit any mistakes.",
                  "Save the material to your class.",
                ].map((step, index) => (
                  <li
                    key={step}
                    className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white/75"
                  >
                    <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-mint text-xs font-semibold text-navy">
                      {index + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="py-20">
        <div className="maestro-container">
          <SectionHeading
            tone="dark"
            eyebrow="How It Works"
            title="Three simple steps"
            description="Maestro.Online is built so teachers can start quickly."
          />
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {STEPS.map((item) => (
              <article key={item.step} className="maestro-panel p-6">
                <p className="text-sm font-semibold tracking-[0.18em] text-mint">
                  {item.step}
                </p>
                <h3 className="mt-3 text-xl font-semibold text-white">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-white/65">
                  {item.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="pricing" className="py-20">
        <div className="maestro-container">
          <SectionHeading
            tone="dark"
            eyebrow="Pricing"
            title="One teacher. One workspace. One subscription."
            description="Start with a 14-day free trial. You are never charged separately per subject, class, or student."
          />
          <div className="mt-12 grid gap-5 lg:grid-cols-3">
            <article className="maestro-panel flex flex-col p-6">
              <Badge className="bg-white/10 text-white">Trial</Badge>
              <h3 className="mt-4 text-2xl font-semibold">
                {SUBSCRIPTION_PLANS.trial.name}
              </h3>
              <p className="mt-3 text-4xl font-semibold">
                {`PHP ${SUBSCRIPTION_PLANS.trial.pricePhp}`}
              </p>
              <p className="mt-2 text-sm text-white/65">
                Full workspace access for 14 days.
              </p>
            </article>
            <article className="maestro-panel flex flex-col p-6">
              <Badge className="bg-white/10 text-white">Basic</Badge>
              <h3 className="mt-4 text-2xl font-semibold">
                {SUBSCRIPTION_PLANS.basic.name}
              </h3>
              <p className="mt-3 text-4xl font-semibold">
                {`PHP ${SUBSCRIPTION_PLANS.basic.pricePhp}`}
                <span className="text-base font-medium text-white/55">
                  /month
                </span>
              </p>
              <ul className="mt-5 space-y-2 text-sm text-white/70">
                <li>Dashboard, classroom, and students</li>
                <li>Attendance and gradebook</li>
                <li>Calendar, notifications, and basic reports</li>
              </ul>
            </article>
            <article className="maestro-panel maestro-glow flex flex-col border-mint/30 p-6">
              <Badge className="bg-mint text-navy">Plus</Badge>
              <h3 className="mt-4 text-2xl font-semibold">
                {SUBSCRIPTION_PLANS.plus.name}
              </h3>
              <p className="mt-3 text-4xl font-semibold">
                {`PHP ${SUBSCRIPTION_PLANS.plus.pricePhp}`}
                <span className="text-base font-medium text-white/55">
                  /month
                </span>
              </p>
              <ul className="mt-5 space-y-2 text-sm text-white/70">
                <li>Everything in Basic</li>
                <li>Maestro Snap and Maestro Docs</li>
                <li>Advanced assessments and reports</li>
              </ul>
            </article>
          </div>
        </div>
      </section>

      <FaqSection />

      <section className="py-20">
        <div className="maestro-container">
          <div className="maestro-panel maestro-glow px-6 py-12 text-center sm:px-12">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Start organizing your teaching today
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-white/70">
              Create your workspace, add your first class, and keep daily
              teaching work in one simple place.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/register"
                className={cn(buttonVariants({ variant: "mint", size: "lg" }))}
              >
                Start Your 14-Day Free Trial
              </Link>
              <Link
                href="/#features"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white",
                )}
              >
                Explore Features
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
