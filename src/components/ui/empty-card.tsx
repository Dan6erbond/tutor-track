import { Card } from "@heroui/react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

interface EmptyCardProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  /** Actions below the text. */
  children?: ReactNode;
}

export function EmptyCard({
  icon: Icon,
  title,
  description,
  children,
}: EmptyCardProps) {
  return (
    <Card className="flex flex-col items-center gap-6 border-2 border-dashed border-border bg-transparent py-16 shadow-none sm:py-24 text-center">
      <Icon className="size-12 text-accent" />
      <div className="max-w-full space-y-2 wrap-anywhere">
        <h3 className="title-section">{title}</h3>
        {description && <p className="text-muted">{description}</p>}
      </div>
      {children}
    </Card>
  );
}
