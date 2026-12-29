import type { ReactNode } from "react";
import { Logo } from "@/components/shared/logo";
import { SkipLink } from "@/components/layout/skip-link";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-full flex-1 flex-col overflow-hidden bg-[#0b1424] text-white">
      <div className="maestro-grid pointer-events-none absolute inset-0 opacity-50" />
      <SkipLink />
      <header className="relative border-b border-white/10 bg-[#0b1424]/80 backdrop-blur-xl">
        <div className="maestro-container flex h-18 items-center py-3">
          <Logo inverted />
        </div>
      </header>
      <main
        id="main-content"
        className="maestro-container relative flex flex-1 items-center justify-center py-12"
      >
        {children}
      </main>
    </div>
  );
}
