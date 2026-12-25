import { describe, expect, it } from "vitest";

import type { Session } from "@/lib/appwrite/rows";

import {
  applyChanges,
  changedColumns,
  isLatestChange,
  isMovable,
  isSameSchedule,
  moveSchedule,
  resizeSchedule,
  type ScheduleChange,
  undoChange,
} from "./session-schedule";

const ZURICH = "Europe/Zurich";
const MINUTE = 60_000;
const id = "s1" as ScheduleChange["id"];

describe("moving", () => {
  it.each([
    // [case, start, days, minutes, expected start]
    ["to another time", "2026-01-05T14:00:00.000+00:00", 1, 45, "2026-01-06T14:45:00.000Z"],
    ["back past midnight", "2026-01-05T23:30:00.000Z", 0, -60, "2026-01-05T22:30:00.000Z"],
    // The clocks change on March 29 and October 25; 15:00 stays 15:00.
    ["across the start of summer time", "2026-03-27T14:00:00.000Z", 3, 0, "2026-03-30T13:00:00.000Z"],
    ["back across the start of summer time", "2026-03-30T13:00:00.000Z", -3, 0, "2026-03-27T14:00:00.000Z"],
    ["across the end of summer time", "2026-10-23T13:00:00.000Z", 7, 0, "2026-10-30T14:00:00.000Z"],
    // 02:30 does not exist on that day.
    ["into the skipped hour", "2026-03-28T01:30:00.000Z", 1, 0, "2026-03-29T01:30:00.000Z"],
  ])("%s", (_, date, days, minutes, expected) => {
    expect(
      moveSchedule({ date, duration: 50 }, { days, milliseconds: minutes * MINUTE }, ZURICH),
    ).toEqual({ date: expected, duration: 50 });
  });

  it("leaves a missing duration missing", () => {
    const moved = moveSchedule(
      { date: "2026-01-05T14:00:00.000Z", duration: null },
      { days: 1, milliseconds: 0 },
      ZURICH,
    );
    expect(moved.duration).toBeNull();
  });
});

describe("changing the duration", () => {
  it.each([
    ["longer", "2026-01-05T14:00:00.000+00:00", 50, 0, 30, 80],
    ["shorter", "2026-01-05T14:00:00.000+00:00", 60, 0, -15, 45],
    ["never below one step", "2026-01-05T14:00:00.000+00:00", 20, 0, -30, 15],
    ["into the next day", "2026-01-05T22:00:00.000Z", 30, 1, -21 * 60, 210],
    // From 01:30 to 03:30 on the clock is one hour when 02:00 to 03:00 is skipped.
    ["across the clock change", "2026-03-29T00:30:00.000Z", 15, 0, 105, 60],
  ])("%s", (_, date, duration, days, minutes, expected) => {
    expect(
      resizeSchedule({ date, duration }, { days, milliseconds: minutes * MINUTE }, ZURICH),
    ).toEqual({ date, duration: expected });
  });
});

it("fixes completed, cancelled and paid sessions", () => {
  const open = { completedAt: null, cancelledAt: null, paidAt: null };
  const stamp = "2026-01-05T14:00:00.000Z";
  expect(isMovable(open)).toBe(true);
  expect(isMovable({ ...open, completedAt: stamp })).toBe(false);
  expect(isMovable({ ...open, cancelledAt: stamp })).toBe(false);
  expect(isMovable({ ...open, paidAt: stamp })).toBe(false);
});

describe("changes", () => {
  const before = { date: "2026-01-05T14:00:00.000+00:00", duration: 50 };
  const middle = { date: "2026-01-06T14:00:00.000Z", duration: 50 };
  const after = { date: "2026-01-07T14:00:00.000Z", duration: 50 };
  const first: ScheduleChange = { id, from: before, to: middle };
  const second: ScheduleChange = { id, from: middle, to: after };

  it("writes only the column that differs, and undo writes the stored text back", () => {
    expect(changedColumns(first)).toEqual({ date: middle.date });
    expect(changedColumns(undoChange(first))).toEqual({ date: before.date });
    const resized = { id, from: before, to: { ...before, duration: 65 } };
    expect(changedColumns(undoChange(resized))).toEqual({ duration: 50 });
  });

  it("shows the last change of a session and leaves the others alone", () => {
    const sessions = [{ $id: id, ...before }, { $id: "s2", ...before }] as Session[];
    const [moved, other] = applyChanges(sessions, [first, second]);
    expect(moved).toMatchObject(after);
    expect(other).toMatchObject(before);
    expect(applyChanges(sessions, [])).toBe(sessions);
  });

  it("offers undo only for the last change of a session", () => {
    const other = { ...second, id: "s2" as ScheduleChange["id"] };
    expect(isLatestChange([first, second, other], first)).toBe(false);
    expect(isLatestChange([first, second, other], second)).toBe(true);
  });

  it("compares moments, not their notation", () => {
    expect(isSameSchedule(before, { ...before, date: "2026-01-05T14:00:00.000Z" })).toBe(true);
    expect(isSameSchedule(before, { ...before, duration: null })).toBe(false);
    expect(isSameSchedule(before, middle)).toBe(false);
  });
});
