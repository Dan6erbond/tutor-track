import {
  type CalendarDate,
  DateFormatter,
  getLocalTimeZone,
  startOfMonth,
  startOfWeek,
  toZoned,
} from "@internationalized/date";

import type { Session } from "@/lib/appwrite/rows";
import { parseHexColor, readableTextColor } from "@/lib/contrast";
import type { DayRange } from "@/lib/day";
import type { CalendarView } from "@/lib/schemas/session-calendar";
import { isMovable } from "@/lib/session-schedule";
import { SESSION_STATUS, sessionStatus } from "@/lib/session-status";

/** Height of a session without a duration, in minutes. */
export const FALLBACK_DURATION = 30;

/** Share of the subject's colour left in a cancelled session, in percent. */
export const CANCELLED_COLOR_SHARE = 20;

const mondayOf = (date: CalendarDate) => startOfWeek(date, "en-GB", "mon");

/** First day and number of days on screen. A month always shows six whole weeks. */
const visibleDays = (view: CalendarView, date: CalendarDate) => {
  switch (view) {
    case "day":
      return { first: date, days: 1 };
    case "week":
      return { first: mondayOf(date), days: 7 };
    case "month":
      return { first: mondayOf(startOfMonth(date)), days: 42 };
  }
};

/** The period on screen, from its first instant to the first instant after it. */
export const calendarPeriod = (
  view: CalendarView,
  date: CalendarDate,
  timeZone = getLocalTimeZone(),
): DayRange => {
  const { first, days } = visibleDays(view, date);
  return {
    from: toZoned(first, timeZone).toAbsoluteString(),
    before: toZoned(first.add({ days }), timeZone).toAbsoluteString(),
  };
};

/** The day to show after paging back (-1) or forward (1). */
export const pageCalendar = (
  view: CalendarView,
  date: CalendarDate,
  direction: 1 | -1,
) => {
  switch (view) {
    case "day":
      return date.add({ days: direction });
    case "week":
      return date.add({ weeks: direction });
    case "month":
      // From the first, because January 31 plus a month is February 28, and back is January 28.
      return startOfMonth(date).add({ months: direction });
  }
};

export const calendarTitle = (
  view: CalendarView,
  date: CalendarDate,
  locale?: string,
) => {
  const format = (options: Intl.DateTimeFormatOptions) =>
    new DateFormatter(
      locale ?? new Intl.DateTimeFormat().resolvedOptions().locale,
      { timeZone: "UTC", ...options },
    );
  const day = { day: "numeric", month: "short", year: "numeric" } as const;
  switch (view) {
    case "day":
      return format({ weekday: "short", ...day }).format(date.toDate("UTC"));
    case "week": {
      const monday = mondayOf(date);
      return format(day).formatRange(
        monday.toDate("UTC"),
        monday.add({ days: 6 }).toDate("UTC"),
      );
    }
    case "month":
      return format({ month: "long", year: "numeric" }).format(
        date.toDate("UTC"),
      );
  }
};

/** Time in the 24-hour format, whatever the browser's language prefers. */
export const formatClock = (value: string | Date) =>
  new Intl.DateTimeFormat(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(value));

const endOf = ({ date, duration }: Pick<Session, "date" | "duration">) =>
  Date.parse(date) + (duration || FALLBACK_DURATION) * 60_000;

/** Whether any part of the session, as drawn, lies in the period. */
export const overlapsPeriod = (
  session: Pick<Session, "date" | "duration">,
  { from, before }: DayRange,
) =>
  Date.parse(session.date) < Date.parse(before) &&
  endOf(session) > Date.parse(from);

const eventColors = (session: Session) => {
  const subjectColor = parseHexColor(session.subject?.color);
  const color = subjectColor ? session.subject?.color : "var(--accent)";
  if (sessionStatus(session) === "cancelled")
    // Mixed instead of transparent, so the lines of the grid do not run through the text.
    return {
      color: `color-mix(in srgb, ${color} ${CANCELLED_COLOR_SHARE}%, var(--surface))`,
      contrastColor: "var(--foreground)",
    };
  return {
    color: color ?? undefined,
    contrastColor: subjectColor
      ? readableTextColor(subjectColor)
      : "var(--accent-foreground)",
  };
};

/** A session as an event of FullCalendar. */
export const sessionEvent = (session: Session, url: string) => {
  const studentName = session.student?.name ?? "Unknown student";
  const subjectName = session.subject?.name ?? "No subject";
  const status = sessionStatus(session);
  const start = new Date(session.date);
  const end = new Date(endOf(session));
  const label = [
    new Intl.DateTimeFormat(undefined, {
      weekday: "long",
      day: "numeric",
      month: "long",
    }).format(start),
    session.duration
      ? `${formatClock(start)} to ${formatClock(end)}`
      : `${formatClock(start)}, no duration`,
    studentName,
    subjectName,
    SESSION_STATUS[status].label,
    ...(session.paidAt ? ["Paid"] : []),
  ].join(", ");

  return {
    id: session.$id as string,
    title: studentName,
    start,
    end,
    url,
    ...eventColors(session),
    startEditable: isMovable(session),
    // Undo has to restore the previous duration, and there is none to restore.
    durationEditable: isMovable(session) && !!session.duration,
    extendedProps: { session, studentName, subjectName, status, label },
  };
};

export type SessionEvent = ReturnType<typeof sessionEvent>;

/** Time of day the calendar scrolls to: shortly before the earliest session, or 08:00. */
export const firstScrollTime = (sessions: Session[], { from }: DayRange) => {
  const starts = sessions
    .filter(({ date }) => Date.parse(date) >= Date.parse(from))
    .map(({ date }) => new Date(date))
    .map((start) => start.getHours() * 60 + start.getMinutes());
  if (starts.length === 0) return "08:00:00";
  const minutes = Math.max(0, Math.min(...starts) - 30);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}:00`;
};
