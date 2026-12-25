import { describe, expect, it } from "vitest";

import type { RowId } from "@/lib/schemas/common";

import { sessionAmount, type UnpaidSession, unpaidTotals } from "./billing";

describe("sessionAmount", () => {
  it.each([
    [80, 60, 80],
    [80, 45, 60],
    [50, 50, 41.65], // 41.666…
    [70, 50, 58.35], // 58.333…
    [80.1, 45, 60.1], // 60.075, exactly between two steps
    [0, 60, 0],
    [80, 0, 0],
    [null, 60, null],
    [80, null, null],
  ])("a rate of %s for %s minutes costs %s", (rate, minutes, amount) => {
    expect(sessionAmount(rate, minutes)).toBe(amount);
  });
});

describe("unpaidTotals", () => {
  const student = (id: string, hourlyRate: number | null) => ({
    $id: id as RowId<"students">,
    name: id,
    hourlyRate,
  });
  const session = (
    owner: UnpaidSession["student"],
    duration: number | null,
  ): UnpaidSession => ({
    $id: "session" as RowId<"tutoring_sessions">,
    student: owner,
    duration,
  });
  const anna = student("Anna", 80);
  const ben = student("Ben", null);
  const cleo = student("Cleo", 100);

  it("groups by student, largest amount first, unknown amounts last", () => {
    const totals = unpaidTotals([
      session(ben, 60),
      session(anna, 60),
      session(cleo, 90),
      session(null, 30),
      session(anna, 45),
      session(ben, 30),
    ]);
    expect(totals).toEqual([
      { student: cleo, sessions: 1, minutes: 90, amount: 150, withoutAmount: 0 },
      { student: anna, sessions: 2, minutes: 105, amount: 140, withoutAmount: 0 },
      { student: ben, sessions: 2, minutes: 90, amount: null, withoutAmount: 2 },
      { student: null, sessions: 1, minutes: 30, amount: null, withoutAmount: 1 },
    ]);
  });

  it("counts the sessions missing from an incomplete amount", () => {
    expect(unpaidTotals([session(anna, 60), session(anna, null)])).toEqual([
      { student: anna, sessions: 2, minutes: 60, amount: 80, withoutAmount: 1 },
    ]);
  });

  it("sums the rounded price of each session without decimal errors", () => {
    const cheap = student("Dan", 0.1);
    const [{ amount }] = unpaidTotals(
      Array.from({ length: 3 }, () => session(cheap, 60)),
    );
    expect(amount).toBe(0.3);
  });
});
