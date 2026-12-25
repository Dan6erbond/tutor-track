import { Button, Chip } from "@heroui/react";
import { buttonVariants } from "@heroui/styles";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft, Pencil } from "lucide-react";
import { useState } from "react";

import { DocumentDraft } from "@/components/documents/draft";
import { PdfFile } from "@/components/documents/pdf-file";
import { RenameDocumentForm } from "@/components/documents/rename-form";
import { FormDrawer } from "@/components/ui/form-drawer";
import { useDb } from "@/hooks/use-db";
import { createDb } from "@/lib/appwrite/db";
import { pdfFileName } from "@/lib/file-name";
import { createZodParams, loadOrNotFound } from "@/lib/router";
import { documentParamsSchema } from "@/lib/schemas/document";
import { documentQueries } from "@/queries/documents";

export const Route = createFileRoute("/app/documents/$documentId")({
  params: createZodParams(documentParamsSchema),
  loader: async ({ context: { auth, queryClient }, params: { documentId } }) => {
    await loadOrNotFound(
      queryClient.query(documentQueries.detail(createDb(auth), documentId)),
    );
  },
  component: DocumentPage,
});

function DocumentPage() {
  const { documentId } = Route.useParams();
  const [isRenameOpen, setIsRenameOpen] = useState(false);
  const { data: document } = useSuspenseQuery(
    documentQueries.detail(useDb(), documentId),
  );
  const { name, type, fileId, student, template } = document;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex items-center gap-2">
        <Link
          to="/app/documents"
          aria-label="Back to documents"
          className={buttonVariants({
            variant: "ghost",
            isIconOnly: true,
            className: "size-11 shrink-0",
          })}
        >
          <ChevronLeft className="size-5" />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-3">
            <h1 className="truncate title-page">{name}</h1>
            <Chip
              variant="soft"
              color={fileId ? "success" : "warning"}
              className="shrink-0"
            >
              {fileId ? "Finalised" : "Draft"}
            </Chip>
          </div>
          <p className="truncate text-sm text-muted">
            {type === "payment_confirmation" &&
              `${student?.name ?? "Deleted student"} · `}
            {template?.name ?? "Deleted template"}
          </p>
        </div>
        <Button
          variant="ghost"
          isIconOnly
          aria-label="Rename document"
          className="size-11 shrink-0"
          onPress={() => setIsRenameOpen(true)}
        >
          <Pencil className="size-4" />
        </Button>
      </header>

      {fileId ? (
        <PdfFile
          // The name is for saving the PDF from the browser's own viewer.
          url={`/api/files/${fileId}?name=${encodeURIComponent(name)}`}
          fileName={pdfFileName(name)}
        />
      ) : (
        <DocumentDraft key={documentId} document={document} />
      )}

      <FormDrawer
        title="Rename document"
        isOpen={isRenameOpen}
        onOpenChange={setIsRenameOpen}
      >
        <RenameDocumentForm
          document={document}
          onDone={() => setIsRenameOpen(false)}
        />
      </FormDrawer>
    </div>
  );
}
