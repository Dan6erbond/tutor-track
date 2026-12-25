import { checkTemplate, type Template } from "@pdfme/common";
import { describe, expect, it } from "vitest";

import { insertVariable } from "./insert";
import { TEMPLATE_STARTERS, textField } from "./starters";
import {
  documentInputs,
  documentTemplate,
  documentVariables,
  exampleData,
  TABLE_VARIABLES,
  unconnectedTables,
  VARIABLE_GROUPS,
} from "./variables";

const blank = TEMPLATE_STARTERS.blank.template;
const known = documentVariables(exampleData(undefined));

describe("inserting a variable", () => {
  const withText = (content: string): Template => ({
    ...blank,
    schemas: [[textField("greeting", 20, content)]],
  });

  it("continues the selected text", () => {
    const { template } = insertVariable(withText("Dear"), "studentName", {
      page: 0,
      selected: "greeting",
    });
    expect(template.schemas[0]).toHaveLength(1);
    expect(template.schemas[0][0].content).toBe("Dear {studentName}");
  });

  it("replaces PDFMe's sample text", () => {
    const { template } = insertVariable(
      withText("Type Something..."),
      "studentName",
      { page: 0, selected: "greeting" },
    );
    expect(template.schemas[0][0].content).toBe("{studentName}");
  });

  it("adds new texts under their own names, one below the other", () => {
    const first = insertVariable(blank, "totalPaid", { page: 0 });
    const second = insertVariable(first.template, "totalPaid", { page: 0 });
    const [a, b] = second.template.schemas[0];
    expect(a.name).not.toBe(b.name);
    // PDFMe would fill a field with the name of a variable from that variable.
    expect(known).not.toHaveProperty(a.name);
    expect(b.position.y).toBeGreaterThanOrEqual(a.position.y + a.height);
    expect(blank.schemas[0]).toHaveLength(0);
    checkTemplate(second.template);
  });

  it("adds a table once, under the name that fills it", () => {
    const first = insertVariable(blank, "incomeTable", { page: 0 });
    const second = insertVariable(first.template, "incomeTable", { page: 0 });
    expect(second.template.schemas[0].map(({ name }) => name)).toEqual([
      "incomeTable",
    ]);
    expect(unconnectedTables(second.template)).toEqual([]);
  });
});

describe("pre-built templates", () => {
  it.each(Object.entries(TEMPLATE_STARTERS))(
    "%s is valid and uses only known variables",
    (_key, { template }) => {
      checkTemplate(template);
      expect(unconnectedTables(template)).toEqual([]);
      const used = [
        ...JSON.stringify(template).matchAll(/\{([a-zA-Z]+)\}/g),
      ].map(([, name]) => name);
      for (const name of used)
        expect({ ...known, currentPage: "", totalPages: "" }).toHaveProperty(
          name,
        );
    },
  );

  it("repeats the table header and has a table for every list", () => {
    for (const key of ["income", "confirmation"] as const) {
      const table = TEMPLATE_STARTERS[key].template.schemas[0].find(
        ({ type }) => type === "table",
      );
      expect(table).toMatchObject({ repeatHead: true, readOnly: true });
    }
  });
});

it("offers only variables that have a value", () => {
  for (const { name } of VARIABLE_GROUPS.flatMap(({ variables }) => variables))
    expect(known).toHaveProperty(name);
  for (const { columns } of Object.values(TABLE_VARIABLES))
    expect(columns.reduce((sum, { width }) => sum + width, 0)).toBe(100);
});

it("fills in variables inside an editable text", () => {
  const template: Template = {
    ...blank,
    schemas: [
      [
        textField("note", 20, "Thanks, {studentName}", { readOnly: false }),
        textField("fixed", 30, "Thanks, {studentName}"),
      ],
    ],
  };
  const [input] = documentInputs(template, exampleData(undefined));
  expect(input.note).toBe("Thanks, Anna Keller");
  // PDFMe fills read-only text itself.
  expect(input).not.toHaveProperty("fixed");
});

describe("multi-variable text", () => {
  const withField = (readOnly: boolean): Template => ({
    ...blank,
    schemas: [
      [
        {
          ...textField("intro", 20, '{"studentName":"Sample"}'),
          type: "multiVariableText",
          text: "Dear {studentName}",
          variables: ["studentName"],
          readOnly,
        },
      ],
    ],
  });
  const data = exampleData(undefined);

  it("takes an inserted variable into its sentence and its list", () => {
    const { template } = insertVariable(withField(true), "totalPaid", {
      page: 0,
      selected: "intro",
    });
    expect(template.schemas[0]).toHaveLength(1);
    expect(template.schemas[0][0]).toMatchObject({
      text: "Dear {studentName} {totalPaid}",
      variables: ["studentName", "totalPaid"],
    });
  });

  it("gets the document's values, locked or not", () => {
    const values = JSON.stringify({ studentName: known.studentName });
    const locked = withField(true);
    expect(documentTemplate(locked, data).schemas[0][0].content).toBe(values);
    const editable = withField(false);
    expect(documentTemplate(editable, data)).toBe(editable);
    expect(documentInputs(editable, data)[0].intro).toBe(values);
  });
});
