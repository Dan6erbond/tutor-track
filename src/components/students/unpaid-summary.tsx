import { Card } from "@heroui/react";
import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";

import { InitialBadge } from "@/components/ui/badges";
import type { UnpaidTotal } from "@/lib/billing";
import { formatHours, formatMoney } from "@/lib/format";

const countSessions = (count: number) =>
  `${count} ${count === 1 ? "session" : "sessions"}`;

/** Number, hours and amount of a student's unpaid sessions; says when the amount is not the whole one. */
export function UnpaidSummary({
  total: { sessions, minutes, amount, withoutAmount },
}: {
  total: UnpaidTotal;
}) {
  return (
    <div className="text-sm text-muted">
      <p>
        {countSessions(sessions)} · {formatHours(minutes)}
      </p>
      <p className="font-semibold text-foreground tabular-nums">
        {amount === null
          ? "Amount unknown"
          : withoutAmount > 0
            ? `At least ${formatMoney(amount)}`
            : formatMoney(amount)}
      </p>
      {withoutAmount > 0 && (
        <p>
          {amount !== null && "Incomplete: "}
          {countSessions(withoutAmount)} without hourly rate or duration
        </p>
      )}
    </div>
  );
}

/** What one student still has to pay; a click opens their unpaid sessions. */
export function UnpaidStudentCard({ total }: { total: UnpaidTotal }) {
  const { student } = total;
  return (
    <Card className="stretched-card flex flex-row items-center gap-4 p-4">
      <InitialBadge name={student?.name} />
      <div className="min-w-0 flex-1">
        <h3 className="truncate title-card">
          {student ? (
            <Link
              to="/app/students/$studentId"
              params={{ studentId: student.$id }}
              search={{ tab: "unpaid" }}
              className="stretched-link"
            >
              {student.name}
            </Link>
          ) : (
            <Link
              to="/app/sessions"
              search={{ filter: "unpaid" }}
              className="stretched-link"
            >
              Unknown student
            </Link>
          )}
        </h3>
        <UnpaidSummary total={total} />
      </div>
      <ChevronRight className="size-5 shrink-0 text-muted" />
    </Card>
  );
}
