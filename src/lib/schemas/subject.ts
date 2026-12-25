import { z } from "zod";

import { requiredText, rowIdSchema } from "./common";

export const SUBJECT_COLORS = [
  "#ef4444",
  "#f97316",
  "#eab308",
  "#22c55e",
  "#06b6d4",
  "#3b82f6",
  "#8b5cf6",
  "#ec4899",
] as const;

export const subjectIdSchema = rowIdSchema("subjects", "Select a subject");

export const subjectFormSchema = z.object({
  name: requiredText("Enter a name"),
  color: z.string().regex(/^#[0-9a-f]{6}$/i, "Pick a colour"),
});

export type SubjectFormValues = z.input<typeof subjectFormSchema>;

export const defaultSubjectValues: SubjectFormValues = {
  name: "",
  color: "#3b82f6",
};
