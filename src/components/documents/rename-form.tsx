import { useMutation } from "@tanstack/react-query";

import { FormRoot } from "@/components/form/form";
import { FormActions } from "@/components/ui/form-drawer";
import { useDb } from "@/hooks/use-db";
import type { DocumentDetail } from "@/lib/appwrite/rows";
import { useAppForm } from "@/lib/form";
import { rowFormValues, schemaFormOptions } from "@/lib/form-schema";
import { documentNameSchema } from "@/lib/schemas/document";
import { documentMutations } from "@/mutations/documents";

export function RenameDocumentForm({
  document,
  onDone,
}: {
  document: DocumentDetail;
  onDone: () => void;
}) {
  const rename = useMutation(documentMutations.rename(useDb(), document.$id));
  const form = useAppForm(
    schemaFormOptions({
      schema: documentNameSchema,
      defaultValues: rowFormValues(documentNameSchema, { name: "" }, document),
      onSubmit: async (values) => {
        await rename.mutateAsync(values);
        onDone();
      },
    }),
  );
  return (
    <FormRoot form={form} className="flex flex-col gap-5">
      <form.AppField name="name">
        {(field) => (
          <field.TextField
            label="Name of the document"
            description="Also the name of the downloaded file."
          />
        )}
      </form.AppField>
      <FormActions>
        <form.SubmitButton fullWidth>Save name</form.SubmitButton>
      </FormActions>
    </FormRoot>
  );
}
