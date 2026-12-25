import { mutationOptions } from "@tanstack/react-query";

import type { Db } from "@/lib/appwrite/db";
import type { RowInput } from "@/lib/appwrite/rows";
import type { RowId } from "@/lib/schemas/common";

type SubjectInput = RowInput["subjects"];

export const subjectMutations = {
  create: (db: Db) =>
    mutationOptions({
      mutationFn: (data: SubjectInput) => db.create("subjects", data),
      meta: { writes: ["subjects"], success: "Subject created" },
    }),

  update: (db: Db, id: RowId<"subjects">) =>
    mutationOptions({
      mutationFn: (data: Partial<SubjectInput>) =>
        db.update("subjects", id, data),
      meta: { writes: ["subjects"], success: "Subject saved" },
    }),

  archive: (db: Db, id: RowId<"subjects">) =>
    mutationOptions({
      mutationFn: () =>
        db.update("subjects", id, { archivedAt: new Date().toISOString() }),
      meta: { writes: ["subjects"], success: "Subject archived" },
    }),
};
