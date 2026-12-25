import {
  isBlankPdf,
  replacePlaceholders,
  type Schema,
  type Template,
} from "@pdfme/common";
import type { CSSProperties } from "react";

import { documentVariables, exampleData } from "@/lib/pdfme/variables";

const EXAMPLES = {
  ...documentVariables(
    exampleData({ name: "Your name", email: "you@example.ch" }),
  ),
  currentPage: "1",
  totalPages: "1",
};

const PAGE_WIDTH = 210;
/** Millimetres on the page, relative to the width of the thumbnail. */
const mm = (value: number) => `${(value / PAGE_WIDTH) * 100}cqw`;
const points = (value: number) => mm((value * 25.4) / 72);

/** The first page with example values, drawn from the template itself so it can never be outdated. */
export function TemplateThumbnail({ template }: { template: Template }) {
  const { basePdf, schemas } = template;
  const fixed = isBlankPdf(basePdf) ? (basePdf.staticSchema ?? []) : [];
  return (
    <div aria-hidden className="@container">
      {/* Paper is white in dark mode too. */}
      <div className="relative aspect-[210/297] overflow-hidden rounded-xl border border-separator bg-white">
        {[...(schemas[0] ?? []), ...fixed].map((field) => (
          <Field key={field.name} field={field} schemas={schemas} />
        ))}
      </div>
    </div>
  );
}

function Field({
  field,
  schemas,
}: {
  field: Schema;
  schemas: Template["schemas"];
}) {
  const style: CSSProperties = {
    position: "absolute",
    left: mm(field.position.x),
    top: mm(field.position.y),
    width: mm(field.width),
    height: mm(field.height),
  };
  if (field.type === "text")
    return (
      <div
        style={{
          ...style,
          color: String(field.fontColor),
          fontSize: points(Number(field.fontSize)),
          lineHeight: Number(field.lineHeight),
          textAlign: field.alignment as CSSProperties["textAlign"],
        }}
      >
        {replacePlaceholders({
          content: field.content ?? "",
          variables: EXAMPLES,
          schemas,
        })}
      </div>
    );
  if (field.type === "table") return <TableField field={field} style={style} />;
  if (field.type === "line")
    return <div style={{ ...style, backgroundColor: String(field.color) }} />;
  return null;
}

function TableField({ field, style }: { field: Schema; style: CSSProperties }) {
  const rows = JSON.parse(field.content ?? "[]") as string[][];
  const widths = field.headWidthPercentages as number[];
  const { alignment } = field.columnStyles as {
    alignment: Record<number, CSSProperties["textAlign"]>;
  };
  return (
    <div style={{ ...style, fontSize: points(9), color: "#1f2937" }}>
      {[field.head as string[], ...rows].map((cells, row) => (
        <div
          // The rows are fixed sample content.
          key={row}
          className="flex items-center"
          style={{
            height: mm(8),
            borderBottom: `${mm(0.3)} solid #d1d5db`,
            backgroundColor: row === 0 ? "#f3f4f6" : undefined,
          }}
        >
          {cells.map((cell, column) => (
            <div
              key={column}
              className="truncate"
              style={{
                width: `${widths[column]}%`,
                padding: `0 ${mm(2)}`,
                textAlign: alignment[column],
              }}
            >
              {cell}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
