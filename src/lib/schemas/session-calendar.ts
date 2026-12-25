import { z } from "zod";

export const calendarViewSchema = z.enum(["day", "week", "month"]);
export type CalendarView = z.infer<typeof calendarViewSchema>;

/**
 * What the calendar shows, as search parameters. Both may be missing: then it shows today,
 * as a day on phones and as a week on larger screens.
 */
export const calendarSearchSchema = z.object({
  view: calendarViewSchema.optional().catch(undefined),
  /** Any day of the shown period, for example 2026-01-06. */
  date: z.iso.date().optional().catch(undefined),
});
export type CalendarSearch = z.infer<typeof calendarSearchSchema>;
