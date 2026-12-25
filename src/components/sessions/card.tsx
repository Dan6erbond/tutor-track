import { Button, Card, Chip, cn, Tooltip } from "@heroui/react";
import { useMutation } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { BookOpen, Check, ChevronRight, Clock } from "lucide-react";

import { useDb } from "@/hooks/use-db";
import type { Session } from "@/lib/appwrite/rows";
import {
  formatDayOfMonth,
  formatMonth,
  formatTime,
  formatWeekday,
} from "@/lib/format";
import { SESSION_STATUS, sessionStatus } from "@/lib/session-status";
import { sessionMutations } from "@/mutations/sessions";

interface SessionCardProps {
  session: Session;
  /** What the card is titled with; "date" where every session is of the same student. */
  title?: "student" | "date";
}

export function SessionCard({ session, title = "student" }: SessionCardProps) {
  const setStatus = useMutation(sessionMutations.setStatus(useDb(), session.$id));
  const status = sessionStatus(session);
  const { label, color, text } = SESSION_STATUS[status];
  const studentName = session.student?.name ?? "Unknown student";
  // Names the row in link and button labels, which screen readers list without their context.
  const description = `session with ${studentName} on ${formatWeekday(session.date)}`;

  return (
    <Card className="stretched-card @container p-4 sm:p-5">
      <div className="flex items-center gap-3 @md:gap-5">
        <div className="hidden size-14 shrink-0 flex-col items-center justify-center rounded-xl border border-separator @md:flex">
          <span className={cn("text-xs font-semibold uppercase", text)}>
            {formatMonth(session.date)}
          </span>
          <span className="text-xl font-semibold tabular-nums">
            {formatDayOfMonth(session.date)}
          </span>
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          {/* A long name takes the whole line and moves the status below it. */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="max-w-full truncate title-card">
              <Link
                to="/app/sessions/$sessionId"
                params={{ sessionId: session.$id }}
                aria-label={`Open ${description}`}
                className="stretched-link"
              >
                {title === "date" ? formatWeekday(session.date) : studentName}
              </Link>
            </h3>
            <Chip size="sm" variant="soft" color={color}>
              {label}
            </Chip>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
            <span className="flex items-center gap-1.5">
              <Clock className="size-4 shrink-0 text-accent" />
              {title === "student" && (
                <span className="@md:hidden">{formatWeekday(session.date)},</span>
              )}
              {formatTime(session.date)}
              {!!session.duration && ` (${session.duration} min)`}
            </span>
            <span className="flex min-w-0 items-center gap-1.5">
              <BookOpen className="size-4 shrink-0 text-accent" />
              <span className="truncate">
                {session.subject?.name ?? "No subject"}
              </span>
            </span>
          </div>
        </div>

        {status === "scheduled" && (
          <div className="stretched-actions">
            <Tooltip closeDelay={0}>
              <Button
                isIconOnly
                variant="secondary"
                aria-label={`Mark ${description} as completed`}
                className="text-success"
                isPending={setStatus.isPending}
                onPress={() => setStatus.mutate("completed")}
              >
                <Check className="size-5" />
              </Button>
              <Tooltip.Content>Mark as completed</Tooltip.Content>
            </Tooltip>
          </div>
        )}
        <ChevronRight className="hidden size-5 shrink-0 text-muted @md:block" />
      </div>
    </Card>
  );
}
