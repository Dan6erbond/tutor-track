import { parseAbsoluteToLocal } from "@internationalized/date";
import { useMutation } from "@tanstack/react-query";

import { FormRoot } from "@/components/form/form";
import { FormActions } from "@/components/ui/form-drawer";
import { useDb } from "@/hooks/use-db";
import { useAppForm } from "@/lib/form";
import { schemaFormOptions } from "@/lib/form-schema";
import type { RowId } from "@/lib/schemas/common";
import { defaultSessionValues, sessionFormSchema } from "@/lib/schemas/session";
import { sessionMutations } from "@/mutations/sessions";

import { SessionFieldGroup, sessionFields } from "./form-fields";

interface CreateSessionFormProps {
  /** Student selected when the form opens. */
  studentId?: RowId<"students">;
  /** Start picked in the calendar, as a timestamp; otherwise the form starts now. */
  start?: string;
  /** Length picked in the calendar, in minutes. */
  duration?: number;
  onDone: () => void;
}

export function CreateSessionForm({
  studentId,
  start,
  duration,
  onDone,
}: CreateSessionFormProps) {
  const create = useMutation(sessionMutations.create(useDb()));
  const defaults = defaultSessionValues();
  const form = useAppForm(
    schemaFormOptions({
      schema: sessionFormSchema,
      defaultValues: {
        ...defaults,
        student: studentId ?? "",
        date: start ? parseAbsoluteToLocal(start) : defaults.date,
        duration: duration ?? defaults.duration,
      },
      onSubmit: async (values) => {
        await create.mutateAsync(values);
        onDone();
      },
    }),
  );
  return (
    <FormRoot form={form} className="flex flex-col gap-5">
      <SessionFieldGroup form={form} fields={sessionFields} />
      <FormActions>
        <form.SubmitButton fullWidth>Save session</form.SubmitButton>
      </FormActions>
    </FormRoot>
  );
}
