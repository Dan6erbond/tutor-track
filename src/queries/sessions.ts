import { queryOptions } from "@tanstack/react-query";
import { Query } from "appwrite";

import { type Db, PAGE_SIZE } from "@/lib/appwrite/db";
import type { Session } from "@/lib/appwrite/rows";
import { type UnpaidSession, unpaidTotals } from "@/lib/billing";
import type { DayRange } from "@/lib/day";
import { pagedQueryOptions } from "@/lib/query-client";
import type { SessionFilter } from "@/lib/schemas/session";

const SELECT = ["*", "student.*", "subject.*"];

// A function because "upcoming" and "open" depend on the current time.
const filterQueries = (filter: SessionFilter): string[] => {
  switch (filter) {
    case "upcoming":
      return [
        Query.greaterThanEqual("date", new Date().toISOString()),
        Query.isNull("completedAt"),
        Query.isNull("cancelledAt"),
      ];
    case "open":
      return [
        Query.lessThan("date", new Date().toISOString()),
        Query.isNull("completedAt"),
        Query.isNull("cancelledAt"),
      ];
    case "completed":
      return [Query.isNotNull("completedAt")];
    case "cancelled":
      return [Query.isNotNull("cancelledAt")];
    case "unpaid":
      return [
        Query.isNotNull("completedAt"),
        Query.isNull("cancelledAt"),
        Query.isNull("paidAt"),
      ];
    case "all":
      return [];
  }
};

interface SessionScope {
  studentId?: string;
  /** Only sessions that start before this moment. */
  before?: string;
  /** Only sessions with something written in their notes. */
  hasNotes?: boolean;
}

const scopeQueries = ({ studentId, before, hasNotes }: SessionScope) => [
  ...(studentId ? [Query.equal("student", studentId)] : []),
  ...(before ? [Query.lessThan("date", before)] : []),
  ...(hasNotes ? [Query.isNotNull("notes")] : []),
];

interface SessionListOptions extends SessionScope {
  filter: SessionFilter;
}

export const sessionQueries = {
  /** Upcoming sessions run soonest first, everything else newest first. */
  list: (db: Db, { filter, ...scope }: SessionListOptions) =>
    pagedQueryOptions<Session>(
      ["tutoring_sessions", "list", db.userId, { filter, ...scope }],
      (cursor) =>
        db.page(
          "tutoring_sessions",
          [
            Query.select(SELECT),
            filter === "upcoming"
              ? Query.orderAsc("date")
              : Query.orderDesc("date"),
            ...filterQueries(filter),
            ...scopeQueries(scope),
          ],
          cursor,
        ),
    ),

  /** Sessions of one day in their order, without the cancelled ones. */
  day: (db: Db, { from, before }: DayRange) =>
    pagedQueryOptions<Session>(
      ["tutoring_sessions", "list", db.userId, { from, before }],
      (cursor) =>
        db.page(
          "tutoring_sessions",
          [
            Query.select(SELECT),
            Query.orderAsc("date"),
            Query.greaterThanEqual("date", from),
            Query.lessThan("date", before),
            Query.isNull("cancelledAt"),
          ],
          cursor,
        ),
    ),

  /**
   * Unpaid sessions summed up per student. A total over a part of the sessions would be
   * wrong, so this loads every page, but only the few columns it needs.
   */
  unpaidTotals: (db: Db, studentId?: string) =>
    queryOptions({
      queryKey: ["tutoring_sessions", "unpaid-totals", db.userId, { studentId }],
      queryFn: async () => {
        const sessions: UnpaidSession[] = [];
        let page: UnpaidSession[];
        do {
          page = await db.page<UnpaidSession>(
            "tutoring_sessions",
            [
              Query.select([
                "$id",
                "duration",
                "student.$id",
                "student.name",
                "student.hourlyRate",
              ]),
              ...filterQueries("unpaid"),
              ...scopeQueries({ studentId }),
            ],
            sessions.at(-1)?.$id ?? null,
          );
          sessions.push(...page);
        } while (page.length === PAGE_SIZE);
        return unpaidTotals(sessions);
      },
    }),

  count: (db: Db, filter: SessionFilter, scope: SessionScope = {}) =>
    queryOptions({
      queryKey: ["tutoring_sessions", "count", db.userId, { filter, ...scope }],
      queryFn: () =>
        db.count("tutoring_sessions", [
          ...filterQueries(filter),
          ...scopeQueries(scope),
        ]),
    }),

  detail: (db: Db, id: string) =>
    queryOptions({
      queryKey: ["tutoring_sessions", "detail", id],
      queryFn: () => db.get<Session>("tutoring_sessions", id, SELECT),
    }),
};
