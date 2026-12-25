import { Card, Chip } from "@heroui/react";
import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";

import type { DocumentSummary } from "@/lib/appwrite/rows";
import { formatDate } from "@/lib/format";

/** Document on the page of its student, so it shows everything but the student. */
export function StudentDocumentCard({
  document: { $id, $createdAt, name, fileId },
}: {
  document: DocumentSummary;
}) {
  return (
    <Card className="stretched-card flex flex-row items-center gap-3 p-4">
      <div className="min-w-0 flex-1">
        <h3 className="truncate title-card">
          <Link
            to="/app/documents/$documentId"
            params={{ documentId: $id }}
            className="stretched-link"
          >
            {name}
          </Link>
        </h3>
        <p className="text-sm text-muted">Created on {formatDate($createdAt)}</p>
      </div>
      <Chip size="sm" variant="soft" color={fileId ? "success" : "warning"}>
        {fileId ? "Finalised" : "Draft"}
      </Chip>
      <ChevronRight className="size-4 shrink-0 text-muted" />
    </Card>
  );
}
