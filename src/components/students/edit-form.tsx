import { useMutation } from "@tanstack/react-query";

import { useDb } from "@/hooks/use-db";
import type { Student } from "@/lib/appwrite/rows";
import { rowFormValues } from "@/lib/form-schema";
import { defaultStudentValues, studentFormSchema } from "@/lib/schemas/student";
import { studentMutations } from "@/mutations/students";

import { StudentForm } from "./form";

interface EditStudentFormProps {
  student: Student;
  onDone: () => void;
}

export function EditStudentForm({ student, onDone }: EditStudentFormProps) {
  const update = useMutation(studentMutations.update(useDb(), student.$id));
  return (
    <StudentForm
      defaultValues={rowFormValues(
        studentFormSchema,
        defaultStudentValues,
        student,
      )}
      submitLabel="Save changes"
      onSubmit={async (values) => {
        await update.mutateAsync(values);
        onDone();
      }}
    />
  );
}
