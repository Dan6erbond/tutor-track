import { queryOptions } from "@tanstack/react-query";
import { Query } from "appwrite";

import type { Db } from "@/lib/appwrite/db";
import type { Student } from "@/lib/appwrite/rows";
import { pagedQueryOptions } from "@/lib/query-client";

const active = Query.isNull("archivedAt");

export const studentQueries = {
  list: (db: Db, search = "") => {
    const term = search.trim();
    return pagedQueryOptions<Student>(
      ["students", "list", db.userId, { search: term }],
      (cursor) =>
        db.page(
          "students",
          [
            active,
            Query.orderAsc("name"),
            ...(term
              ? [
                  Query.or([
                    Query.contains("name", term),
                    Query.contains("email", term),
                  ]),
                ]
              : []),
          ],
          cursor,
        ),
    );
  },

  count: (db: Db) =>
    queryOptions({
      queryKey: ["students", "count", db.userId],
      queryFn: () => db.count("students", [active]),
    }),

  detail: (db: Db, id: string) =>
    queryOptions({
      queryKey: ["students", "detail", id],
      queryFn: () => db.get<Student>("students", id),
    }),
};
