import { queryOptions } from "@tanstack/react-query";
import { Query } from "appwrite";

import type { Db } from "@/lib/appwrite/db";
import type { Template, TemplateSummary } from "@/lib/appwrite/rows";
import { pagedQueryOptions } from "@/lib/query-client";

// Leaves out the PDF layout, which can be megabytes with a background PDF.
const SUMMARY = ["$id", "$createdAt", "$updatedAt", "name"];

export const templateQueries = {
  list: (db: Db) =>
    pagedQueryOptions<TemplateSummary>(
      ["document_templates", "list", db.userId],
      (cursor) =>
        db.page(
          "document_templates",
          [Query.select(SUMMARY), Query.orderAsc("name")],
          cursor,
        ),
    ),

  summary: (db: Db, id: string) =>
    queryOptions({
      queryKey: ["document_templates", "summary", id],
      queryFn: () => db.get<TemplateSummary>("document_templates", id, SUMMARY),
    }),

  detail: (db: Db, id: string) =>
    queryOptions({
      queryKey: ["document_templates", "detail", id],
      queryFn: () => db.get<Template>("document_templates", id),
    }),
};
