import { FormRoot } from "@/components/form/form";
import { FormActions } from "@/components/ui/form-drawer";
import type { RowInput } from "@/lib/appwrite/rows";
import { useAppForm } from "@/lib/form";
import { schemaFormOptions } from "@/lib/form-schema";
import {
  defaultStudentValues,
  studentFormSchema,
  type StudentFormValues,
} from "@/lib/schemas/student";

interface StudentFormProps {
  defaultValues?: StudentFormValues;
  submitLabel: string;
  onSubmit: (values: RowInput["students"]) => Promise<unknown>;
}

export function StudentForm({
  defaultValues = defaultStudentValues,
  submitLabel,
  onSubmit,
}: StudentFormProps) {
  const form = useAppForm(
    schemaFormOptions({ schema: studentFormSchema, defaultValues, onSubmit }),
  );
  return (
    <FormRoot form={form} className="flex flex-col gap-5">
      <form.AppField name="name">
        {(field) => <field.TextField label="Full name" autoFocus />}
      </form.AppField>
      <form.AppField name="email">
        {(field) => <field.TextField label="Email (optional)" type="email" />}
      </form.AppField>
      <form.AppField name="hourlyRate">
        {(field) => (
          <field.NumberField
            label="Hourly rate (optional)"
            description="Used to work out what is owed. A change also applies to earlier sessions that are still unpaid; recorded payments stay as they are."
            minValue={0}
            formatOptions={{ style: "currency", currency: "CHF" }}
          />
        )}
      </form.AppField>
      <FormActions>
        <form.SubmitButton fullWidth>{submitLabel}</form.SubmitButton>
      </FormActions>
    </FormRoot>
  );
}
