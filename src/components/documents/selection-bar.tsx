import { cn } from "@heroui/react";
import type { ReactNode } from "react";

import { formatMoney } from "@/lib/format";
import { formatPeriod, type Period } from "@/lib/period";

import type { SessionSelection } from "./use-session-selection";

interface SelectionBarProps {
  selection: SessionSelection;
  period: Period | null;
  className?: string;
  /** The submit button. */
  children: ReactNode;
}

/** Number, total and period of the selection; stays in view while the list scrolls. */
export function SelectionBar({
  selection: { sessions, selected, total, excludedCount },
  period,
  className,
  children,
}: SelectionBarProps) {
  return (
    <div
      className={cn(
        "sticky z-20 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-3xl border border-separator bg-surface p-4 shadow-lg",
        className,
      )}
    >
      {/* Announced as it changes, for people who cannot see the numbers move. */}
      <div aria-live="polite" className="min-w-0">
        <p className="text-xl font-semibold tabular-nums">
          {sessions ? formatMoney(total) : "…"}
        </p>
        <p className="text-sm text-muted">
          {sessions
            ? `${selected.length} ${selected.length === 1 ? "session" : "sessions"}`
            : "Loading payments"}
          {excludedCount > 0 && (
            <span className="font-medium text-warning">
              {" "}
              ({excludedCount} not selected)
            </span>
          )}
          {period && (
            <span className="block sm:inline sm:before:content-['_·_']">
              {formatPeriod(period)}
            </span>
          )}
        </p>
      </div>
      {children}
    </div>
  );
}
