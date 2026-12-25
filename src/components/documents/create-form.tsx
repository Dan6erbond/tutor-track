import { useMutation, useQuery } from "@tanstack/react-query";
import { useSelector } from "@tanstack/react-form";

import { FormRoot } from "@/components/form/form";
import { useDb } from "@/hooks/use-db";
import { useAppForm } from "@/lib/form";
import { schemaFormOptions } from "@/lib/form-schema";
import { periodColumns } from "@/lib/period";
import type { RowId } from "@/lib/schemas/common";
import { confirmationFormSchema } from "@/lib/schemas/document";
import { documentMutations } from "@/mutations/documents";
import { studentQueries } from "@/queries/students";

import { confirmationName, useDefaultName } from "./name";
import { SelectionBar } from "./selection-bar";
import { StarterTemplate } from "./starter-template";
import { StudentSessions, useStudentSessions } from "./student-sessions";

interface CreateConfirmationFormProps {
  /** Student to start with. */
  studentId?: RowId<"students">;
  onCreated: (id: RowId<"documents">) => Promise<void>;
}

/** Payment confirmation for one student, with the payments that are not confirmed yet selected. */
export function CreateConfirmationForm({
  studentId = "" as RowId<"students">,
  onCreated,
}: CreateConfirmationFormProps) {
  const db = useDb();
  const create = useMutation(documentMutations.create(db));
  const form = useAppForm(
    schemaFormOptions({
      schema: confirmationFormSchema,
      defaultValues: {
        student: studentId as string,
        template: "",
        name: "",
      },
      onSubmit: async (values) => {
        await onCreated(
          await create.mutateAsync({
            ...values,
            ...periodColumns(sessions.period),
            type: "payment_confirmation",
            sessions: sessions.selection.selected.map(({ $id }) => $id),
          }),
        );
      },
    }),
  );
  const student = useSelector(form.store, ({ values }) => values.student);
  const sessions = useStudentSessions(student);
  const { data: chosen } = useQuery({
    ...studentQueries.detail(db, student),
    enabled: !!student,
  });
  useDefaultName(
    student && chosen ? confirmationName(chosen.name, sessions.period) : "",
    (update) => form.setFieldValue("name", update),
  );

  return (
    <FormRoot form={form} className="flex flex-col gap-5">
      <form.AppField
        name="student"
        // The choices belong to the previous student.
        listeners={{ onChange: sessions.reset }}
      >
        {(field) => <field.StudentField label="Student" />}
      </form.AppField>
      <form.AppField name="template">
        {(field) => (
          <div className="flex flex-col gap-3">
            <field.TemplateField label="Template" />
            <StarterTemplate
              starter="confirmation"
              value={field.state.value}
              onChange={field.handleChange}
            />
          </div>
        )}
      </form.AppField>
      <form.AppField name="name">
        {(field) => (
          <field.TextField
            label="Name of the document"
            placeholder="Payment confirmation"
          />
        )}
      </form.AppField>
      {student && <StudentSessions studentId={student} sessions={sessions} />}
      <SelectionBar
        selection={sessions.selection}
        period={sessions.period}
        className="bottom-0"
      >
        <form.SubmitButton
          size="lg"
          fullWidth
          isDisabled={sessions.selection.selected.length === 0}
        >
          Create confirmation
        </form.SubmitButton>
      </SelectionBar>
    </FormRoot>
  );
}
