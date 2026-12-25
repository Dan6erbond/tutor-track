import { z } from "zod";

import { requiredText, rowIdSchema } from "./common";
import { studentIdSchema } from "./student";

export const documentParamsSchema = z.object({
  documentId: rowIdSchema("documents"),
});

/** Period of a new income listing. */
export const periodSearchSchema = z.object({
  from: z.iso.date().optional().catch(undefined),
  to: z.iso.date().optional().catch(undefined),
});

export const documentsSearchSchema = z.object({
  /** Opens the create form. */
  create: z.boolean().default(false).catch(false),
  /** Student preselected in the create form. */
  student: studentIdSchema.optional().catch(undefined),
});

export const documentTypeSchema = z.enum([
  "payment_confirmation",
  "income_listing",
]);
export type DocumentType = z.infer<typeof documentTypeSchema>;

export const documentNameSchema = z.object({
  name: requiredText("Enter a name"),
});

export const documentSessionsSchema = z.object({
  sessions: z.array(rowIdSchema("tutoring_sessions")),
});

/** What is stored. An income listing covers all students, so it has none itself. */
export const documentFormSchema = z.object({
  ...documentNameSchema.shape,
  ...documentSessionsSchema.shape,
  type: documentTypeSchema,
  /** Swiss calendar days, both included. */
  periodStart: z.iso.date().nullable(),
  periodEnd: z.iso.date().nullable(),
  student: studentIdSchema.nullable(),
  template: rowIdSchema("document_templates", "Select a template"),
});

/** The sessions and the period are chosen next to these forms, see `useSessionSelection`. */
export const incomeListingFormSchema = documentFormSchema.pick({
  name: true,
  template: true,
});

export const confirmationFormSchema = incomeListingFormSchema.extend({
  student: studentIdSchema,
});
