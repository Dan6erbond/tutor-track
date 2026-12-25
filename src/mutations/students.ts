import { mutationOptions } from "@tanstack/react-query";

import type { Db } from "@/lib/appwrite/db";
import type { RowInput } from "@/lib/appwrite/rows";
import type { RowId } from "@/lib/schemas/common";

type StudentInput = RowInput["students"];

export const studentMutations = {
  create: (db: Db) =>
    mutationOptions({
      mutationFn: (data: StudentInput) => db.create("students", data),
      meta: { writes: ["students"], success: "Student registered" },
    }),

  update: (db: Db, id: RowId<"students">) =>
    mutationOptions({
      mutationFn: (data: Partial<StudentInput>) =>
        db.update("students", id, data),
      meta: { writes: ["students"], success: "Student saved" },
    }),

  archive: (db: Db, id: RowId<"students">) =>
    mutationOptions({
      mutationFn: () =>
        db.update("students", id, { archivedAt: new Date().toISOString() }),
      meta: { writes: ["students"], success: "Student archived" },
    }),
};
