import type { Template } from "@pdfme/common";
import { expect, it } from "vitest";

import {
  type DocumentData,
  documentInputs,
  documentVariables,
  keepEdits,
} from "./variables";

const confirmation = {
  student: { name: "Ada", email: null },
  sessions: [
    { $id: "s1", date: "2026-01-05T10:00:00Z", subject: { name: "Maths" }, duration: 60, amountPaid: 80 },
    { $id: "s2", date: "2026-01-12T10:00:00Z", subject: null, duration: 30, amountPaid: null },
  ],
} as unknown as DocumentData;

const template = {
  schemas: [
    [
      { name: "studentName", type: "text" },
      { name: "intro", type: "multiVariableText", variables: ["studentName", "unknown"] },
    ],
    [
      { name: "sessionsTable", type: "table" },
      { name: "signature", type: "signature" },
    ],
  ],
} as unknown as Template;

it("fills a template of several pages as one document", () => {
  const inputs = documentInputs(template, confirmation);
  expect(inputs).toHaveLength(1);
  const [input] = inputs;
  expect(input).toMatchObject({
    studentName: "Ada",
    studentEmail: "",
    totalAmount: "80",
    totalDuration: "90 mins",
    sessionCount: "2",
  });
  expect(JSON.parse(input.intro)).toEqual({ studentName: "Ada", unknown: "" });
  const rows = JSON.parse(input.sessionsTable) as string[][];
  expect(rows.map((row) => [row[0], ...row.slice(2)])).toEqual([
    ["s1", "Maths", "60m", "80"],
    ["s2", "N/A", "30m", "0"],
  ]);
  // Without a value the field keeps the template's own content.
  expect(input).not.toHaveProperty("signature");
});

it("keeps a signature and edited text when the automatic values change", () => {
  const before = [{ studentName: "Ada", totalAmount: "80" }];
  const current = [{ studentName: "Ada L.", totalAmount: "80", signature: "png" }];
  const after = [{ studentName: "Ada", totalAmount: "160" }];
  expect(keepEdits(current, before, after)).toEqual([
    { studentName: "Ada L.", totalAmount: "160", signature: "png" },
  ]);
});

it("sums and lists payments by the day they were received", () => {
  const values = documentVariables({
    student: null,
    sessions: [
      // Received in 2026 in Switzerland, although it is still 2025 in UTC.
      { $id: "b", date: "2025-12-30T10:00:00Z", paidAt: "2025-12-31T23:30:00Z", duration: 90, amountPaid: 0.2, student: null, subject: null },
      { $id: "a", date: "2025-12-31T10:00:00Z", paidAt: "2025-12-31T10:00:00Z", duration: 45, amountPaid: 1234.1, student: { name: "Ada" }, subject: { name: "Maths" } },
      { $id: "c", date: "2026-01-02T10:00:00Z", paidAt: "2026-01-03T10:00:00Z", duration: 60, amountPaid: null, student: { name: "Ada" }, subject: null },
    ] as unknown as DocumentData["sessions"],
  });
  const rows = JSON.parse(values.incomeTable) as string[][];
  // The thousands separator is a straight or a curly apostrophe, depending on the runtime.
  expect(rows.map((row) => row.map((cell) => cell.replace("’", "'")))).toEqual([
    ["31.12.2025", "31.12.2025", "Ada", "Maths", "45 min", "1'234.10"],
    ["01.01.2026", "30.12.2025", "Deleted student", "–", "1 h 30 min", "0.20"],
    ["03.01.2026", "02.01.2026", "Ada", "–", "1 h", "–"],
  ]);
  expect(values.totalPaid.replace("’", "'")).toBe("CHF 1'234.30");
  expect(values.totalTime).toBe("3 h 15 min");
  expect(values.period).toBe("31.12.2025 – 03.01.2026");
});
