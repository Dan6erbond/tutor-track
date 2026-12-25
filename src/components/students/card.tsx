import { linkOptions } from "@tanstack/react-router";
import { Mail } from "lucide-react";

import { InitialBadge } from "@/components/ui/badges";
import { RowCard } from "@/components/ui/row-card";
import { useDb } from "@/hooks/use-db";
import type { Student } from "@/lib/appwrite/rows";
import { studentMutations } from "@/mutations/students";

import { EditStudentForm } from "./edit-form";

/** What archiving a student means, shown after the name in the confirmation. */
export const ARCHIVE_NOTE =
  "will be removed from your active roster. Their sessions and confirmations are kept.";

export function StudentCard({ student }: { student: Student }) {
  const db = useDb();

  return (
    <RowCard
      noun="student"
      media={<InitialBadge name={student.name} />}
      title={student.name}
      detail={
        <>
          <Mail className="size-3.5 shrink-0" />
          <span className="truncate">{student.email ?? "No email"}</span>
        </>
      }
      link={linkOptions({
        to: "/app/students/$studentId",
        params: { studentId: student.$id },
      })}
      archive={studentMutations.archive(db, student.$id)}
      archiveNote={ARCHIVE_NOTE}
      editForm={(close) => <EditStudentForm student={student} onDone={close} />}
    />
  );
}
