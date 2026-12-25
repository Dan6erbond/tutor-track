import { MutationObserver, QueryClient } from "@tanstack/react-query";
import { expect, it, vi } from "vitest";

import type { Db } from "@/lib/appwrite/db";
import { periodColumns, yearPeriod } from "@/lib/period";
import type { RowId } from "@/lib/schemas/common";

import { documentMutations } from "./documents";

const id = "document1" as RowId<"documents">;
const sessions = ["s1", "s2"] as RowId<"tutoring_sessions">[];

const createFakeDb = (linked: string[]) => ({
  update: vi.fn().mockResolvedValue(undefined),
  get: vi
    .fn()
    .mockResolvedValue({ sessions: linked.map(($id) => ({ $id })) }),
});

it("changes nothing but the name when renaming, so a finished PDF stays", async () => {
  const db = createFakeDb([]);
  await new MutationObserver(
    new QueryClient(),
    documentMutations.rename(db as unknown as Db, id),
  ).mutate({ name: "Taxes" });
  expect(db.update).toHaveBeenCalledExactlyOnceWith("documents", id, {
    name: "Taxes",
  });
});

it("reports sessions that did not arrive", async () => {
  const change = { sessions, ...periodColumns(yearPeriod(2025)) };
  const save = (linked: string[]) => {
    const db = createFakeDb(linked);
    return new MutationObserver(
      new QueryClient(),
      documentMutations.update(db as unknown as Db, id),
    ).mutate(change);
  };
  await expect(save(["s1", "s2"])).resolves.toBeUndefined();
  await expect(save(["s1"])).rejects.toThrow("1 of 2 sessions were not added");
});
