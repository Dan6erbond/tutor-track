import { replacePlaceholders, type Schema, type Template } from "@pdfme/common";

import type { Session, Student } from "@/lib/appwrite/rows";
import { formatDate } from "@/lib/format";
import {
  formatDay,
  formatPeriod,
  paymentPeriod,
  type Period,
  swissDay,
  swissToday,
  yearPeriod,
} from "@/lib/period";

import { sumPaid } from "./totals";

export type PdfInputs = Record<string, string>[];

type DocumentSession = Pick<
  Session,
  "$id" | "date" | "duration" | "paidAt" | "amountPaid"
> & {
  subject: { name: string } | null;
  student?: { name: string } | null;
};

/** Everything a document can show. */
export interface DocumentData {
  student: Pick<Student, "name" | "email"> | null;
  sessions: DocumentSession[];
  tutor?: { name: string; email: string };
  /** Defaults to the time from the first to the last payment. */
  period?: Period | null;
}

const amountFormat = new Intl.NumberFormat("de-CH", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const formatDuration = (minutes: number) => {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours > 0 && `${hours} h`, (rest > 0 || hours === 0) && `${rest} min`]
    .filter(Boolean)
    .join(" ");
};

const sumMinutes = (sessions: Pick<Session, "duration">[]) =>
  sessions.reduce((sum, { duration }) => sum + (duration ?? 0), 0);

interface TableColumn {
  head: string;
  /** Percent of the table width. */
  width: number;
  align?: "right";
  value: (session: DocumentSession) => string;
}

const COLUMNS = {
  paidOn: {
    head: "Paid on",
    width: 15,
    value: ({ paidAt }) => (paidAt ? formatDay(swissDay(paidAt)) : "–"),
  },
  sessionDate: {
    head: "Session date",
    width: 16,
    value: ({ date }) => formatDay(swissDay(date)),
  },
  student: {
    head: "Student",
    width: 22,
    value: ({ student }) => student?.name ?? "Deleted student",
  },
  subject: {
    head: "Subject",
    width: 18,
    value: ({ subject }) => subject?.name ?? "–",
  },
  duration: {
    head: "Duration",
    width: 13,
    align: "right",
    value: ({ duration }) => (duration ? formatDuration(duration) : "–"),
  },
  amount: {
    head: "CHF",
    width: 16,
    align: "right",
    value: ({ amountPaid }) =>
      amountPaid === null ? "–" : amountFormat.format(amountPaid),
  },
} satisfies Record<string, TableColumn>;

const byTime =
  (column: "date" | "paidAt") => (a: DocumentSession, b: DocumentSession) =>
    Date.parse(a[column] ?? "") - Date.parse(b[column] ?? "") ||
    Date.parse(a.date) - Date.parse(b.date);

/** Tables a template can hold. The table field must have the name of the variable. */
export const TABLE_VARIABLES: Record<
  string,
  {
    columns: TableColumn[];
    order: (a: DocumentSession, b: DocumentSession) => number;
  }
> = {
  incomeTable: {
    columns: [
      COLUMNS.paidOn,
      COLUMNS.sessionDate,
      COLUMNS.student,
      COLUMNS.subject,
      COLUMNS.duration,
      COLUMNS.amount,
    ],
    order: byTime("paidAt"),
  },
  paymentsTable: {
    columns: [
      { ...COLUMNS.sessionDate, width: 20 },
      { ...COLUMNS.subject, width: 28 },
      { ...COLUMNS.paidOn, width: 18 },
      { ...COLUMNS.duration, width: 17 },
      { ...COLUMNS.amount, width: 17 },
    ],
    order: byTime("date"),
  },
};

/** What the editor offers, by group. Values and examples come from `documentVariables`. */
export const VARIABLE_GROUPS: {
  label: string;
  variables: { name: string; label: string }[];
}[] = [
  {
    label: "Lists of sessions",
    variables: [
      { name: "incomeTable", label: "Income from all students" },
      { name: "paymentsTable", label: "Sessions of one student" },
    ],
  },
  {
    label: "Totals",
    variables: [
      { name: "totalPaid", label: "Total amount received" },
      { name: "totalTime", label: "Total duration" },
      { name: "sessionCount", label: "Number of sessions" },
    ],
  },
  {
    label: "Period and date",
    variables: [
      { name: "period", label: "Period of the payments" },
      { name: "periodStart", label: "First day of the period" },
      { name: "periodEnd", label: "Last day of the period" },
      { name: "documentDate", label: "Date of the document" },
    ],
  },
  {
    label: "Student",
    variables: [
      { name: "studentName", label: "Student's name" },
      { name: "studentEmail", label: "Student's email" },
    ],
  },
  {
    label: "You",
    variables: [
      { name: "tutorName", label: "Your name" },
      { name: "tutorEmail", label: "Your email" },
    ],
  },
];

/**
 * Values a template can use; templates refer to them by these names. Stored templates rely
 * on the name and format of each one, so add a new variable instead of changing one.
 */
export function documentVariables({
  student,
  sessions,
  tutor,
  period = paymentPeriod(sessions),
}: DocumentData): Record<string, string> {
  const minutes = sumMinutes(sessions);

  return {
    ...Object.fromEntries(
      Object.entries(TABLE_VARIABLES).map(([name, { columns, order }]) => [
        name,
        // PDFMe reads tables from JSON.
        JSON.stringify(
          [...sessions]
            .sort(order)
            .map((session) => columns.map(({ value }) => value(session))),
        ),
      ]),
    ),
    // PDFMe turns a plain "80.00" into the number 80, so an amount always carries its currency.
    totalPaid: `CHF ${amountFormat.format(sumPaid(sessions))}`,
    totalTime: formatDuration(minutes),
    sessionCount: String(sessions.length),
    period: period ? formatPeriod(period) : "",
    periodStart: period ? formatDay(period.start) : "",
    periodEnd: period ? formatDay(period.end) : "",
    documentDate: formatDay(swissToday()),
    studentName: student?.name ?? "",
    studentEmail: student?.email ?? "",
    tutorName: tutor?.name ?? "",
    tutorEmail: tutor?.email ?? "",

    // Older variables that only stored templates still use; the editor no longer offers them.
    sessionsTable: JSON.stringify(
      sessions.map(({ $id, date, subject, duration, amountPaid }) => [
        $id,
        formatDate(date),
        subject?.name ?? "N/A",
        duration ? `${duration}m` : "-",
        String(amountPaid ?? 0),
      ]),
    ),
    totalAmount: String(sumPaid(sessions)),
    totalDuration: `${minutes} mins`,
    sessionList: sessions
      .map(({ date, amountPaid }) => `${formatDate(date)}: ${amountPaid ?? 0}`)
      .join("\n"),
    currentDate: formatDate(new Date()),
  };
}

/**
 * The template with this document's values in its locked multi-variable texts. PDFMe reads
 * those from the template and ignores the inputs, so they would print their sample values.
 */
export function documentTemplate(
  template: Template,
  data: DocumentData,
): Template {
  const isLocked = ({ type, readOnly }: Schema) =>
    type === "multiVariableText" && !!readOnly;
  // The same object, so a form showing it has nothing to redraw.
  if (!template.schemas.flat().some(isLocked)) return template;

  const variables = documentVariables(data);
  return {
    ...template,
    schemas: template.schemas.map((fields) =>
      fields.map((field) =>
        isLocked(field)
          ? { ...field, content: multiVariableValues(field, variables) }
          : field,
      ),
    ),
  };
}

/** The values of a multi-variable text, which PDFMe expects as JSON. */
const multiVariableValues = (
  { variables: names }: Schema,
  variables: Record<string, string>,
) =>
  JSON.stringify(
    Object.fromEntries(
      (Array.isArray(names) ? (names as string[]) : []).map((name) => [
        name,
        variables[name] ?? "",
      ]),
    ),
  );

/**
 * PDFMe inputs for one document: an array entry is a whole copy of the template, not a page.
 * Every variable is included, because any text can use one as a `{studentName}` placeholder.
 */
export function documentInputs(
  template: Template,
  data: DocumentData,
): PdfInputs {
  const variables = documentVariables(data);
  const inputs = { ...variables };
  for (const field of template.schemas.flat()) {
    if (field.type === "multiVariableText")
      inputs[field.name] = multiVariableValues(field, variables);
    // PDFMe shows the content of an editable field on screen, but leaves it out of the PDF.
    else if (!field.readOnly && field.content && !(field.name in variables))
      inputs[field.name] =
        field.type === "text"
          ? replacePlaceholders({
              content: field.content,
              variables,
              schemas: template.schemas,
            })
          : field.content;
  }
  return [inputs];
}

/** Tables that show their sample rows in a document, because no variable has their name. */
export const unconnectedTables = (template: Template) =>
  template.schemas
    .flat()
    .filter(
      ({ type, name }) =>
        type === "table" && !(name in TABLE_VARIABLES) && name !== "sessionsTable",
    )
    .map(({ name }) => name);

/** `next`, except for values the user changed since they were filled in with `previous`. */
export const keepEdits = (
  current: PdfInputs,
  previous: PdfInputs,
  next: PdfInputs,
): PdfInputs =>
  next.map((input, index) => ({
    ...input,
    ...Object.fromEntries(
      Object.entries(current[index] ?? {}).filter(
        ([name, value]) => value !== previous[index]?.[name],
      ),
    ),
  }));

const EXAMPLE_STUDENTS = ["Anna Keller", "Luca Bernasconi", "Sophie Müller"];
const EXAMPLE_SUBJECTS = ["Mathematics", "French", "Physics"];

/** Made-up sessions of the previous year, enough to show how a list continues on a second page. */
export function exampleData(tutor: DocumentData["tutor"]): DocumentData {
  const year = swissToday().year - 1;
  return {
    student: { name: EXAMPLE_STUDENTS[0], email: "anna.keller@example.ch" },
    tutor,
    period: yearPeriod(year),
    sessions: Array.from({ length: 40 }, (_, index) => {
      const day = (offset: number) =>
        new Date(Date.UTC(year, 0, 8 + index * 8 + offset, 15)).toISOString();
      const duration = [60, 90, 45][index % 3];
      return {
        $id: `example${index}` as Session["$id"],
        date: day(0),
        paidAt: day(5),
        duration,
        amountPaid: (duration / 60) * 80,
        student: { name: EXAMPLE_STUDENTS[index % 3] },
        subject: { name: EXAMPLE_SUBJECTS[index % 3] },
      };
    }),
  };
}
