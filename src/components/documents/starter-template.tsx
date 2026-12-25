import { Button } from "@heroui/react";
import { useInfiniteQuery, useMutation } from "@tanstack/react-query";
import { FilePlus2 } from "lucide-react";
import { useEffect } from "react";

import { useDb } from "@/hooks/use-db";
import { templateMutations } from "@/mutations/templates";
import { templateQueries } from "@/queries/templates";

const STARTER_NAMES = {
  confirmation: "Payment confirmation",
  income: "Income listing",
};

/**
 * Selects the user's copy of a pre-built template, or offers to add one. Without it, a first
 * document would need a detour through the template editor.
 */
export function StarterTemplate({
  starter,
  value,
  onChange,
}: {
  starter: keyof typeof STARTER_NAMES;
  value: string;
  onChange: (id: string) => void;
}) {
  const db = useDb();
  const name = STARTER_NAMES[starter];
  const { data: templates } = useInfiniteQuery(templateQueries.list(db));
  const create = useMutation(templateMutations.create(db));
  const existing = templates?.find(
    (template) => template.name.toLowerCase() === name.toLowerCase(),
  )?.$id;

  useEffect(() => {
    if (existing && !value) onChange(existing);
    // Only when the list arrives, so clearing the field by hand stays possible.
  }, [existing]);

  if (!templates || existing) return null;

  const add = async () => {
    // PDFMe is large, so it only loads when it is needed.
    const { TEMPLATE_STARTERS } = await import("@/lib/pdfme/starters");
    onChange(
      await create.mutateAsync({
        name,
        template: JSON.stringify(TEMPLATE_STARTERS[starter].template),
      }),
    );
  };

  return (
    <Button
      variant="secondary"
      className="h-auto min-h-11 w-full whitespace-normal"
      isPending={create.isPending}
      onPress={() => add().catch(console.error)}
    >
      <FilePlus2 className="size-4 shrink-0" /> Use the pre-built “{name}”
    </Button>
  );
}
