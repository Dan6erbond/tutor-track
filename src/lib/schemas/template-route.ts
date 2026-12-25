import { z } from "zod";

import { rowIdSchema } from "./common";

// Apart from the form schema, which pulls PDFMe into the file that imports it. Route
// parameters are part of the app's first download.

export const templateParamsSchema = z.object({
  templateId: rowIdSchema("document_templates"),
});

export const templateStarterSchema = z.enum([
  "confirmation",
  "income",
  "blank",
]);

export type TemplateStarter = z.infer<typeof templateStarterSchema>;

export const newTemplateSearchSchema = z.object({
  start: templateStarterSchema.optional().catch(undefined),
  /** The template this page has created; the address bar shows that template's own page. */
  created: templateParamsSchema.shape.templateId.optional().catch(undefined),
});
