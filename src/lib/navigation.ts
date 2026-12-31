import type { LucideIcon } from "lucide-react";
import {
  Bell,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  FileText,
  GraduationCap,
  LayoutDashboard,
  NotebookPen,
  RefreshCw,
  ScanLine,
  Settings,
  UserRound,
  Users,
  WalletCards,
  BarChart3,
} from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  description: string;
  icon: LucideIcon;
  group: "workspace" | "personal";
  mobilePrimary?: boolean;
};

export const MARKETING_NAV = [
  { href: "/#features", label: "Features" },
  { href: "/#maestro-snap", label: "Maestro Snap" },
  { href: "/#how-it-works", label: "How It Works" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/#faq", label: "FAQ" },
] as const;

export const WORKSPACE_NAV: NavItem[] = [
  {
    href: "/dashboard",
    label: "Dashboard",
    description: "See today's teaching overview.",
    icon: LayoutDashboard,
    group: "workspace",
    mobilePrimary: true,
  },
  {
    href: "/classroom",
    label: "My Classroom",
    description: "Manage subjects, classes, and students.",
    icon: Users,
    group: "workspace",
    mobilePrimary: true,
  },
  {
    href: "/attendance",
    label: "Smart Attendance",
    description: "Take attendance quickly for each class.",
    icon: ClipboardCheck,
    group: "workspace",
    mobilePrimary: true,
  },
  {
    href: "/gradebook",
    label: "Gradebook",
    description: "Record scores and review class performance.",
    icon: GraduationCap,
    group: "workspace",
    mobilePrimary: true,
  },
  {
    href: "/maestro-snap",
    label: "Maestro Snap",
    description: "Scan lesson materials, questions, and answer sheets.",
    icon: ScanLine,
    group: "workspace",
  },
  {
    href: "/assessments",
    label: "Assessment Studio",
    description: "Create quizzes, exams, and answer keys.",
    icon: NotebookPen,
    group: "workspace",
  },
  {
    href: "/maestro-docs",
    label: "Maestro Docs",
    description: "Write and organize teaching documents.",
    icon: FileText,
    group: "workspace",
  },
  {
    href: "/lesson-planner",
    label: "Lesson Planner",
    description: "Plan daily and weekly lessons.",
    icon: BookOpen,
    group: "workspace",
  },
  {
    href: "/calendar",
    label: "Calendar",
    description: "Track classes, exams, and reminders.",
    icon: CalendarDays,
    group: "workspace",
  },
  {
    href: "/reports",
    label: "Reports Center",
    description: "Review attendance, grades, and class reports.",
    icon: BarChart3,
    group: "workspace",
  },
  {
    href: "/notifications",
    label: "Notifications",
    description: "See reminders and important updates.",
    icon: Bell,
    group: "personal",
  },
  {
    href: "/profile",
    label: "My Profile",
    description: "Update your teacher information.",
    icon: UserRound,
    group: "personal",
  },
  {
    href: "/subscription",
    label: "Subscription",
    description: "Review your plan, student capacity, and payments.",
    icon: WalletCards,
    group: "personal",
  },
  {
    href: "/settings",
    label: "Settings",
    description: "Adjust workspace preferences.",
    icon: Settings,
    group: "personal",
  },
  {
    href: "/offline-center",
    label: "Offline and Sync Center",
    description: "Check offline status and pending changes.",
    icon: RefreshCw,
    group: "personal",
  },
];

export const WORKSPACE_NAV_GROUPS = {
  workspace: WORKSPACE_NAV.filter((item) => item.group === "workspace"),
  personal: WORKSPACE_NAV.filter((item) => item.group === "personal"),
  mobilePrimary: WORKSPACE_NAV.filter((item) => item.mobilePrimary),
} as const;

export function getNavItem(pathname: string): NavItem | undefined {
  return WORKSPACE_NAV.find(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
  );
}
