import { queryOptions } from "@tanstack/react-query";
import { Query } from "appwrite";

import type { TableId } from "@/lib/appwrite/const";
import { type Db, PAGE_SIZE } from "@/lib/appwrite/db";
import type { Session } from "@/lib/appwrite/rows";
import { type Period, periodBounds, swissDay, yearPeriod } from "@/lib/period";

/**
 * Loads every row that matches, never only some of them: the ids must be as many as the
 * database counts, before and after loading. Otherwise it throws, because a document with
 * missing income must not be created.
 */
export async function loadAllRows<TRow extends { $id: string }>(
  db: Pick<Db, "page" | "count">,
  tableId: TableId,
  filters: string[],
  view: string[] = [],
): Promise<TRow[]> {
  const count = await db.count(tableId, filters);
  const pages = await Promise.all(
    Array.from({ length: Math.ceil(count / PAGE_SIZE) }, (_, index) =>
      db.page<TRow>(
        tableId,
        [
          ...filters,
          ...view,
          // Makes the order unique, so no row falls between two pages.
          Query.orderAsc("$id"),
          Query.offset(index * PAGE_SIZE),
        ],
        null,
      ),
    ),
  );
  const rows = [...new Map(pages.flat().map((row) => [row.$id, row])).values()];
  if (rows.length !== count || (await db.count(tableId, filters)) !== count)
    throw new Error(
      `Only ${rows.length} of ${count} entries could be loaded. Please try again.`,
    );
  return rows;
}

const paidIn = (period: Period) => {
  const { from, before } = periodBounds(period);
  return [
    Query.greaterThanEqual("paidAt", from),
    Query.lessThan("paidAt", before),
  ];
};

const ofStudent = (studentId?: string) =>
  studentId ? [Query.equal("student", studentId)] : [];

export interface PaidYear {
  year: number;
  count: number;
}

/** Paid sessions by the day of the payment, for all students or one. */
export const paidSessionQueries = {
  /** Every paid session of the period, or of all time without one. Rejects when one is missing. */
  list: (db: Db, period: Period | null, studentId?: string) =>
    queryOptions({
      queryKey: [
        "tutoring_sessions",
        "paid",
        db.userId,
        period && periodBounds(period),
        { studentId },
      ],
      queryFn: () =>
        loadAllRows<Session>(
          db,
          "tutoring_sessions",
          [
            ...(period ? paidIn(period) : [Query.isNotNull("paidAt")]),
            ...ofStudent(studentId),
          ],
          [
            Query.select(["*", "student.*", "subject.*"]),
            Query.orderAsc("paidAt"),
          ],
        ),
    }),

  /** Years with at least one paid session, newest first. */
  years: (db: Db, studentId?: string) =>
    queryOptions({
      queryKey: ["tutoring_sessions", "paid-years", db.userId, { studentId }],
      queryFn: async (): Promise<PaidYear[]> => {
        const edge = (order: string) =>
          db.page<Pick<Session, "$id" | "paidAt">>(
            "tutoring_sessions",
            [
              Query.isNotNull("paidAt"),
              ...ofStudent(studentId),
              Query.select(["$id", "paidAt"]),
              order,
            ],
            null,
          );
        const [[first], [last]] = await Promise.all([
          edge(Query.orderAsc("paidAt")),
          edge(Query.orderDesc("paidAt")),
        ]);
        if (!first?.paidAt || !last?.paidAt) return [];
        const newest = swissDay(last.paidAt).year;
        const years = await Promise.all(
          Array.from(
            { length: newest - swissDay(first.paidAt).year + 1 },
            async (_, index) => ({
              year: newest - index,
              count: await db.count("tutoring_sessions", [
                ...paidIn(yearPeriod(newest - index)),
                ...ofStudent(studentId),
              ]),
            }),
          ),
        );
        return years.filter(({ count }) => count > 0);
      },
    }),

  /** Completed sessions that took place in the period but were not paid yet. */
  unpaidCount: (db: Db, period: Period) => {
    const { from, before } = periodBounds(period);
    return queryOptions({
      queryKey: [
        "tutoring_sessions",
        "unpaid-count",
        db.userId,
        { from, before },
      ],
      queryFn: () =>
        db.count("tutoring_sessions", [
          Query.greaterThanEqual("date", from),
          Query.lessThan("date", before),
          Query.isNotNull("completedAt"),
          Query.isNull("cancelledAt"),
          Query.isNull("paidAt"),
        ]),
    });
  },
};
