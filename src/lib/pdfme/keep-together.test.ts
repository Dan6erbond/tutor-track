import {
  getDynamicTemplate,
  type Schema,
  type Template,
} from "@pdfme/common";
import { getDynamicLayoutForSchema } from "@pdfme/schemas/dynamicLayout";
import { describe, expect, it } from "vitest";

import { keepTogether } from "./keep-together";
import { TEMPLATE_STARTERS } from "./starters";
import { documentInputs, exampleData, type PdfInputs } from "./variables";

const documentWith = (template: Template, count: number) => {
  const data = exampleData(undefined);
  const sessions = Array.from(
    { length: count },
    (_, index) => data.sessions[index % data.sessions.length],
  );
  return documentInputs(template, { ...data, sessions });
};

/** The pages as the generator lays them out. */
const pagesOf = async (template: Template, [input]: PdfInputs) =>
  (
    await getDynamicTemplate({
      template,
      input,
      options: {},
      _cache: new Map(),
      getDynamicHeights: getDynamicLayoutForSchema,
    })
  ).schemas;

const hasTable = (page: Schema[]) => page.some(({ type }) => type === "table");
const rowsOf = (inputs: PdfInputs, name: string): string[][] =>
  JSON.parse(inputs[0][name] ?? "[]");

describe.each([
  ["income", "incomeTable"],
  ["confirmation", "paymentsTable"],
] as const)("the pre-built template %s", (starter, table) => {
  const { template } = TEMPLATE_STARTERS[starter];
  const counts = [...Array.from({ length: 70 }, (_, index) => index + 1), 300];

  it("never has a page without rows, and needs no more pages", async () => {
    let changed = 0;
    for (const count of counts) {
      const inputs = documentWith(template, count);
      const before = await pagesOf(template, inputs);
      const result = await keepTogether(template, inputs);
      const pages = await pagesOf(result.template, result.inputs);
      expect(pages.every(hasTable), `${count} sessions`).toBe(true);
      expect(pages.length).toBeLessThanOrEqual(before.length);
      if (!before.every(hasTable)) changed++;
    }
    // Otherwise the numbers above would not contain the case this is about.
    expect(changed).toBeGreaterThan(0);
  });

  it("keeps every row once and in order", async () => {
    for (const count of counts) {
      const inputs = documentWith(template, count);
      const result = await keepTogether(template, inputs);
      expect([
        ...rowsOf(result.inputs, table),
        ...rowsOf(result.inputs, `${table} (end)`),
      ]).toEqual(rowsOf(inputs, table));
    }
  });
});

it("leaves a document alone when everything is on one page", async () => {
  const { template } = TEMPLATE_STARTERS.income;
  const inputs = documentWith(template, 5);
  expect(await keepTogether(template, inputs)).toEqual({ template, inputs });
});
