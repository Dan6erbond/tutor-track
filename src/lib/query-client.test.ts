import { InfiniteQueryObserver } from "@tanstack/react-query";
import { expect, it, vi } from "vitest";

import { PAGE_SIZE } from "@/lib/appwrite/db";

import { createQueryClient, pagedQueryOptions } from "./query-client";

it("loads the following page after the last row and stops at a short page", async () => {
  const rows = Array.from({ length: PAGE_SIZE + 3 }, (_, i) => ({ $id: `r${i}` }));
  const loadPage = vi.fn((cursor: string | null) => {
    const start = cursor ? rows.findIndex((row) => row.$id === cursor) + 1 : 0;
    return Promise.resolve(rows.slice(start, start + PAGE_SIZE));
  });
  const observer = new InfiniteQueryObserver(
    createQueryClient(),
    pagedQueryOptions(["students"], loadPage),
  );
  await observer.refetch();
  expect(observer.getCurrentResult().hasNextPage).toBe(true);
  const last = await observer.fetchNextPage();
  expect(last.data).toEqual(rows);
  expect(last.hasNextPage).toBe(false);
  expect(loadPage.mock.calls.map(([cursor]) => cursor)).toEqual([null, `r${PAGE_SIZE - 1}`]);
});

it("refetches lists that embed the written table, and leaves others alone", async () => {
  const client = createQueryClient();
  client.setQueryData(["tutoring_sessions", "list"], []);
  client.setQueryData(["document_templates", "list"], []);
  await client
    .getMutationCache()
    .build(client, { mutationFn: () => Promise.resolve(), meta: { writes: ["students"] } })
    .execute(undefined);
  const stale = (table: "tutoring_sessions" | "document_templates") =>
    client.getQueryState([table, "list"])?.isInvalidated;
  expect(stale("tutoring_sessions")).toBe(true);
  expect(stale("document_templates")).toBe(false);
});
