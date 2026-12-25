import { mutationOptions } from "@tanstack/react-query";

import type { Db } from "@/lib/appwrite/db";
import type { DocumentDetail, RowInput } from "@/lib/appwrite/rows";
import type { RowId } from "@/lib/schemas/common";

type DocumentInput = RowInput["documents"];

/** Appwrite stores the links separately from the row, so read back that every one arrived. */
async function checkLinked(
  db: Db,
  id: RowId<"documents">,
  { sessions }: Partial<DocumentInput>,
) {
  if (!sessions) return;
  const stored = await db.get<{ sessions: { $id: string }[] }>(
    "documents",
    id,
    ["sessions.$id"],
  );
  const linked = new Set(stored.sessions.map(({ $id }) => $id));
  const missing = sessions.filter((session) => !linked.has(session)).length;
  if (missing > 0)
    throw new Error(
      `${missing} of ${sessions.length} sessions were not added. Open the draft and save its sessions again before you export it.`,
    );
}

export const documentMutations = {
  create: (db: Db) =>
    mutationOptions({
      mutationFn: async (data: DocumentInput) => {
        const id = await db.create("documents", data);
        await checkLinked(db, id, data);
        return id;
      },
      meta: {
        writes: ["documents"],
        success: "Draft created",
      },
    }),

  update: (db: Db, id: RowId<"documents">) =>
    mutationOptions({
      mutationFn: async (data: Partial<DocumentInput>) => {
        await db.update("documents", id, data);
        await checkLinked(db, id, data);
      },
      meta: { writes: ["documents"], success: "Draft saved" },
    }),

  /** Changes only the name, also of a finished document: its PDF stays as it is. */
  rename: (db: Db, id: RowId<"documents">) =>
    mutationOptions({
      mutationFn: ({ name }: Pick<DocumentInput, "name">) =>
        db.update("documents", id, { name }),
      meta: { writes: ["documents"], success: "Document renamed" },
    }),

  /** Generates the PDF, stores it and links it, which finalises the document. */
  exportPdf: (db: Db, id: RowId<"documents">) =>
    mutationOptions({
      mutationFn: async (generatePdf: () => Promise<BlobPart>) => {
        const storedFileId = async () =>
          (
            await db.get<Pick<DocumentDetail, "fileId">>(
              "documents",
              id,
              ["fileId"],
            )
          ).fileId;
        if (await storedFileId())
          throw new Error("This document was already exported.");
        const file = new File([await generatePdf()], `document-${id}.pdf`, {
          type: "application/pdf",
        });
        const fileId = await db.uploadFile(file);
        try {
          await db.update("documents", id, { fileId });
        } catch (error) {
          // The write may have arrived although its response got lost. Only remove the
          // upload when the row certainly does not link to it.
          const isLinked = await storedFileId().then(
            (stored) => stored === fileId,
            () => true,
          );
          if (!isLinked) await db.deleteFile(fileId).catch(() => undefined);
          throw error;
        }
      },
      meta: {
        writes: ["documents"],
        success: "PDF created",
        failure: "Could not create the PDF",
      },
    }),
};
