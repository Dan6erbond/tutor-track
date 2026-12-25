import { z } from "zod";

import { optionalEmailCodec, requiredText, rowIdSchema } from "./common";

export const studentIdSchema = rowIdSchema("students", "Select a student");

export const studentFormSchema = z.object({
  name: requiredText("Enter a name"),
  email: optionalEmailCodec,
  // Null means that no rate is agreed, 0 that the lessons are free.
  hourlyRate: z
    .number("Enter an hourly rate")
    .min(0, "The rate cannot be negative")
    .nullable(),
});

export type StudentFormValues = z.input<typeof studentFormSchema>;

export const defaultStudentValues: StudentFormValues = {
  name: "",
  email: "",
  hourlyRate: null,
};

export const studentParamsSchema = z.object({ studentId: studentIdSchema });

export const studentTabSchema = z.enum([
  "sessions",
  "unpaid",
  "notes",
  "confirmations",
]);
export type StudentTab = z.infer<typeof studentTabSchema>;

export const studentDetailSearchSchema = z.object({
  tab: studentTabSchema.default("sessions").catch("sessions"),
});

export const studentSearchSchema = z.object({
  search: z.string().default("").catch(""),
});
