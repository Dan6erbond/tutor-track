import {
  getLocalTimeZone,
  parseAbsolute,
  toCalendarDateTime,
  toZoned,
} from "@internationalized/date";

import type { Session } from "@/lib/appwrite/rows";
import type { RowId } from "@/lib/schemas/common";
import { sessionStatus } from "@/lib/session-status";

/** When a session takes place: its start and its length in minutes. */
export type Schedule = Pick<Session, "date" | "duration">;

/** One step of a drag in the calendar, in minutes. */
export const SNAP_MINUTES = 15;

/** Distance of a drag on the calendar grid, which shows wall clock time. */
interface GridDistance {
  days: number;
  milliseconds: number;
}

export interface ScheduleChange {
  id: RowId<"tutoring_sessions">;
  from: Schedule;
  to: Schedule;
  isUndo?: boolean;
}

/** Completed, cancelled and paid sessions are records of what happened, so they stay where they are. */
export const isMovable = (
  session: Pick<Session, "completedAt" | "cancelledAt" | "paidAt">,
) => sessionStatus(session) === "scheduled" && !session.paidAt;

/** Shifts the clock on the wall, so a move by days keeps the time when the clocks change in between. */
const shift = (
  iso: string,
  { days, milliseconds }: GridDistance,
  timeZone: string,
) =>
  toZoned(
    toCalendarDateTime(parseAbsolute(iso, timeZone)).add({
      days,
      milliseconds,
    }),
    timeZone,
  );

export const moveSchedule = (
  { date, duration }: Schedule,
  distance: GridDistance,
  timeZone = getLocalTimeZone(),
): Schedule => ({
  date: shift(date, distance, timeZone).toAbsoluteString(),
  duration,
});

/** Moves the end; the start stays exactly as stored. */
export const resizeSchedule = (
  { date, duration }: Schedule,
  distance: GridDistance,
  timeZone = getLocalTimeZone(),
): Schedule => {
  const start = Date.parse(date);
  const end = new Date(start + (duration ?? 0) * 60_000).toISOString();
  const newEnd = shift(end, distance, timeZone).toDate().getTime();
  return {
    date,
    duration: Math.max(SNAP_MINUTES, Math.round((newEnd - start) / 60_000)),
  };
};

/** Compares instants: Appwrite writes the same moment with another offset notation than we do. */
export const isSameSchedule = (first: Schedule, second: Schedule) =>
  Date.parse(first.date) === Date.parse(second.date) &&
  first.duration === second.duration;

export const undoChange = ({ id, from, to }: ScheduleChange): ScheduleChange => ({
  id,
  from: to,
  to: from,
  isUndo: true,
});

/** The columns a change writes: only what differs, so nothing else is overwritten. */
export const changedColumns = ({ from, to }: ScheduleChange) => ({
  ...(from.date !== to.date && { date: to.date }),
  ...(to.duration !== null &&
    from.duration !== to.duration && { duration: to.duration }),
});

/** Sessions with the changes applied, the last change of a session winning. */
export const applyChanges = (
  sessions: Session[],
  changes: ScheduleChange[],
): Session[] => {
  if (changes.length === 0) return sessions;
  const latest = new Map(changes.map(({ id, to }) => [id, to]));
  return sessions.map((session) => ({ ...session, ...latest.get(session.$id) }));
};

/** Whether no later change of the same session is waiting; `changes` are in the order they were made. */
export const isLatestChange = (
  changes: ScheduleChange[],
  change: ScheduleChange,
) => changes.filter(({ id }) => id === change.id).at(-1) === change;
