import { Chip } from "@heroui/react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

interface PageHeaderProps {
  icon: LucideIcon;
  title: string;
  description: string;
  /** Number of records, shown once it is loaded. */
  count?: number;
  /** Primary action of the page. */
  children?: ReactNode;
}

export function PageHeader({
  icon: Icon,
  title,
  description,
  count,
  children,
}: PageHeaderProps) {
  return (
    <header className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
      <div className="space-y-2">
        <h1 className="flex items-center gap-3 title-page">
          <Icon className="size-7 text-accent" />
          {title}
          {count !== undefined && (
            <Chip variant="soft" color="accent" className="tabular-nums">
              {count}
            </Chip>
          )}
        </h1>
        <p className="text-muted">{description}</p>
      </div>
      {children}
    </header>
  );
}
