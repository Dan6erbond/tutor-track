import { expect, it, vi } from "vitest";

import type { Db } from "@/lib/appwrite/db";
import { createQueryClient } from "@/lib/query-client";
import { type ScheduleChange, undoChange } from "@/lib/session-schedule";

import { sessionScheduleMutations } from "./session-schedule";

const id = "s1" as ScheduleChange["id"];
const at = (hour: number) => ({ date: `2026-01-05T${hour}:00:00.000Z`, duration: 50 });
const change = (from: number, to: number): ScheduleChange => ({ id, from: at(from), to: at(to) });

/** One session on a server whose first write is the slowest. */
function setup() {
  const row = { $id: id, ...at(10), completedAt: null, cancelledAt: null, paidAt: null } as
    ScheduleChange["from"] & Record<string, unknown>;
  let delay = 30;
  const update = vi.fn(async (_table: string, _id: string, data: object) => {
    await new Promise((resolve) => setTimeout(resolve, delay));
    delay = 0;
    Object.assign(row, data);
  });
  const db = { userId: "u1", update, get: async () => ({ ...row }) } as unknown as Db;
  const client = createQueryClient();
  const run = (variables: ScheduleChange) =>
    client
      .getMutationCache()
      .build(client, sessionScheduleMutations.change(db))
      .execute(variables);
  return { row, update, run };
}

it("writes quick moves in the order they were made, and undo restores the exact schedule", async () => {
  const { row, update, run } = setup();
  await Promise.all([run(change(10, 11)), run(change(11, 12)), run(undoChange(change(11, 12)))]);
  expect(update.mock.calls.map(([, , data]) => data)).toEqual([
    { date: at(11).date },
    { date: at(12).date },
    { date: at(11).date },
  ]);
  expect(row).toMatchObject(at(11));
});

it("does not undo over a newer change", async () => {
  const { row, run } = setup();
  await run(change(10, 11));
  await run(change(11, 12));
  await expect(run(undoChange(change(10, 11)))).rejects.toThrow("in the meantime");
  expect(row).toMatchObject(at(12));
});

it("does not touch a session that was completed or paid meanwhile", async () => {
  for (const column of ["completedAt", "paidAt"]) {
    const { row, update, run } = setup();
    row[column] = "2026-01-05T15:00:00.000Z";
    await expect(run(change(10, 11))).rejects.toThrow("in the meantime");
    expect(update).not.toHaveBeenCalled();
  }
});
