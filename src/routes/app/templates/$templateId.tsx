import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";

import { TemplateEditor } from "@/components/templates/editor";
import { useDb } from "@/hooks/use-db";
import { createDb } from "@/lib/appwrite/db";
import { createZodParams, loadOrNotFound } from "@/lib/router";
import { pdfmeTemplateCodec } from "@/lib/schemas/template";
import { templateParamsSchema } from "@/lib/schemas/template-route";
import { templateMutations } from "@/mutations/templates";
import { templateQueries } from "@/queries/templates";

export const Route = createFileRoute("/app/templates/$templateId")({
  params: createZodParams(templateParamsSchema),
  loader: async ({ context: { auth, queryClient }, params: { templateId } }) => {
    await loadOrNotFound(
      queryClient.query({
        ...templateQueries.detail(createDb(auth), templateId),
        // The editor keeps the version it opens with, so that must be the latest.
        staleTime: 0,
      }),
    );
  },
  component: EditTemplatePage,
});

function EditTemplatePage() {
  const db = useDb();
  const { templateId } = Route.useParams();
  const { data: template } = useSuspenseQuery(
    templateQueries.detail(db, templateId),
  );
  const save = useMutation(
    templateMutations.save(db, { id: templateId, isStored: true }),
  );
  // Throws on an unreadable layout: opening it as blank would overwrite it on save.
  // The name is not checked here, so the form can ask for a valid one.
  const defaultValues = useMemo(
    () => ({
      name: template.name,
      template: pdfmeTemplateCodec.encode(template.template),
    }),
    [template],
  );

  return (
    <TemplateEditor
      key={templateId}
      defaultValues={defaultValues}
      title="Edit template"
      onSave={save.mutateAsync}
    />
  );
}
