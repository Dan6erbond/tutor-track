import {
  BLANK_A4_PDF,
  type BlankPdf,
  type Schema,
  type Template,
} from "@pdfme/common";

import { defaultTemplateValues } from "@/lib/schemas/template";
import type { TemplateStarter } from "@/lib/schemas/template-route";

import {
  documentVariables,
  exampleData,
  TABLE_VARIABLES,
} from "./variables";

const MARGIN = 18;
const CONTENT_WIDTH = BLANK_A4_PDF.width - 2 * MARGIN;

const INK = "#1f2937";
const GREY = "#6b7280";
const LINE = "#d1d5db";
const SHADE = "#f3f4f6";

const box = (value: number) => ({
  top: value,
  right: value,
  bottom: value,
  left: value,
});

type TextOptions = Partial<
  Record<"x" | "width" | "height" | "fontSize", number>
> & {
  alignment?: "left" | "right" | "center";
  fontColor?: string;
  readOnly?: boolean;
  overflow?: "expand";
};

/** Read-only text is where PDFMe replaces `{placeholders}`. */
export const textField = (
  name: string,
  y: number,
  content: string,
  { x = MARGIN, width = CONTENT_WIDTH, height = 6, ...style }: TextOptions = {},
): Schema => ({
  name,
  type: "text",
  content,
  position: { x, y },
  width,
  height,
  fontSize: 10,
  lineHeight: 1.3,
  alignment: "left",
  verticalAlignment: "top",
  fontColor: INK,
  readOnly: true,
  ...style,
});

const exampleRows = (name: string) =>
  JSON.stringify(
    JSON.parse(documentVariables(exampleData(undefined))[name]).slice(0, 4),
  );

/** Table filled by the variable of the same name; its header repeats on every page. */
export const tableField = (name: string, y: number): Schema => {
  const { columns } = TABLE_VARIABLES[name];
  const cell = {
    fontSize: 9,
    lineHeight: 1.2,
    characterSpacing: 0,
    alignment: "left",
    verticalAlignment: "middle",
    fontColor: INK,
    backgroundColor: "",
    borderColor: LINE,
    borderWidth: { ...box(0), bottom: 0.1 },
    padding: { top: 2, right: 2, bottom: 2, left: 2 },
  };
  return {
    name,
    type: "table",
    position: { x: MARGIN, y },
    width: CONTENT_WIDTH,
    height: 41,
    content: exampleRows(name),
    // The rows come from the sessions; edited by hand they would no longer match the total.
    readOnly: true,
    showHead: true,
    repeatHead: true,
    head: columns.map(({ head }) => head),
    headWidthPercentages: columns.map(({ width }) => width),
    tableStyles: { borderColor: LINE, borderWidth: 0 },
    headStyles: { ...cell, backgroundColor: SHADE },
    bodyStyles: { ...cell, alternateBackgroundColor: "" },
    columnStyles: {
      alignment: Object.fromEntries(
        columns.flatMap(({ align }, index) => (align ? [[index, align]] : [])),
      ),
    },
  };
};

const page = (footer: string): BlankPdf => ({
  ...BLANK_A4_PDF,
  padding: [MARGIN, MARGIN, 22, MARGIN],
  // Repeated on every page.
  staticSchema: [
    textField("footer", 281, footer, {
      width: 120,
      fontSize: 8,
      fontColor: GREY,
    }),
    textField("pageNumber", 281, "Page {currentPage} of {totalPages}", {
      x: MARGIN + 124,
      width: CONTENT_WIDTH - 124,
      fontSize: 8,
      fontColor: GREY,
      alignment: "right",
    }),
  ],
});

const sender = [
  textField("tutor", MARGIN, "{tutorName}", {
    x: 112,
    width: CONTENT_WIDTH + MARGIN - 112,
    alignment: "right",
  }),
  textField("tutorContact", MARGIN + 6, "{tutorEmail}", {
    x: 112,
    width: CONTENT_WIDTH + MARGIN - 112,
    alignment: "right",
    fontColor: GREY,
  }),
];

const total = (label: string, y: number) => [
  textField("totalLabel", y, label, { width: 110, height: 9, fontSize: 13 }),
  textField("total", y, "{totalPaid}", {
    x: MARGIN + 110,
    width: CONTENT_WIDTH - 110,
    height: 9,
    fontSize: 13,
    alignment: "right",
  }),
];

const incomeListing: Template = {
  basePdf: page("Income from tutoring, {period}. Created on {documentDate}."),
  schemas: [
    [
      textField("title", MARGIN, "Income from tutoring", {
        width: 92,
        height: 10,
        fontSize: 20,
      }),
      ...sender,
      textField("periodLine", 34, "Payments received {period}", {
        fontSize: 12,
      }),
      textField(
        "basis",
        41,
        "Listed by the day the payment was received, not by the day of the session.",
        { fontSize: 9, fontColor: GREY },
      ),
      textField("summarySessions", 51, "Sessions: {sessionCount}", {
        width: 55,
      }),
      textField("summaryTime", 51, "Total duration: {totalTime}", {
        x: MARGIN + 55,
        width: CONTENT_WIDTH - 55,
      }),
      tableField("incomeTable", 60),
      ...total("Total received", 105),
    ],
  ],
};

const paymentConfirmation: Template = {
  basePdf: page("Payment confirmation for {studentName}"),
  schemas: [
    [
      textField("title", MARGIN, "Payment confirmation", {
        width: 92,
        height: 10,
        fontSize: 20,
      }),
      ...sender,
      textField("student", 40, "{studentName}", { fontSize: 12 }),
      textField("studentContact", 46, "{studentEmail}", { fontColor: GREY }),
      textField(
        "message",
        58,
        "Thank you. I confirm that I have received {totalPaid} for the tutoring sessions listed below.",
        { height: 12, readOnly: false, overflow: "expand" },
      ),
      tableField("paymentsTable", 72),
      ...total("Total received", 117),
      textField("summary", 126, "Sessions: {sessionCount}. Total duration: {totalTime}.", {
        fontSize: 9,
        fontColor: GREY,
      }),
      textField("date", 146, "{documentDate}, {tutorName}", { width: 95 }),
      {
        name: "signature",
        type: "signature",
        position: { x: 122, y: 132 },
        width: 70,
        height: 20,
        content: "",
      },
      {
        name: "signatureLine",
        type: "line",
        // Within the height of the signature, so a page break cannot come between them.
        position: { x: 122, y: 151.7 },
        width: 70,
        height: 0.2,
        color: GREY,
        readOnly: true,
      },
    ],
  ],
};

/** Starting points for a new template. */
export const TEMPLATE_STARTERS: Record<
  TemplateStarter,
  { name: string; title: string; description: string; template: Template }
> = {
  confirmation: {
    name: "Payment confirmation",
    title: "Payment confirmation",
    description:
      "For one student: what they paid, with the list of sessions, the total and a place to sign.",
    template: paymentConfirmation,
  },
  income: {
    name: "Income listing",
    title: "Income listing for taxes",
    description:
      "For your tax return: every payment of a year from all students, with the total at the end.",
    template: incomeListing,
  },
  blank: {
    name: "",
    title: "Blank page",
    description: "An empty A4 page to design from scratch.",
    template: defaultTemplateValues.template,
  },
};
