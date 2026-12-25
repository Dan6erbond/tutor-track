import { parseAbsolute } from "@internationalized/date";
import { expect, it } from "vitest";

import { dayRange } from "./day";

it.each([
  // [moment, time zone, start, end]
  ["2026-01-05T22:59:59Z", "Europe/Zurich", "2026-01-04T23:00:00.000Z", "2026-01-05T23:00:00.000Z"],
  ["2026-01-05T23:00:00Z", "Europe/Zurich", "2026-01-05T23:00:00.000Z", "2026-01-06T23:00:00.000Z"],
  // The clocks change on these days, so they last 23 and 25 hours.
  ["2026-03-29T12:00:00Z", "Europe/Zurich", "2026-03-28T23:00:00.000Z", "2026-03-29T22:00:00.000Z"],
  ["2026-10-25T12:00:00Z", "Europe/Zurich", "2026-10-24T22:00:00.000Z", "2026-10-25T23:00:00.000Z"],
  ["2026-01-05T03:00:00Z", "America/New_York", "2026-01-04T05:00:00.000Z", "2026-01-05T05:00:00.000Z"],
])("the day of %s in %s starts at %s", (moment, timeZone, from, before) => {
  expect(dayRange(parseAbsolute(moment, timeZone))).toEqual({ from, before });
});
