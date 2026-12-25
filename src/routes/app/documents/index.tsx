import { Button, Card, Chip } from "@heroui/react";
import { buttonVariants } from "@heroui/styles";
import { noop, useInfiniteQuery } from "@tanstack/react-query";
import {
  createFileRoute,
  Link,
  stripSearchParams,
} from "@tanstack/react-router";
import {
  ChevronRight,
  FileCheck,
  FilePlus,
  Files,
  ReceiptText,
} from "lucide-react";

import { CreateConfirmationForm } from "@/components/documents/create-form";
import { EmptyCard } from "@/components/ui/empty-card";
import { FormDrawer } from "@/components/ui/form-drawer";
import { PageHeader } from "@/components/ui/page-header";
import { PagedList } from "@/components/ui/paged-list";
import { useDb } from "@/hooks/use-db";
import { createDb } from "@/lib/appwrite/db";
import { formatDate } from "@/lib/format";
import { documentsSearchSchema } from "@/lib/schemas/document";
import { documentQueries } from "@/queries/documents";

export const Route = createFileRoute("/app/documents/")({
  validateSearch: documentsSearchSchema,
  search: { middlewares: [stripSearchParams({ create: false })] },
  loader: ({ context: { auth, queryClient } }) => {
    void queryClient
      .infiniteQuery(documentQueries.list(createDb(auth)))
      .catch(noop);
  },
  component: DocumentsPage,
});

function DocumentsPage() {
  const { create, student } = Route.useSearch();
  const navigate = Route.useNavigate();
  const documents = useInfiniteQuery(documentQueries.list(useDb()));

  return (
    <div className="space-y-8">
      <PageHeader
        icon={Files}
        title="Documents"
        description="Payment confirmations for your students and income listings for your taxes."
      >
        <div className="flex flex-col gap-2 sm:flex-row">
          <Link
            to="/app/documents/income"
            className={buttonVariants({
              variant: "secondary",
              className: "min-h-11",
            })}
          >
            <FilePlus className="size-4" /> New income listing
          </Link>
          <Button
            className="min-h-11"
            onPress={() => navigate({ search: { create: true } })}
          >
            <FilePlus className="size-4" /> New payment confirmation
          </Button>
        </div>
      </PageHeader>

      <PagedList
        query={documents}
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
        empty={
          <EmptyCard
            icon={Files}
            title="No documents yet"
            description="Confirm a student's payments, or list a whole year for your tax return."
          />
        }
      >
        {({ $id, $createdAt, name, type, fileId, student }) => {
          const isListing = type === "income_listing";
          const Icon = isListing ? ReceiptText : FileCheck;
          return (
            <Card className="stretched-card flex flex-row items-center gap-3 p-4">
              <Icon className="size-6 shrink-0 text-accent" />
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
                <p className="truncate text-sm text-muted">
                  {isListing
                    ? "All students"
                    : (student?.name ?? "Deleted student")}
                  , created on {formatDate($createdAt)}
                </p>
              </div>
              <Chip
                size="sm"
                variant="soft"
                color={fileId ? "success" : "warning"}
              >
                {fileId ? "Finalised" : "Draft"}
              </Chip>
              <ChevronRight className="size-4 shrink-0 text-muted" />
            </Card>
          );
        }}
      </PagedList>

      <FormDrawer
        title="New payment confirmation"
        isOpen={create}
        onOpenChange={(isOpen) => {
          if (!isOpen) void navigate({ search: {}, replace: true });
        }}
      >
        <CreateConfirmationForm
          studentId={student}
          onCreated={(documentId) =>
            navigate({
              to: "/app/documents/$documentId",
              params: { documentId },
            })
          }
        />
      </FormDrawer>
    </div>
  );
}
