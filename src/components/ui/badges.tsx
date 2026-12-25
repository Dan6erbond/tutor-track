import { cn } from "@heroui/react";

import { initials } from "@/lib/format";

const SIZES = {
  sm: "size-8 rounded-lg text-sm",
  md: "size-12 rounded-xl text-lg",
  lg: "size-14 rounded-xl text-2xl",
};

interface BadgeProps {
  name: string | null | undefined;
  size?: keyof typeof SIZES;
}

const base = "flex shrink-0 items-center justify-center font-semibold";

/** Square with the first letter of a student's name. */
export function InitialBadge({ name, size = "md" }: BadgeProps) {
  return (
    <div className={cn(base, SIZES[size], "bg-accent text-accent-foreground")}>
      {initials(name)}
    </div>
  );
}

/** Square with the first letter of a subject in its own colour. */
export function ColorBadge({
  name,
  color,
  size = "md",
}: BadgeProps & { color: string | null }) {
  return (
    <div
      className={cn(base, SIZES[size], "bg-accent text-white")}
      style={{ backgroundColor: color ?? undefined }}
    >
      {initials(name)}
    </div>
  );
}
