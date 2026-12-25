import { isBlankPdf, type Schema, type Template } from "@pdfme/common";

import { tableField, textField } from "./starters";
import { TABLE_VARIABLES } from "./variables";

/** What PDFMe puts into a new text and a new multi-variable text. */
const DEFAULT_TEXTS = [
  "Type Something...",
  "Add text here using {} for variables ",
];

interface InsertOptions {
  /** Page the user looks at. */
  page: number;
  /** Name of the selected field, if exactly one is selected. */
  selected?: string;
}

/** A variable can be added to both kinds of text; any other field gets a new text next to it. */
export const acceptsVariable = (field: Pick<Schema, "type"> | undefined) =>
  field?.type === "text" || field?.type === "multiVariableText";

/**
 * Puts a variable into the selected text, or adds a new text or table below the existing
 * fields. `field` is the name of the field that now shows the variable.
 */
export function insertVariable(
  template: Template,
  name: string,
  { page, selected }: InsertOptions,
): { template: Template; field: string } {
  const fields = template.schemas.flat();
  const isTable = name in TABLE_VARIABLES;
  // A table is filled by its name, so there can only be one.
  if (isTable && fields.some((field) => field.name === name))
    return { template, field: name };

  const target = fields.find((field) => field.name === selected);
  if (!isTable && target && acceptsVariable(target)) {
    return {
      template: mapFields(template, (field) =>
        field === target ? withVariable(field, name) : field,
      ),
      field: target.name,
    };
  }

  const schemas = template.schemas.map((fieldsOfPage) => [...fieldsOfPage]);
  const field = isTable
    ? tableField(name, 0)
    : textField(uniqueName(name, fields), 0, `{${name}}`, { width: 80 });
  schemas[page].push({
    ...field,
    position: { ...field.position, y: freeY(template, page, field.height) },
  });
  return { template: { ...template, schemas }, field: field.name };
}

function withVariable(field: Schema, name: string): Schema {
  const append = (text: unknown) => {
    const current = typeof text === "string" && !DEFAULT_TEXTS.includes(text) ? text : "";
    return `${current}${current && !/\s$/.test(current) ? " " : ""}{${name}}`;
  };
  if (field.type === "text") return { ...field, content: append(field.content) };
  // Multi-variable text keeps its sentence in `text` and lists its variables separately.
  const names = Array.isArray(field.variables) ? (field.variables as string[]) : [];
  return {
    ...field,
    text: append(field.text),
    variables: [...new Set([...names, name])],
  };
}

const mapFields = (template: Template, change: (field: Schema) => Schema) => ({
  ...template,
  schemas: template.schemas.map((fields) => fields.map(change)),
});

// Never the name of a variable itself: PDFMe would take the field's value from it.
function uniqueName(variable: string, fields: Schema[]) {
  for (let index = 1; ; index += 1) {
    const name = `${variable}Text${index}`;
    if (!fields.some((field) => field.name === name)) return name;
  }
}

/** Just below the lowest field, or at the top when that would leave the page. */
function freeY({ schemas, basePdf }: Template, page: number, height: number) {
  const top = isBlankPdf(basePdf) ? basePdf.padding[0] : 10;
  const bottom = isBlankPdf(basePdf)
    ? basePdf.height - basePdf.padding[2]
    : 280;
  const lowest = Math.max(
    top,
    ...schemas[page].map((field) => field.position.y + field.height + 3),
  );
  return lowest + height <= bottom ? lowest : top;
}
