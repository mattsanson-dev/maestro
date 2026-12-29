import { initialsFor } from "@/lib/photos/urls";
import { cn } from "@/lib/utils";

export function PersonAvatar({
  name,
  src,
  size = "md",
  shape = "circle",
}: {
  name: string;
  src?: string | null;
  size?: "sm" | "md" | "lg";
  shape?: "circle" | "rounded";
}) {
  const sizeClass =
    size === "lg" ? "size-24 text-2xl" : size === "sm" ? "size-10 text-sm" : "size-14 text-base";
  const shapeClass = shape === "rounded" ? "rounded-2xl" : "rounded-full";

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden bg-navy font-semibold text-mint",
        sizeClass,
        shapeClass,
      )}
    >
      {src ? (
        // Local authenticated photo routes are not compatible with next/image optimization.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="size-full object-cover" />
      ) : (
        <span aria-hidden="true">{initialsFor(name) || "?"}</span>
      )}
    </span>
  );
}
