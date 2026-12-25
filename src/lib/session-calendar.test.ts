import { parseDate } from "@internationalized/date";
import { describe, expect, it } from "vitest";

import type { Session } from "@/lib/appwrite/rows";

import {
  calendarPeriod,
  calendarTitle,
  FALLBACK_DURATION,
  firstScrollTime,
  overlapsPeriod,
  pageCalendar,
  sessionEvent,
} from "./session-calendar";

const session = (values: object = {}) =>
  ({
    $id: "s1",
    date: "2026-01-05T14:00:00.000+00:00",
    duration: 60,
    completedAt: null,
    cancelledAt: null,
    paidAt: null,
    student: { name: "Mia" },
    subject: { name: "Maths", color: "#eab308" },
    ...values,
  }) as unknown as Session;

describe("calendarPeriod", () => {
  it.each([
    // [view, date, time zone, start, end]
    ["day", "2026-01-05", "Europe/Zurich", "2026-01-04T23:00:00.000Z", "2026-01-05T23:00:00.000Z"],
    // The clocks change on these days, so they last 23 and 25 hours.
    ["day", "2026-03-29", "Europe/Zurich", "2026-03-28T23:00:00.000Z", "2026-03-29T22:00:00.000Z"],
    ["day", "2026-10-25", "Europe/Zurich", "2026-10-24T22:00:00.000Z", "2026-10-25T23:00:00.000Z"],
    // A Sunday belongs to the week that started the Monday before.
    ["week", "2026-03-29", "Europe/Zurich", "2026-03-22T23:00:00.000Z", "2026-03-29T22:00:00.000Z"],
    ["week", "2026-01-01", "America/New_York", "2025-12-29T05:00:00.000Z", "2026-01-05T05:00:00.000Z"],
    // Six weeks from the Monday on or before the first.
    ["month", "2026-03-31", "Europe/Zurich", "2026-02-22T23:00:00.000Z", "2026-04-05T22:00:00.000Z"],
    ["month", "2026-06-15", "Europe/Zurich", "2026-05-31T22:00:00.000Z", "2026-07-12T22:00:00.000Z"],
  ] as const)("%s of %s in %s", (view, date, timeZone, from, before) => {
    expect(calendarPeriod(view, parseDate(date), timeZone)).toEqual({ from, before });
  });
});

it("pages by the shown view without skipping a short month", () => {
  const date = parseDate("2026-01-31");
  expect(pageCalendar("day", date, 1).toString()).toBe("2026-02-01");
  expect(pageCalendar("week", date, -1).toString()).toBe("2026-01-24");
  expect(pageCalendar("month", date, 1).toString()).toBe("2026-02-01");
});

it("names the period", () => {
  const date = parseDate("2026-01-01");
  expect(calendarTitle("day", date, "en-GB")).toMatch(/Thu.* 1 Jan 2026/);
  expect(calendarTitle("week", date, "en-GB")).toMatch(/29 Dec 2025.*4 Jan 2026/);
  expect(calendarTitle("month", date, "en-GB")).toBe("January 2026");
});

it("counts sessions that run into the period, but not those that only touch it", () => {
  const period = { from: "2026-01-04T23:00:00.000Z", before: "2026-01-05T23:00:00.000Z" };
  const overlaps = (date: string, duration: number | null) =>
    overlapsPeriod({ date, duration }, period);
  expect(overlaps("2026-01-04T22:30:00.000Z", 60)).toBe(true);
  expect(overlaps("2026-01-04T22:30:00.000Z", 30)).toBe(false);
  expect(overlaps("2026-01-05T22:59:00.000Z", null)).toBe(true);
  expect(overlaps("2026-01-05T23:00:00.000Z", 60)).toBe(false);
});

describe("sessionEvent", () => {
  it("maps a session with readable text on the subject's colour", () => {
    expect(sessionEvent(session(), "/s1")).toMatchObject({
      id: "s1",
      start: new Date("2026-01-05T14:00:00Z"),
      end: new Date("2026-01-05T15:00:00Z"),
      url: "/s1",
      color: "#eab308",
      contrastColor: "#000000",
      startEditable: true,
      durationEditable: true,
    });
  });

  it("handles a deleted student and subject and a missing duration", () => {
    const event = sessionEvent(session({ student: null, subject: null, duration: null }), "/s1");
    expect(event).toMatchObject({
      title: "Unknown student",
      color: "var(--accent)",
      contrastColor: "var(--accent-foreground)",
      startEditable: true,
      durationEditable: false,
    });
    expect(event.end.getTime() - event.start.getTime()).toBe(FALLBACK_DURATION * 60_000);
    expect(event.extendedProps.label).toMatch(/no duration, Unknown student, No subject, Scheduled/);
  });

  it("fades cancelled sessions and fixes everything that is not scheduled", () => {
    const stamp = "2026-01-05T15:00:00.000Z";
    const cancelled = sessionEvent(session({ cancelledAt: stamp }), "/s1");
    expect(cancelled.color).toContain("color-mix");
    expect(cancelled.contrastColor).toBe("var(--foreground)");
    for (const values of [{ cancelledAt: stamp }, { completedAt: stamp }, { paidAt: stamp }])
      expect(sessionEvent(session(values), "/s1")).toMatchObject({
        startEditable: false,
        durationEditable: false,
      });
  });
});

it("scrolls to shortly before the earliest session that starts in the period", () => {
  const at = (day: number, hour: number, minute: number) =>
    session({ date: new Date(2026, 0, day, hour, minute).toISOString() });
  const period = { from: new Date(2026, 0, 5).toISOString(), before: new Date(2026, 0, 12).toISOString() };
  expect(firstScrollTime([], period)).toBe("08:00:00");
  expect(firstScrollTime([at(4, 23, 30), at(6, 16, 15), at(5, 17, 0)], period)).toBe("15:45:00");
  expect(firstScrollTime([at(5, 0, 10)], period)).toBe("00:00:00");
});
