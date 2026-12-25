import {
  getLocalTimeZone,
  now,
  toCalendarDate,
  toZoned,
  type ZonedDateTime,
} from "@internationalized/date";

export interface DayRange {
  /** First instant of the day, as stored in a date column. */
  from: string;
  /** First instant of the following day; not part of the day itself. */
  before: string;
}

/** The calendar day around `moment` in its own time zone, 23 or 25 hours long when the clocks change. */
export const dayRange = (
  moment: ZonedDateTime = now(getLocalTimeZone()),
): DayRange => {
  const date = toCalendarDate(moment);
  const midnight = (day: typeof date) =>
    toZoned(day, moment.timeZone).toAbsoluteString();
  return { from: midnight(date), before: midnight(date.add({ days: 1 })) };
};
