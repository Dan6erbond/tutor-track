import {
  getDynamicTemplate,
  getSchemaValue,
  isBlankPdf,
  type Schema,
  type Template,
} from "@pdfme/common";
import { getDynamicLayoutForSchema } from "@pdfme/schemas/dynamicLayout";

import type { PdfInputs } from "./variables";

/** Rows that move to the last page together with the fields below their table. */
const ROWS_TO_MOVE = 3;

const layOut = async (
  basePdf: Template["basePdf"],
  fields: Schema[],
  input: PdfInputs[number],
) =>
  (
    await getDynamicTemplate({
      template: { basePdf, schemas: [fields] },
      input,
      options: {},
      _cache: new Map(),
      getDynamicHeights: getDynamicLayoutForSchema,
    })
  ).schemas;

/**
 * Prepares a document for the generator, so that the total and the signature never stand on a
 * page without rows of their table. PDFMe cannot keep fields together, but it starts every page
 * of a template on a new sheet: where needed, the last rows and all fields below them become a
 * template page of their own.
 */
export async function keepTogether(
  template: Template,
  inputs: PdfInputs,
): Promise<{ template: Template; inputs: PdfInputs }> {
  const { basePdf } = template;
  const [input] = inputs;
  if (!isBlankPdf(basePdf) || inputs.length !== 1 || !input)
    return { template, inputs };

  const tableInputs: PdfInputs[number] = {};
  const pages: Schema[][] = [];
  for (const fields of template.schemas) {
    const split = splitPage(fields, input, template.schemas, basePdf.padding[0]);
    if (split) {
      const before = await layOut(basePdf, fields, input);
      const after = [
        ...(await layOut(basePdf, split.start, { ...input, ...split.inputs })),
        ...(await layOut(basePdf, split.end, { ...input, ...split.inputs })),
      ];
      // An end that is too long for one page would only add a page.
      if (endStandsAlone(before, split) && after.length <= before.length) {
        pages.push(split.start, split.end);
        Object.assign(tableInputs, split.inputs);
        continue;
      }
    }
    pages.push(fields);
  }
  return {
    template: { ...template, schemas: pages },
    inputs: [{ ...input, ...tableInputs }],
  };
}

interface SplitPage {
  start: Schema[];
  end: Schema[];
  /** The rows of both parts of the table. */
  inputs: PdfInputs[number];
  table: Schema;
  below: Schema[];
}

function splitPage(
  fields: Schema[],
  input: PdfInputs[number],
  schemas: Schema[][],
  top: number,
): SplitPage | undefined {
  const [table, ...otherTables] = fields.filter(({ type }) => type === "table");
  if (!table || otherTables.length > 0) return;
  const tableBottom = table.position.y + table.height;
  const below = fields.filter(({ position }) => position.y >= tableBottom);
  const value = getSchemaValue(table, input, schemas);
  const rows: unknown[] = value ? JSON.parse(value) : [];
  // With a single row there is nothing left for the first part.
  if (below.length === 0 || rows.length < 2) return;

  const splitAt = rows.length - Math.min(ROWS_TO_MOVE, rows.length - 1);
  const endTable = {
    ...table,
    name: `${table.name} (end)`,
    position: { ...table.position, y: top },
    // Like PDFMe, which prints the header on further pages only when it is set to repeat.
    showHead: table.showHead && table.repeatHead,
  };
  const moveUp = table.position.y - top;
  return {
    table,
    below,
    start: fields.filter((field) => !below.includes(field)),
    end: [
      endTable,
      ...below.map((field) => ({
        ...field,
        position: { ...field.position, y: field.position.y - moveUp },
      })),
    ],
    inputs: {
      [table.name]: JSON.stringify(rows.slice(0, splitAt)),
      [endTable.name]: JSON.stringify(rows.slice(splitAt)),
    },
  };
}

/** Whether any field below the table is on a later page than the last row. */
function endStandsAlone(pages: Schema[][], { table, below }: SplitPage) {
  const lastPageOf = (name: string) =>
    Math.max(
      ...pages.map((page, index) =>
        page.some((field) => field.name === name) ? index : -1,
      ),
    );
  const tablePage = lastPageOf(table.name);
  return below.some(({ name }) => lastPageOf(name) > tablePage);
}
