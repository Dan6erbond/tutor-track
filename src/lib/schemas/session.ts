import { getLocalTimeZone, now } from "@internationalized/date";
import { z } from "zod";

import { optionalTextCodec, rowIdSchema, zonedDateTimeCodec } from "./common";
import { calendarSearchSchema } from "./session-calendar";
import { studentIdSchema } from "./student";
import { subjectIdSchema } from "./subject";

export const sessionFilterSchema = z.enum([
  "upcoming",
  // Past, but neither completed nor cancelled yet.
  "open",
  "completed",
  "cancelled",
  "unpaid",
  "all",
]);
export type SessionFilter = z.infer<typeof sessionFilterSchema>;

export const sessionDisplaySchema = z.enum(["list", "calendar"]);
export type SessionDisplay = z.infer<typeof sessionDisplaySchema>;

export const sessionSearchSchema = z.object({
  display: sessionDisplaySchema.default("list").catch("list"),
  /** Applies to the list; the calendar shows every session. */
  filter: sessionFilterSchema.default("upcoming").catch("upcoming"),
  /** Opens the "Log session" form. */
  create: z.boolean().optional().catch(undefined),
  /** Student selected in that form. */
  student: studentIdSchema.optional().catch(undefined),
  /** Start and length in that form, picked in the calendar. */
  start: z.iso.datetime({ offset: true }).optional().catch(undefined),
  duration: z.number().int().positive().optional().catch(undefined),
  /** Period shown by the calendar. */
  ...calendarSearchSchema.shape,
});
export type SessionSearch = z.infer<typeof sessionSearchSchema>;

/** A session's page remembers the list or calendar it was opened from, for the way back. */
export const sessionDetailSearchSchema = sessionSearchSchema.pick({
  display: true,
  filter: true,
  view: true,
  date: true,
});

/** Closes the form and forgets what was selected in it; the page behind stays as it is. */
export const withoutSessionForm = (search: SessionSearch): SessionSearch => ({
  ...search,
  create: undefined,
  student: undefined,
  start: undefined,
  duration: undefined,
});

export const sessionParamsSchema = z.object({
  sessionId: rowIdSchema("tutoring_sessions"),
});

export const sessionFormSchema = z.object({
  student: studentIdSchema,
  subject: subjectIdSchema,
  date: zonedDateTimeCodec,
  duration: z
    .number("Enter a duration")
    .int("Use whole minutes")
    .min(0, "Duration cannot be negative"),
  notes: optionalTextCodec,
});

export type SessionFormValues = z.input<typeof sessionFormSchema>;

/** A function because the default date is the moment the form opens. */
export const defaultSessionValues = (): SessionFormValues => ({
  student: "",
  subject: "",
  date: now(getLocalTimeZone()).set({ second: 0, millisecond: 0 }),
  duration: 60,
  notes: "",
});

/** Editing a session also covers its payment: both payment columns are set together or not at all. */
export const sessionDetailsFormSchema = sessionFormSchema
  .extend({
    paidAt: z.string().nullable(),
    amountPaid: z
      .number("Enter the amount received")
      .min(0, "The amount cannot be negative")
      .nullable(),
  })
  .superRefine(({ paidAt, amountPaid }, ctx) => {
    if ((paidAt === null) === (amountPaid === null)) return;
    ctx.addIssue({
      code: "custom",
      path: ["amountPaid"],
      message:
        paidAt === null
          ? "Mark the session as paid to record an amount"
          : "Enter the amount received",
    });
  });

export type SessionDetailsFormValues = z.input<typeof sessionDetailsFormSchema>;

export const defaultSessionDetailsValues = (): SessionDetailsFormValues => ({
  ...defaultSessionValues(),
  paidAt: null,
  amountPaid: null,
});
