import { queryOptions } from "@tanstack/react-query";
import { Query } from "appwrite";

import { type Db, PAGE_SIZE } from "@/lib/appwrite/db";
import type { Session } from "@/lib/appwrite/rows";
import type { DayRange } from "@/lib/day";
import { overlapsPeriod } from "@/lib/session-calendar";

// The end of a session is not a column. No session lasts longer than a day.
const LONGEST_SESSION = 24 * 60 * 60_000;

/** All pages of a cursor-paged list, for views that cannot load more on scroll. */
export async function loadAllPages<TRow extends { $id: string }>(
  loadPage: (cursor: string | null) => Promise<TRow[]>,
) {
  const rows: TRow[] = [];
  for (let cursor: string | null = null; ; ) {
    const page = await loadPage(cursor);
    rows.push(...page);
    if (page.length < PAGE_SIZE) return rows;
    cursor = page[page.length - 1].$id;
  }
}

export const sessionCalendarQueries = {
  /** Every session that overlaps the period, earliest first. */
  period: (db: Db, period: DayRange) =>
    queryOptions({
      queryKey: ["tutoring_sessions", "calendar", db.userId, period],
      queryFn: () =>
        loadAllPages((cursor) =>
          db.page<Session>(
            "tutoring_sessions",
            [
              Query.select(["*", "student.*", "subject.*"]),
              Query.greaterThanEqual(
                "date",
                new Date(
                  Date.parse(period.from) - LONGEST_SESSION,
                ).toISOString(),
              ),
              Query.lessThan("date", period.before),
              Query.orderAsc("date"),
            ],
            cursor,
          ),
        ),
      select: (sessions) =>
        sessions.filter((session) => overlapsPeriod(session, period)),
    }),
};
