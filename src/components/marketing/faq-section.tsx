"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { SectionHeading } from "@/components/shared/section-heading";

const FAQ_ITEMS = [
  {
    value: "what",
    question: "What is Maestro.Online?",
    answer:
      "Maestro.Online is a personal teaching workspace for one teacher. It keeps students, classes, attendance, grades, lessons, and documents in one organized place.",
  },
  {
    value: "who",
    question: "Who is it for?",
    answer:
      "It is designed for individual teachers who want a simple way to manage daily teaching work without learning complicated software.",
  },
  {
    value: "trial",
    question: "Is there a free trial?",
    answer:
      "Yes. Every teacher can start with a 14-day free trial. After the trial, Basic is PHP 199 per month and Plus is PHP 299 per month.",
  },
  {
    value: "plans",
    question: "What is the difference between Basic and Plus?",
    answer:
      "Basic includes the dashboard, classroom, attendance, gradebook, calendar, notifications, and basic reports. Plus adds Maestro Snap, advanced assessments, Maestro Docs, advanced reports, and premium productivity tools.",
  },
  {
    value: "phone",
    question: "Can I use it on my phone?",
    answer:
      "Yes. The layout is designed for desktop, tablet, and mobile so common teaching tasks stay easy to reach.",
  },
  {
    value: "skills",
    question: "Do I need technical skills?",
    answer:
      "No. Maestro.Online is simple by design. Common tasks are kept short, labels are clear, and calculations are automatic.",
  },
] as const;

export function FaqSection() {
  return (
    <section id="faq" className="py-20">
      <div className="maestro-container">
        <SectionHeading
          tone="dark"
          eyebrow="FAQ"
          title="Simple answers for teachers"
          description="Clear information before you start your workspace."
        />
        <Accordion className="maestro-panel mx-auto mt-10 max-w-3xl px-4">
          {FAQ_ITEMS.map((item) => (
            <AccordionItem
              key={item.value}
              value={item.value}
              className="border-white/10"
            >
              <AccordionTrigger className="py-4 text-base text-white hover:no-underline">
                {item.question}
              </AccordionTrigger>
              <AccordionContent className="text-base leading-7 text-white/65">
                {item.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
