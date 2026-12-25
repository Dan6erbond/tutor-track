import { mutationOptions } from "@tanstack/react-query";

import type { Db } from "@/lib/appwrite/db";
import type { RowInput } from "@/lib/appwrite/rows";
import { isConflict } from "@/lib/query-client";
import type { RowId } from "@/lib/schemas/common";

type TemplateInput = RowInput["document_templates"];

/**
 * The template an editor saves to. Its id is known before it is stored, and `isStored` changes in
 * place, because the next save can follow before React renders again.
 */
export interface TemplateTarget {
  id: RowId<"document_templates">;
  isStored: boolean;
}

export const templateMutations = {
  create: (db: Db) =>
    mutationOptions({
      mutationFn: (data: TemplateInput) =>
        db.create("document_templates", data),
      meta: { writes: ["document_templates"], success: "Template created" },
    }),

  /** Creates the template with the first save and updates it with every later one. */
  save: (db: Db, target: TemplateTarget) =>
    mutationOptions({
      mutationFn: async (data: TemplateInput) => {
        if (!target.isStored) {
          try {
            await db.create("document_templates", data, target.id);
            target.isStored = true;
            return;
          } catch (error) {
            // An earlier attempt arrived although its response got lost.
            if (!isConflict(error)) throw error;
            target.isStored = true;
          }
        }
        await db.update("document_templates", target.id, data);
      },
      meta: { writes: ["document_templates"], success: "Template saved" },
    }),
};
