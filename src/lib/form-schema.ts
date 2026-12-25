import {
  type AnyFormApi,
  formOptions,
  revalidateLogic,
  standardSchemaValidators,
} from "@tanstack/react-form";
import type { z } from "zod";

/**
 * Form options for one Zod schema. TanStack Form submits the raw field values, so the
 * schema is parsed once more here and `onSubmit` receives its output: trimmed, decoded
 * by the codecs and ready to store. Validates on submit first, then on every change.
 */
export function schemaFormOptions<TSchema extends z.ZodType>({
  schema,
  defaultValues,
  onSubmit,
}: {
  schema: TSchema;
  defaultValues: z.input<TSchema>;
  onSubmit: (values: z.output<TSchema>, formApi: AnyFormApi) => unknown;
}) {
  return formOptions({
    defaultValues,
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: ({ value }: { value: z.input<TSchema> }) =>
        standardSchemaValidators.validate(
          { value, validationSource: "form" },
          schema,
        ),
    },
    onSubmit: async ({
      value,
      formApi,
    }: {
      value: z.input<TSchema>;
      formApi: AnyFormApi;
    }) => {
      await onSubmit(schema.parse(value), formApi);
    },
  });
}

const relatedId = (value: unknown) =>
  typeof value === "object" && value !== null && "$id" in value
    ? value.$id
    : value;

/** What a row holds for a form field: the stored value, or the related row for an id. */
type RowValue<TValue> =
  | TValue
  | (TValue extends (infer TItem)[] ? { $id: TItem }[] : { $id: TValue })
  | null;

/**
 * Form values for editing a stored row: encodes each schema field from its column and
 * reduces related rows to their id. A column the schema rejects (for example a deleted
 * student) falls back to the default, so the form opens and asks for a new value.
 */
export function rowFormValues<TShape extends z.ZodRawShape>(
  schema: z.ZodObject<TShape>,
  defaults: z.input<z.ZodObject<TShape>>,
  row: { [K in keyof TShape]?: RowValue<z.output<TShape[K]>> },
): z.input<z.ZodObject<TShape>> {
  const values: Record<string, unknown> = { ...defaults };
  for (const [key, fieldSchema] of Object.entries(schema.shape)) {
    const column: unknown = row[key];
    const result = (fieldSchema as z.ZodType).safeEncode(
      Array.isArray(column) ? column.map(relatedId) : relatedId(column),
    );
    if (result.success) values[key] = result.data;
  }
  return values as z.input<z.ZodObject<TShape>>;
}
