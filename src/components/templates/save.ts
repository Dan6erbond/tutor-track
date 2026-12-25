import type { AnyFormApi } from "@tanstack/react-form";

import type { RowInput } from "@/lib/appwrite/rows";
import {
  templateFormSchema,
  type TemplateFormValues,
} from "@/lib/schemas/template";

/**
 * Stores what the form holds after `commitEdits`, and returns exactly that. Edits made while it
 * is being stored are not part of it, so they still count as unsaved.
 */
export async function saveTemplate({
  form,
  commitEdits,
  store,
}: {
  form: Pick<AnyFormApi, "state">;
  /** Brings an edit that is still in progress into the form. */
  commitEdits: () => Promise<void>;
  store: (values: RowInput["document_templates"]) => Promise<unknown>;
}): Promise<TemplateFormValues> {
  const values = () => form.state.values as TemplateFormValues;
  // The form has checked this name; a newer one may be half typed.
  const { name } = values();
  await commitEdits();
  const saved = { name, template: values().template };
  await store(templateFormSchema.parse(saved));
  return saved;
}

/** Compares the template by identity: the designer reports a new one with every change. */
export const hasUnsavedChanges = (
  current: TemplateFormValues,
  saved: TemplateFormValues,
) => current.name !== saved.name || current.template !== saved.template;
