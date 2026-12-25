import { FormRoot } from "@/components/form/form";
import { FormActions } from "@/components/ui/form-drawer";
import type { RowInput } from "@/lib/appwrite/rows";
import { useAppForm } from "@/lib/form";
import { schemaFormOptions } from "@/lib/form-schema";
import {
  defaultSubjectValues,
  subjectFormSchema,
  type SubjectFormValues,
} from "@/lib/schemas/subject";

interface SubjectFormProps {
  defaultValues?: SubjectFormValues;
  submitLabel: string;
  onSubmit: (values: RowInput["subjects"]) => Promise<unknown>;
}

export function SubjectForm({
  defaultValues = defaultSubjectValues,
  submitLabel,
  onSubmit,
}: SubjectFormProps) {
  const form = useAppForm(
    schemaFormOptions({ schema: subjectFormSchema, defaultValues, onSubmit }),
  );
  return (
    <FormRoot form={form} className="flex flex-col gap-5">
      <form.AppField name="name">
        {(field) => <field.TextField label="Subject name" autoFocus />}
      </form.AppField>
      <form.AppField name="color">
        {(field) => <field.ColorField label="Colour" />}
      </form.AppField>
      <FormActions>
        <form.SubmitButton fullWidth>{submitLabel}</form.SubmitButton>
      </FormActions>
    </FormRoot>
  );
}
