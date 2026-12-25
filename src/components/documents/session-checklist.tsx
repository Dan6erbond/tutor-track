import {
  Alert,
  Button,
  Checkbox,
  Chip,
  cn,
  Skeleton,
  ToggleButton,
  ToggleButtonGroup,
} from "@heroui/react";
import type { UseQueryResult } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";
import { useState } from "react";

import type { Session } from "@/lib/appwrite/rows";
import { formatMoney } from "@/lib/format";
import { sumPaid } from "@/lib/pdfme/totals";
import { formatDay, swissDay, TIME_ZONE } from "@/lib/period";

import type { SessionSelection } from "./use-session-selection";

type Grouping = "month" | "student";

const monthFormat = new Intl.DateTimeFormat(undefined, {
  month: "long",
  year: "numeric",
  timeZone: TIME_ZONE,
});

const groupLabel = ({ paidAt, student }: Session, grouping: Grouping) =>
  grouping === "student"
    ? (student?.name ?? "Deleted student")
    : paidAt
      ? monthFormat.format(new Date(paidAt))
      : "Not paid";

/** Groups in the order of the list for months, by name for students. */
function groupSessions(sessions: Session[], grouping: Grouping) {
  const byLabel = new Map<string, Session[]>();
  for (const session of sessions) {
    const label = groupLabel(session, grouping);
    byLabel.set(label, [...(byLabel.get(label) ?? []), session]);
  }
  const groups = [...byLabel].map(([label, members]) => ({ label, members }));
  return grouping === "student"
    ? groups.sort((a, b) => a.label.localeCompare(b.label))
    : groups;
}

const studentName = ({ student }: Session) => student?.name ?? "Deleted student";
const paidDay = ({ paidAt, date }: Session) => formatDay(swissDay(paidAt ?? date));

/** Up to this many sessions are shown right away; more start as closed groups with a total. */
const OPEN_LIMIT = 12;

interface SessionChecklistProps {
  /** Result of the query, or of several combined, that loaded the sessions. */
  query: Pick<
    UseQueryResult,
    "isPending" | "isError" | "isFetching" | "error"
  > & { refetch: () => unknown };
  selection: SessionSelection;
  emptyText: string;
  /** Off for the sessions of one student. */
  canGroupByStudent?: boolean;
  /** Extra note of a session, such as that another document has it already. */
  note?: (session: Session) => string | undefined;
}

/** Paid sessions in groups, with a tick for each session and each group. */
export function SessionChecklist({
  query,
  selection,
  emptyText,
  canGroupByStudent = false,
  note,
}: SessionChecklistProps) {
  const [grouping, setGrouping] = useState<Grouping>("month");
  const [toggled, setToggled] = useState<ReadonlySet<string>>(new Set());
  const { sessions } = selection;

  // Before anything else: an incomplete list must never look like a finished one.
  if (query.isError)
    return (
      <Alert status="danger">
        <Alert.Indicator />
        <Alert.Content>
          <Alert.Title>The payments could not be loaded completely</Alert.Title>
          <Alert.Description>{query.error?.message}</Alert.Description>
          <Button
            size="sm"
            variant="danger-soft"
            className="mt-3"
            isPending={query.isFetching}
            onPress={() => query.refetch()}
          >
            Try again
          </Button>
        </Alert.Content>
      </Alert>
    );
  if (query.isPending || !sessions)
    return (
      <div className="flex flex-col gap-3" aria-label="Loading the payments">
        {["first", "second", "third"].map((key) => (
          <Skeleton key={key} className="h-14 rounded-xl" />
        ))}
      </div>
    );
  if (sessions.length === 0)
    return <p className="py-6 text-center text-muted">{emptyText}</p>;

  const isOpenByDefault = sessions.length <= OPEN_LIMIT;

  return (
    <div className="flex flex-col gap-4">
      <UntickedNotice selection={selection} />
      <WithoutAmountNotice sessions={sessions} />
      {canGroupByStudent && (
        <ToggleButtonGroup
          aria-label="Group by"
          disallowEmptySelection
          fullWidth
          selectedKeys={[grouping]}
          onSelectionChange={(keys) =>
            setGrouping(keys.has("student") ? "student" : "month")
          }
        >
          <ToggleButton id="month" className="min-h-11">
            By month
          </ToggleButton>
          <ToggleButton id="student" className="min-h-11">
            <ToggleButtonGroup.Separator />
            By student
          </ToggleButton>
        </ToggleButtonGroup>
      )}
      <ul className="flex flex-col gap-2">
        {groupSessions(sessions, grouping).map(({ label, members }) => {
          const key = `${grouping} ${label}`;
          return (
            <SessionGroup
              key={key}
              label={label}
              sessions={members}
              selection={selection}
              showStudent={canGroupByStudent && grouping === "month"}
              note={note}
              isOpen={isOpenByDefault !== toggled.has(key)}
              onToggle={() => {
                const next = new Set(toggled);
                if (!next.delete(key)) next.add(key);
                setToggled(next);
              }}
            />
          );
        })}
      </ul>
    </div>
  );
}

function UntickedNotice({
  selection: { excludedCount, sessions = [], total, selectAll },
}: {
  selection: SessionSelection;
}) {
  if (excludedCount === 0) return null;
  return (
    <Alert status="warning">
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Title>
          {excludedCount} of {sessions.length} sessions{" "}
          {excludedCount === 1 ? "is" : "are"} not selected
        </Alert.Title>
        <Alert.Description>
          {formatMoney(sumPaid(sessions) - total)} will be missing from the
          document.
        </Alert.Description>
        <Button
          size="sm"
          variant="secondary"
          className="mt-3"
          onPress={selectAll}
        >
          Select all again
        </Button>
      </Alert.Content>
    </Alert>
  );
}

const LISTED = 5;

/** A payment without an amount is most likely a mistake, and the total hides it. */
function WithoutAmountNotice({ sessions }: { sessions: Session[] }) {
  const suspicious = sessions.filter(({ amountPaid }) => !amountPaid);
  if (suspicious.length === 0) return null;
  return (
    <Alert status="warning">
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Title>
          {suspicious.length === 1
            ? "1 paid session has no amount"
            : `${suspicious.length} paid sessions have no amount`}
        </Alert.Title>
        <Alert.Description>
          They add CHF 0 to the total. Check whether the amount was forgotten:
        </Alert.Description>
        <ul className="mt-1 flex flex-col">
          {suspicious.slice(0, LISTED).map((session) => (
            <li key={session.$id}>
              <Link
                to="/app/sessions/$sessionId"
                params={{ sessionId: session.$id }}
                // Leaving the page would lose the selection.
                target="_blank"
                className="inline-flex min-h-11 items-center text-sm underline"
              >
                {studentName(session)}, paid on {paidDay(session)}
              </Link>
            </li>
          ))}
        </ul>
        {suspicious.length > LISTED && (
          <p className="text-sm">
            and {suspicious.length - LISTED} more, marked in the list
          </p>
        )}
      </Alert.Content>
    </Alert>
  );
}

function SessionGroup({
  label,
  sessions,
  selection,
  showStudent,
  note,
  isOpen,
  onToggle,
}: {
  label: string;
  sessions: Session[];
  selection: SessionSelection;
  showStudent: boolean;
  note: SessionChecklistProps["note"];
  isOpen: boolean;
  onToggle: () => void;
}) {
  const selected = sessions.filter(selection.isSelected);
  const isComplete = selected.length === sessions.length;

  return (
    <li className="rounded-xl border border-separator bg-surface">
      <div className="flex items-center">
        <Checkbox
          aria-label={`Select ${label}`}
          className="shrink-0"
          isSelected={isComplete}
          isIndeterminate={!isComplete && selected.length > 0}
          onChange={(isSelected) => selection.toggle(sessions, isSelected)}
        >
          <Checkbox.Content className="flex size-12 items-center justify-center">
            <Checkbox.Control>
              <Checkbox.Indicator />
            </Checkbox.Control>
          </Checkbox.Content>
        </Checkbox>
        <button
          type="button"
          aria-expanded={isOpen}
          onClick={onToggle}
          className="flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-xl py-2 pr-4 text-left"
        >
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium">{label}</span>
            <span
              className={cn(
                "block text-sm",
                isComplete ? "text-muted" : "font-medium text-warning",
              )}
            >
              {isComplete
                ? `${sessions.length} ${sessions.length === 1 ? "session" : "sessions"}`
                : `${selected.length} of ${sessions.length} selected`}
            </span>
          </span>
          <span className="shrink-0 tabular-nums">
            {formatMoney(sumPaid(selected))}
          </span>
          <ChevronDown
            className={cn(
              "size-4 shrink-0 text-muted transition-transform motion-reduce:transition-none",
              isOpen && "rotate-180",
            )}
          />
        </button>
      </div>
      {isOpen && (
        <ul className="divide-y divide-separator border-t border-separator">
          {sessions.map((session) => (
            <SessionRow
              key={session.$id}
              session={session}
              isSelected={selection.isSelected(session)}
              onChange={(isSelected) => selection.toggle([session], isSelected)}
              showStudent={showStudent}
              note={note?.(session)}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

function SessionRow({
  session,
  isSelected,
  onChange,
  showStudent,
  note,
}: {
  session: Session;
  isSelected: boolean;
  onChange: (isSelected: boolean) => void;
  showStudent: boolean;
  note?: string;
}) {
  const { amountPaid, date, subject } = session;
  const paidOn = `Paid ${paidDay(session)}`;
  const details = [
    showStudent && paidOn,
    `Session ${formatDay(swissDay(date))}`,
    subject?.name,
    note,
  ].filter(Boolean);

  return (
    <li>
      <Checkbox
        isSelected={isSelected}
        onChange={onChange}
        className="block w-full"
      >
        <Checkbox.Content className="flex min-h-14 w-full items-center gap-0 py-2 pr-4">
          <span className="flex w-12 shrink-0 justify-center">
            <Checkbox.Control>
              <Checkbox.Indicator />
            </Checkbox.Control>
          </span>
          <span
            className={cn("min-w-0 flex-1", !isSelected && "text-muted line-through")}
          >
            <span className="block truncate">
              {showStudent ? studentName(session) : paidOn}
            </span>
            <span className="block text-sm text-muted">
              {details.join(" · ")}
            </span>
          </span>
          {amountPaid ? (
            <span className="shrink-0 pl-3 tabular-nums">
              {formatMoney(amountPaid)}
            </span>
          ) : (
            <Chip size="sm" variant="soft" color="warning" className="shrink-0">
              {amountPaid === 0 ? "CHF 0" : "No amount"}
            </Chip>
          )}
        </Checkbox.Content>
      </Checkbox>
    </li>
  );
}
