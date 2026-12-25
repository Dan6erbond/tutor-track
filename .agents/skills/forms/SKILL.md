---
name: forms
description: How TutorTrack builds forms with TanStack Form, shared field components, Zod schemas and codecs that convert between form inputs and stored columns. Use when adding or changing a form, a field, validation or a schema in src/lib/schemas.
---

# Forms

One Zod schema describes a form. Its input type is what the fields hold, its output type is what gets stored.

```tsx
const form = useAppForm(
  schemaFormOptions({ schema: studentFormSchema, defaultValues, onSubmit }),
);

<FormRoot form={form}>
  <form.AppField name="email">
    {(field) => <field.TextField label="Email (optional)" type="email" />}
  </form.AppField>
  <form.SubmitButton>Save</form.SubmitButton>
</FormRoot>;
```

- `schemaFormOptions` validates on submit, then on every change, and passes `onSubmit` the parsed output: trimmed and converted. Do not parse or convert again in the component.
- `onSubmit` returns the mutation's promise (`mutateAsync`), so the submit button stays pending. `FormRoot` ignores further submits until then.
- To submit from outside the form, such as with a keyboard shortcut, call `requestSubmit()` on its element. That way errors are shown and focused as usual.
- Field components take only a label and display options; value, change handler and error message come from the form. Add new ones to `src/components/form` and register them in `src/lib/form.ts`.
- `StudentField`, `SubjectField`, `TemplateField` and `SessionsField` are pickers that load their own options.

## Schemas

Each file in `src/lib/schemas` holds the form schema, its default values, and the search and path parameter schemas of the feature.

- **Different shape in the input and in the column** (empty text and `null`, picker value and ISO date, PDFMe template and JSON text): use a codec from `common.ts` or add one with `z.codec`. Decoding goes from the form to the column, encoding goes back.
- **Rules across several fields** go into `superRefine` with a `path`, so the message appears at the right field. Example: `sessionDetailsFormSchema`.
- **Default values that depend on the current time** are a function, so they are not fixed when the module loads.

## Editing a stored row

`rowFormValues(schema, defaults, row)` encodes the row back into form values and reduces related rows to their id. A stored value the schema rejects falls back to the default. Give the form a `key` with the row id, so opening another row starts a new form.

## Reusing parts of a form

- The same fields in several forms: `withFieldGroup`, for example `src/components/auth/credentials-fields.tsx`.
- One large form split into parts: `withForm`.
