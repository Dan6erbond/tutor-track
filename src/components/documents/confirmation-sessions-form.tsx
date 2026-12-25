import { useMutation } from "@tanstack/react-query";

import { FormRoot } from "@/components/form/form";
import { FormActions } from "@/components/ui/form-drawer";
import { useDb } from "@/hooks/use-db";
import type { DocumentDetail } from "@/lib/appwrite/rows";
import { useAppForm } from "@/lib/form";
import { rowFormValues, schemaFormOptions } from "@/lib/form-schema";
import { documentSessionsSchema } from "@/lib/schemas/document";
import { documentMutations } from "@/mutations/documents";

export function ConfirmationSessionsForm({
  confirmation,
  onDone,
}: {
  confirmation: DocumentDetail;
  onDone: () => void;
}) {
  const update = useMutation(
    documentMutations.update(useDb(), confirmation.$id),
  );
  const form = useAppForm(
    schemaFormOptions({
      schema: documentSessionsSchema,
      defaultValues: rowFormValues(
        documentSessionsSchema,
        { sessions: [] },
        confirmation,
      ),
      onSubmit: async (values) => {
        await update.mutateAsync(values);
        onDone();
      },
    }),
  );
  return (
    <FormRoot form={form} className="flex flex-col gap-5">
      <form.AppField name="sessions">
        {(field) => (
          <field.SessionsField
            label="Sessions"
            studentId={confirmation.student?.$id ?? ""}
          />
        )}
      </form.AppField>
      <FormActions>
        <form.SubmitButton fullWidth>Save changes</form.SubmitButton>
      </FormActions>
    </FormRoot>
  );
}
