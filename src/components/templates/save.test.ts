import { FormApi } from "@tanstack/react-form";
import { expect, it, vi } from "vitest";

import type { RowInput } from "@/lib/appwrite/rows";
import { schemaFormOptions } from "@/lib/form-schema";
import { TEMPLATE_STARTERS } from "@/lib/pdfme/starters";
import {
  templateFormSchema,
  type TemplateFormValues,
} from "@/lib/schemas/template";

import { hasUnsavedChanges, saveTemplate } from "./save";

type Stored = RowInput["document_templates"];

const { confirmation, income, blank } = TEMPLATE_STARTERS;

function createEditor({
  name = "Receipt",
  commitEdits = () => {},
  store = () => {},
}: {
  name?: string;
  commitEdits?: (form: FormApiOf) => void;
  store?: (values: Stored, form: FormApiOf) => unknown;
}) {
  const stored = vi.fn(async (values: Stored) => {
    await store(values, form);
  });
  let saved: TemplateFormValues = { name, template: blank.template };
  const form = createForm(saved, async () => {
    saved = await saveTemplate({
      form,
      commitEdits: async () => commitEdits(form),
      store: stored,
    });
  });
  form.mount();
  return {
    form,
    stored,
    isUnsaved: () => hasUnsavedChanges(form.state.values, saved),
  };
}

const createForm = (
  defaultValues: TemplateFormValues,
  onSubmit: () => Promise<void>,
) =>
  new FormApi(
    schemaFormOptions({ schema: templateFormSchema, defaultValues, onSubmit }),
  );
type FormApiOf = ReturnType<typeof createForm>;

it("stores an edit that only arrives once the field is left", async () => {
  const { form, stored, isUnsaved } = createEditor({
    commitEdits: (form) => form.setFieldValue("template", income.template),
  });
  await form.handleSubmit();
  expect(stored).toHaveBeenCalledExactlyOnceWith({
    name: "Receipt",
    template: JSON.stringify(income.template),
  });
  expect(isUnsaved()).toBe(false);
});

it("counts edits made while saving as unsaved", async () => {
  const { form, stored, isUnsaved } = createEditor({
    store: (_values, form) =>
      form.setFieldValue("template", confirmation.template),
  });
  await form.handleSubmit();
  expect(stored.mock.calls[0][0].template).toBe(JSON.stringify(blank.template));
  expect(isUnsaved()).toBe(true);
});

it("stays unsaved when saving fails, and can be tried again", async () => {
  let isOffline = true;
  const { form, stored, isUnsaved } = createEditor({
    store: () => {
      if (isOffline) throw new Error("offline");
    },
  });
  form.setFieldValue("name", "Invoice");
  await expect(form.handleSubmit()).rejects.toThrow("offline");
  expect(isUnsaved()).toBe(true);
  isOffline = false;
  await form.handleSubmit();
  expect(stored).toHaveBeenCalledTimes(2);
  expect(isUnsaved()).toBe(false);
});

it("stores nothing under an invalid name", async () => {
  const { form, stored } = createEditor({ name: " " });
  await form.handleSubmit();
  expect(stored).not.toHaveBeenCalled();
  expect(form.state.isValid).toBe(false);
});
