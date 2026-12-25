import { parseAbsolute } from "@internationalized/date";
import { describe, expect, it } from "vitest";

import { optionalEmailCodec, optionalTextCodec, zonedDateTimeCodec } from "./common";
import {
  defaultSessionDetailsValues,
  sessionDetailsFormSchema,
  sessionParamsSchema,
  sessionSearchSchema,
} from "./session";
import { defaultStudentValues, studentFormSchema } from "./student";
import { defaultTemplateValues, pdfmeTemplateCodec } from "./template";

describe("column codecs", () => {
  it("stores an empty input as null and shows null as an empty input", () => {
    expect(optionalTextCodec.decode("  ")).toBeNull();
    expect(optionalTextCodec.decode(" hi ")).toBe("hi");
    expect(optionalTextCodec.encode(null)).toBe("");
    expect(optionalEmailCodec.decode("")).toBeNull();
    expect(optionalEmailCodec.safeDecode("nope").success).toBe(false);
  });

  it("keeps the instant when a date goes to the picker and back", () => {
    // Appwrite returns timestamps with an offset, not with a Z.
    const picked = zonedDateTimeCodec.encode("2026-03-29T01:30:00.000+00:00");
    expect(zonedDateTimeCodec.decode(picked)).toBe("2026-03-29T01:30:00.000Z");
  });

  it("rejects a missing or partly cleared date, which the field reports as null", () => {
    expect(zonedDateTimeCodec.safeDecode(null as never).success).toBe(false);
  });

  it("round-trips a PDFMe template and rejects broken JSON", () => {
    const json = pdfmeTemplateCodec.decode(defaultTemplateValues.template);
    expect(pdfmeTemplateCodec.encode(json)).toEqual(
      defaultTemplateValues.template,
    );
    expect(pdfmeTemplateCodec.safeEncode("{").success).toBe(false);
    expect(pdfmeTemplateCodec.safeEncode("{}").success).toBe(false);
  });
});

describe("session details form", () => {
  const values = {
    ...defaultSessionDetailsValues(),
    student: "student1",
    subject: "subject1",
    date: parseAbsolute("2026-01-05T10:00:00Z", "Europe/Zurich"),
  };
  const paidAt = "2026-01-06T10:00:00.000Z";

  it.each([
    [null, null, true],
    [paidAt, 80, true],
    [paidAt, 0, true],
    [paidAt, null, false],
    [null, 80, false],
  ])("paidAt %s with amount %s is valid: %s", (paid, amountPaid, valid) => {
    const result = sessionDetailsFormSchema.safeParse({
      ...values,
      paidAt: paid,
      amountPaid,
    });
    expect(result.success).toBe(valid);
  });
});

describe("route input", () => {
  it("falls back to upcoming sessions for an unknown filter", () => {
    expect(sessionSearchSchema.parse({ filter: "x" }).filter).toBe("upcoming");
    expect(sessionSearchSchema.parse({}).filter).toBe("upcoming");
  });

  it("rejects ids Appwrite could not have created", () => {
    const isId = (sessionId: string) =>
      sessionParamsSchema.safeParse({ sessionId }).success;
    expect(isId("69a1f0c2003b1d2e4f5a")).toBe(true);
    expect(isId("_x")).toBe(false);
    expect(isId("a".repeat(37))).toBe(false);
  });
});

it("requires a student name that is more than spaces", () => {
  expect(
    studentFormSchema.safeParse({ ...defaultStudentValues, name: "  " }).success,
  ).toBe(false);
});
