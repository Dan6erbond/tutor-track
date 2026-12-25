import {
  type CalendarDate,
  CalendarDate as createDate,
  parseAbsolute,
  parseDate,
  toCalendarDate,
  today,
} from "@internationalized/date";

/** Payments belong to the Swiss tax year, whatever time zone the browser or the server uses. */
export const TIME_ZONE = "Europe/Zurich";

/** Calendar days in Switzerland, both included. */
export interface Period {
  start: CalendarDate;
  end: CalendarDate;
}

export const swissToday = () => today(TIME_ZONE);

/** The Swiss calendar day of a stored timestamp. */
export const swissDay = (iso: string) =>
  toCalendarDate(parseAbsolute(iso, TIME_ZONE));

export const yearPeriod = (year: number): Period => ({
  start: new createDate(year, 1, 1),
  end: new createDate(year, 12, 31),
});

/** The year a period covers completely, or null. */
export const periodYear = ({ start, end }: Period) => {
  const year = yearPeriod(start.year);
  return start.compare(year.start) === 0 && end.compare(year.end) === 0
    ? start.year
    : null;
};

/** The period as timestamps: from `from` up to, but not including, `before`. */
export const periodBounds = ({ start, end }: Period) => ({
  from: start.toDate(TIME_ZONE).toISOString(),
  before: end.add({ days: 1 }).toDate(TIME_ZONE).toISOString(),
});

/** From the first to the last payment, or null without any payment. */
export function paymentPeriod(
  sessions: { paidAt: string | null }[],
): Period | null {
  const days = sessions
    .flatMap(({ paidAt }) => (paidAt ? [swissDay(paidAt)] : []))
    .sort((a, b) => a.compare(b));
  return days.length > 0 ? { start: days[0], end: days[days.length - 1] } : null;
}

/** Reads a period from two `YYYY-MM-DD` texts; null when one is missing or they are reversed. */
export function parsePeriod(
  from?: string | null,
  to?: string | null,
): Period | null {
  if (!from || !to) return null;
  const period = { start: parseDate(from), end: parseDate(to) };
  return period.start.compare(period.end) <= 0 ? period : null;
}

/** The columns that hold a period, both null without one. */
export const periodColumns = (period: Period | null) => ({
  periodStart: period?.start.toString() ?? null,
  periodEnd: period?.end.toString() ?? null,
});

/** The period stored in a row, or null when none was chosen. */
export const storedPeriod = ({
  periodStart,
  periodEnd,
}: ReturnType<typeof periodColumns>) => parsePeriod(periodStart, periodEnd);

const pad = (value: number) => String(value).padStart(2, "0");

/** Swiss notation, `31.12.2025`. */
export const formatDay = ({ year, month, day }: CalendarDate) =>
  `${pad(day)}.${pad(month)}.${year}`;

export const formatPeriod = ({ start, end }: Period) =>
  start.compare(end) === 0
    ? formatDay(start)
    : `${formatDay(start)} – ${formatDay(end)}`;
