import { expect, it } from "vitest";

import { PAGE_SIZE } from "@/lib/appwrite/db";

import { loadAllRows } from "./paid-sessions";

/** A database with `stored` rows that counts `counts` of them, one number per call. */
function fakeDb(stored: number, counts: number[] = [stored]) {
  const rows = Array.from({ length: stored }, (_, id) => ({ $id: `row${id}` }));
  let calls = 0;
  return {
    count: async () => counts[Math.min(calls++, counts.length - 1)],
    page: async (_table: string, queries: string[]) => {
      const offset = queries
        .map((query) => JSON.parse(query) as { method: string; values: number[] })
        .find(({ method }) => method === "offset")?.values[0];
      return rows.slice(offset, (offset ?? 0) + PAGE_SIZE);
    },
  } as unknown as Parameters<typeof loadAllRows>[0];
}

const load = (db: Parameters<typeof loadAllRows>[0]) =>
  loadAllRows(db, "tutoring_sessions", []);

it.each([0, 1, 25, 26, 300])("loads all of %i rows", async (stored) => {
  const rows = await load(fakeDb(stored));
  expect(new Set(rows.map(({ $id }) => $id)).size).toBe(stored);
});

it("fails instead of returning only some rows", async () => {
  await expect(load(fakeDb(299, [300]))).rejects.toThrow("299 of 300");
});

it("fails when a row is added while loading", async () => {
  await expect(load(fakeDb(300, [300, 301]))).rejects.toThrow();
});
