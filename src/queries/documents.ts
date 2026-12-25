import { queryOptions } from "@tanstack/react-query";
import { Query } from "appwrite";

import type { Db } from "@/lib/appwrite/db";
import type { DocumentDetail, DocumentSummary } from "@/lib/appwrite/rows";
import { pagedQueryOptions } from "@/lib/query-client";

import { loadAllRows } from "./paid-sessions";

export const documentQueries = {
  list: (db: Db, studentId?: string) =>
    pagedQueryOptions<DocumentSummary>(
      ["documents", "list", db.userId, { studentId }],
      (cursor) =>
        db.page(
          "documents",
          [
            // Not `template.*`: that would load the full PDF layout of every entry.
            Query.select(["*", "student.*", "template.$id", "template.name"]),
            Query.orderDesc("$createdAt"),
            ...(studentId ? [Query.equal("student", studentId)] : []),
          ],
          cursor,
        ),
    ),

  detail: (db: Db, id: string) =>
    queryOptions({
      queryKey: ["documents", "detail", id],
      queryFn: () =>
        db.get<DocumentDetail>("documents", id, [
          "*",
          "student.*",
          "template.*",
          "sessions.*",
          "sessions.subject.*",
          "sessions.student.*",
        ]),
    }),

  /** Ids of the sessions that are on a payment confirmation of the student. */
  confirmedSessionIds: (db: Db, studentId: string) =>
    queryOptions({
      queryKey: [
        "documents",
        "confirmed-sessions",
        db.userId,
        studentId,
      ],
      queryFn: async () => {
        const confirmations = await loadAllRows<{
          $id: string;
          sessions: { $id: string }[];
        }>(
          db,
          "documents",
          [
            Query.equal("student", studentId),
            Query.equal("type", "payment_confirmation"),
          ],
          [Query.select(["$id", "sessions.$id"])],
        );
        return confirmations.flatMap(({ sessions }) =>
          sessions.map(({ $id }) => $id),
        );
      },
    }),
};
