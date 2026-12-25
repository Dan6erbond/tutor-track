import { expect, it, vi } from "vitest";

import { type Db, PAGE_SIZE } from "@/lib/appwrite/db";
import { createQueryClient } from "@/lib/query-client";

import { sessionCalendarQueries } from "./session-calendar";

const period = { from: "2026-01-04T23:00:00.000Z", before: "2026-01-11T23:00:00.000Z" };

it("loads every page, starting a day early", async () => {
  // Exactly two full pages, so the end only shows with an empty third one.
  const rows = Array.from({ length: PAGE_SIZE * 2 }, (_, i) => ({
    $id: `r${i}`,
    date: "2026-01-06T10:00:00.000Z",
    duration: 60,
  }));
  const page = vi.fn((_table: string, _queries: string[], cursor: string | null) => {
    const start = cursor ? rows.findIndex((row) => row.$id === cursor) + 1 : 0;
    return Promise.resolve(rows.slice(start, start + PAGE_SIZE));
  });
  const db = { userId: "u1", page } as unknown as Db;
  const options = sessionCalendarQueries.period(db, period);

  expect(await createQueryClient().fetchQuery(options)).toEqual(rows);
  expect(page.mock.calls.map(([, , cursor]) => cursor)).toEqual([null, "r24", "r49"]);
  expect(page.mock.calls[0][1].join()).toContain("2026-01-03T23:00:00.000Z");
  // Changes of sessions, students and subjects refetch by this first part.
  expect(options.queryKey[0]).toBe("tutoring_sessions");
});
