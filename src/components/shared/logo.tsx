import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { cn } from "@/lib/utils";

type LogoProps = {
  href?: string;
  inverted?: boolean;
  compact?: boolean;
  className?: string;
};

export function Logo({
  href = "/",
  inverted = false,
  compact = false,
  className,
}: LogoProps) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2.5 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        className,
      )}
      aria-label={`${BRAND.name} home`}
    >
      <span
        className={cn(
          "relative flex size-10 items-center justify-center overflow-hidden rounded-xl text-sm font-bold tracking-tight",
          inverted
            ? "bg-mint text-navy shadow-[0_0_20px_rgba(86,214,194,0.35)]"
            : "bg-navy text-mint",
        )}
        aria-hidden="true"
      >
        <span className="absolute inset-0 bg-[linear-gradient(135deg,transparent,rgba(255,255,255,0.18))]" />
        M
      </span>
      {compact ? null : (
        <span className="flex flex-col leading-none">
          <span
            className={cn(
              "text-sm font-semibold tracking-[0.16em]",
              inverted ? "text-white" : "text-navy",
            )}
          >
            {BRAND.name}
          </span>
          <span
            className={cn(
              "mt-1 text-xs",
              inverted ? "text-white/65" : "text-muted-foreground",
            )}
          >
            {BRAND.tagline}
          </span>
        </span>
      )}
    </Link>
  );
}
