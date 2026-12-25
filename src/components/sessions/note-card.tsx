import { Card } from "@heroui/react";
import { Link } from "@tanstack/react-router";

import type { Session } from "@/lib/appwrite/rows";
import { formatDate } from "@/lib/format";

/** The notes of one session in full, titled with the day they belong to. */
export function SessionNoteCard({
  session: { $id, date, subject, notes },
}: {
  session: Session;
}) {
  return (
    <Card className="stretched-card gap-2 p-4">
      <h3 className="title-card wrap-anywhere">
        <Link
          to="/app/sessions/$sessionId"
          params={{ sessionId: $id }}
          className="stretched-link"
        >
          {formatDate(date)}
        </Link>
        <span className="font-normal text-muted">
          {" "}
          · {subject?.name ?? "No subject"}
        </span>
      </h3>
      <p className="text-sm wrap-anywhere whitespace-pre-wrap">{notes}</p>
    </Card>
  );
}
