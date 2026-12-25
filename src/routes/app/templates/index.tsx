import { Card } from "@heroui/react";
import { buttonVariants } from "@heroui/styles";
import { noop, useInfiniteQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, FileText, Plus } from "lucide-react";

import { EmptyCard } from "@/components/ui/empty-card";
import { PageHeader } from "@/components/ui/page-header";
import { PagedList } from "@/components/ui/paged-list";
import { useDb } from "@/hooks/use-db";
import { createDb } from "@/lib/appwrite/db";
import { formatDate } from "@/lib/format";
import { templateQueries } from "@/queries/templates";

export const Route = createFileRoute("/app/templates/")({
  loader: ({ context: { auth, queryClient } }) => {
    void queryClient
      .infiniteQuery(templateQueries.list(createDb(auth)))
      .catch(noop);
  },
  component: TemplatesPage,
});

function TemplatesPage() {
  const templates = useInfiniteQuery(templateQueries.list(useDb()));

  return (
    <div className="space-y-8">
      <PageHeader
        icon={FileText}
        title="Templates"
        description="Layouts for your payment confirmations and income listings."
      >
        <Link to="/app/templates/new" className={buttonVariants({ className: "min-h-11" })}>
          <Plus className="size-4" /> Create template
        </Link>
      </PageHeader>

      <PagedList
        query={templates}
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
        empty={
          <EmptyCard
            icon={FileText}
            title="No templates yet"
            description="Start from a ready-made payment confirmation or income listing."
          />
        }
      >
        {(template) => (
          <Card className="stretched-card flex flex-row items-center gap-4 p-4">
            <FileText className="size-7 shrink-0 text-accent" />
            <div className="min-w-0 flex-1">
              <h3 className="truncate title-card">
                <Link
                  to="/app/templates/$templateId"
                  params={{ templateId: template.$id }}
                  className="stretched-link"
                >
                  {template.name}
                </Link>
              </h3>
              <p className="text-sm text-muted">
                Updated {formatDate(template.$updatedAt)}
              </p>
            </div>
            <ChevronRight className="size-5 shrink-0 text-muted" />
          </Card>
        )}
      </PagedList>
    </div>
  );
}
