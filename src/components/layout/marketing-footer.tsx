import Link from "next/link";
import { Logo } from "@/components/shared/logo";
import { BRAND } from "@/lib/brand";
import { MARKETING_NAV } from "@/lib/navigation";

export function MarketingFooter() {
  return (
    <footer className="border-t border-white/10 bg-[#08101c] text-white">
      <div className="maestro-container grid gap-10 py-12 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo inverted />
          <p className="mt-4 max-w-sm text-sm leading-6 text-white/65">
            {BRAND.description} {BRAND.philosophy}
          </p>
        </div>
        <div>
          <h2 className="text-xs font-semibold tracking-[0.18em] text-mint uppercase">
            Explore
          </h2>
          <ul className="mt-4 space-y-2">
            {MARKETING_NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="text-sm text-white/70 transition-colors hover:text-mint"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="text-xs font-semibold tracking-[0.18em] text-mint uppercase">
            Account
          </h2>
          <ul className="mt-4 space-y-2">
            <li>
              <Link
                href="/login"
                className="text-sm text-white/70 transition-colors hover:text-mint"
              >
                Log in
              </Link>
            </li>
            <li>
              <Link
                href="/register"
                className="text-sm text-white/70 transition-colors hover:text-mint"
              >
                Start free trial
              </Link>
            </li>
            <li>
              <Link
                href="/dashboard"
                className="text-sm text-white/70 transition-colors hover:text-mint"
              >
                Workspace layout
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="maestro-container flex flex-col gap-2 py-5 text-sm text-white/50 sm:flex-row sm:items-center sm:justify-between">
          <p>© {BRAND.name}</p>
          <p>{BRAND.tagline}</p>
        </div>
      </div>
    </footer>
  );
}
