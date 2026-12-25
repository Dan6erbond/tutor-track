import { describe, expect, it } from "vitest";

import { rowFormValues } from "./form-schema";
import {
  defaultSessionDetailsValues,
  sessionDetailsFormSchema,
} from "./schemas/session";
import type { RowId } from "./schemas/common";

const id = <T extends "students" | "subjects">(value: string) =>
  value as RowId<T>;

describe("rowFormValues", () => {
  const defaults = defaultSessionDetailsValues();
  const row = {
    student: { $id: id<"students">("student1") },
    subject: { $id: id<"subjects">("subject1") },
    date: "2026-01-05T10:00:00.000+00:00",
    duration: 45,
    notes: null,
    paidAt: "2026-01-06T10:00:00.000+00:00",
    amountPaid: 80,
  };

  it("turns a stored session into form values", () => {
    const values = rowFormValues(sessionDetailsFormSchema, defaults, row);
    expect(values).toMatchObject({
      student: "student1",
      subject: "subject1",
      duration: 45,
      notes: "",
      amountPaid: 80,
    });
    expect(values.date.toAbsoluteString()).toBe("2026-01-05T10:00:00.000Z");
  });

  it("asks for a new student when the stored one was deleted", () => {
    const values = rowFormValues(sessionDetailsFormSchema, defaults, {
      ...row,
      student: null,
    });
    expect(values.student).toBe("");
    expect(sessionDetailsFormSchema.safeParse(values).success).toBe(false);
  });
});
