import { queryOptions } from "@tanstack/react-query";
import { Query } from "appwrite";

import type { Db } from "@/lib/appwrite/db";
import type { Subject } from "@/lib/appwrite/rows";
import { pagedQueryOptions } from "@/lib/query-client";

const active = Query.isNull("archivedAt");

export const subjectQueries = {
  list: (db: Db) =>
    pagedQueryOptions<Subject>(["subjects", "list", db.userId], (cursor) =>
      db.page("subjects", [active, Query.orderAsc("name")], cursor),
    ),

  count: (db: Db) =>
    queryOptions({
      queryKey: ["subjects", "count", db.userId],
      queryFn: () => db.count("subjects", [active]),
    }),

  detail: (db: Db, id: string) =>
    queryOptions({
      queryKey: ["subjects", "detail", id],
      queryFn: () => db.get<Subject>("subjects", id),
    }),
};
