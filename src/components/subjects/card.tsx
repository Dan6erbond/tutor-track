import { useMutation } from "@tanstack/react-query";

import { ColorBadge } from "@/components/ui/badges";
import { RowCard } from "@/components/ui/row-card";
import { useDb } from "@/hooks/use-db";
import type { Subject } from "@/lib/appwrite/rows";
import { rowFormValues } from "@/lib/form-schema";
import { defaultSubjectValues, subjectFormSchema } from "@/lib/schemas/subject";
import { subjectMutations } from "@/mutations/subjects";

import { SubjectForm } from "./form";

export function SubjectCard({ subject }: { subject: Subject }) {
  const db = useDb();
  const update = useMutation(subjectMutations.update(db, subject.$id));

  return (
    <RowCard
      noun="subject"
      media={<ColorBadge name={subject.name} color={subject.color} />}
      title={subject.name}
      detail={
        <span className="font-mono text-xs uppercase">{subject.color}</span>
      }
      archive={subjectMutations.archive(db, subject.$id)}
      archiveNote="will no longer be offered for new sessions. Past sessions keep it."
      editForm={(close) => (
        <SubjectForm
          defaultValues={rowFormValues(
            subjectFormSchema,
            defaultSubjectValues,
            subject,
          )}
          submitLabel="Save changes"
          onSubmit={async (values) => {
            await update.mutateAsync(values);
            close();
          }}
        />
      )}
    />
  );
}
