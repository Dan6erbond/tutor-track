import { describe, expect, it } from "vitest";

import {
  formatPeriod,
  parsePeriod,
  paymentPeriod,
  periodBounds,
  periodColumns,
  periodYear,
  storedPeriod,
  swissDay,
  yearPeriod,
} from "./period";

const isIn = (iso: string, year: number) => {
  const { from, before } = periodBounds(yearPeriod(year));
  return iso >= from && iso < before;
};

describe("a year of payments in Swiss time", () => {
  it("starts and ends at midnight in Zurich, not in UTC", () => {
    expect(periodBounds(yearPeriod(2025))).toEqual({
      from: "2024-12-31T23:00:00.000Z",
      before: "2025-12-31T23:00:00.000Z",
    });
  });

  it.each([
    ["2024-12-31T22:59:59.999Z", 2024],
    ["2024-12-31T23:00:00.000Z", 2025],
    ["2025-12-31T22:59:59.999Z", 2025],
    ["2025-12-31T23:00:00.000Z", 2026],
  ])("puts a payment at %s into %i only", (paidAt, year) => {
    expect([2024, 2025, 2026].filter((other) => isIn(paidAt, other))).toEqual([
      year,
    ]);
    expect(swissDay(paidAt).year).toBe(year);
  });
});

it("follows the change to summer time inside a range", () => {
  const range = parsePeriod("2025-03-30", "2025-03-30");
  expect(range && periodBounds(range)).toEqual({
    from: "2025-03-29T23:00:00.000Z",
    before: "2025-03-30T22:00:00.000Z",
  });
});

it("reads a period from the address and rejects an incomplete or reversed one", () => {
  const year = parsePeriod("2025-01-01", "2025-12-31");
  expect(year && periodYear(year)).toBe(2025);
  expect(parsePeriod("2025-01-01", undefined)).toBeNull();
  expect(parsePeriod("2025-12-31", "2025-01-01")).toBeNull();
});

it("spans the first to the last payment, in whatever order they come", () => {
  const period = paymentPeriod([
    { paidAt: "2025-06-01T10:00:00Z" },
    { paidAt: null },
    { paidAt: "2025-02-03T10:00:00Z" },
  ]);
  expect(period && formatPeriod(period)).toBe("03.02.2025 – 01.06.2025");
  expect(paymentPeriod([{ paidAt: null }])).toBeNull();
});

it("stores a period as two days and reads it back", () => {
  const columns = periodColumns(yearPeriod(2025));
  expect(columns).toEqual({
    periodStart: "2025-01-01",
    periodEnd: "2025-12-31",
  });
  expect(storedPeriod(columns)).toEqual(yearPeriod(2025));
});

it("stores and reads no period when none was chosen", () => {
  expect(periodColumns(null)).toEqual({ periodStart: null, periodEnd: null });
  expect(storedPeriod(periodColumns(null))).toBeNull();
});
