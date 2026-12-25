import { mutationOptions } from "@tanstack/react-query";

import type { Db } from "@/lib/appwrite/db";
import type { RowInput } from "@/lib/appwrite/rows";
import type { RowId } from "@/lib/schemas/common";
import type { SessionStatus } from "@/lib/session-status";

type SessionInput = RowInput["tutoring_sessions"];

export const sessionMutations = {
  create: (db: Db) =>
    mutationOptions({
      mutationFn: (data: SessionInput) => db.create("tutoring_sessions", data),
      meta: { writes: ["tutoring_sessions"], success: "Session logged" },
    }),

  update: (db: Db, id: RowId<"tutoring_sessions">) =>
    mutationOptions({
      mutationFn: (data: Partial<SessionInput>) =>
        db.update("tutoring_sessions", id, data),
      meta: { writes: ["tutoring_sessions"], success: "Session saved" },
    }),

  setStatus: (db: Db, id: RowId<"tutoring_sessions">) =>
    mutationOptions({
      mutationFn: (status: SessionStatus) => {
        const now = new Date().toISOString();
        return db.update("tutoring_sessions", id, {
          completedAt: status === "completed" ? now : null,
          cancelledAt: status === "cancelled" ? now : null,
        });
      },
      meta: { writes: ["tutoring_sessions"], success: "Session updated" },
    }),
};
