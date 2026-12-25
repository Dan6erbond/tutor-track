import { buttonVariants } from "@heroui/styles";
import { useMutation } from "@tanstack/react-query";
import { createFileRoute, Link, Navigate } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { useMemo, useState } from "react";
import { useIsMounted } from "usehooks-ts";

import { TemplateEditor } from "@/components/templates/editor";
import { StarterCards } from "@/components/templates/starter-cards";
import { useDb } from "@/hooks/use-db";
import { newRowId } from "@/lib/appwrite/db";
import { TEMPLATE_STARTERS } from "@/lib/pdfme/starters";
import type { RowId } from "@/lib/schemas/common";
import {
  newTemplateSearchSchema,
  type TemplateStarter,
} from "@/lib/schemas/template-route";
import { type TemplateTarget, templateMutations } from "@/mutations/templates";

export const Route = createFileRoute("/app/templates/new")({
  validateSearch: newTemplateSearchSchema,
  component: NewTemplatePage,
});

function NewTemplatePage() {
  const { start, created } = Route.useSearch();
  if (start) return <NewTemplate key={start} start={start} created={created} />;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex items-start gap-2">
        <Link
          to="/app/templates"
          aria-label="Back to templates"
          className={buttonVariants({
            variant: "ghost",
            isIconOnly: true,
            className: "size-11 shrink-0",
          })}
        >
          <ChevronLeft className="size-5" />
        </Link>
        <div className="min-w-0 space-y-1 pt-1">
          <h1 className="title-page">New template</h1>
          <p className="text-muted">
            Choose what to start from. You can change everything afterwards.
          </p>
        </div>
      </header>
      <StarterCards />
    </div>
  );
}

/**
 * Stays open after the first save, so the designer keeps its selection and undo history. Only the
 * address changes to the page of the created template, which opens when the user reloads.
 */
function NewTemplate({
  start,
  created,
}: {
  start: TemplateStarter;
  created?: RowId<"document_templates">;
}) {
  const navigate = Route.useNavigate();
  const isMounted = useIsMounted();
  // Set from the beginning when the user comes back through the browser history.
  const [createdBefore] = useState(created);
  const [target] = useState<TemplateTarget>(() => ({
    id: newRowId(),
    isStored: false,
  }));
  const save = useMutation(templateMutations.save(useDb(), target));
  const { name, template } = TEMPLATE_STARTERS[start];
  const defaultValues = useMemo(
    () => ({ name, template: structuredClone(template) }),
    [name, template],
  );

  if (createdBefore)
    return (
      <Navigate
        to="/app/templates/$templateId"
        params={{ templateId: createdBefore }}
        replace
      />
    );

  return (
    <TemplateEditor
      title={created ? "Edit template" : "New template"}
      defaultValues={defaultValues}
      onSave={async (values) => {
        await save.mutateAsync(values);
        // The user may have left the page while it was saving.
        if (created || !isMounted()) return;
        void navigate({
          search: { start, created: target.id },
          mask: {
            to: "/app/templates/$templateId",
            params: { templateId: target.id },
            unmaskOnReload: true,
          },
          replace: true,
          resetScroll: false,
          // Edits made while saving are unsaved, but they stay on the page.
          ignoreBlocker: true,
        });
      }}
    />
  );
}
