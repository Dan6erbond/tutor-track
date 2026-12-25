import type { Models } from "appwrite";
import type { z } from "zod";

import type { RowId } from "@/lib/schemas/common";
import type { documentFormSchema, DocumentType } from "@/lib/schemas/document";
import type { sessionDetailsFormSchema } from "@/lib/schemas/session";
import type { studentFormSchema } from "@/lib/schemas/student";
import type { subjectFormSchema } from "@/lib/schemas/subject";
import type { templateFormSchema } from "@/lib/schemas/template";

import type { TableId } from "./const";
import type {
  Documents,
  DocumentTemplates,
  Students,
  Subjects,
  TutoringSessions,
} from "./types";

/*
 * The generated types claim every relationship is always loaded and never null. In
 * reality a relationship is only there when selected, and null once the related row is
 * deleted. These are the rows as our queries return them.
 */
type RowOf<TTable extends TableId, TGenerated extends Models.Row> = Omit<
  TGenerated,
  "$id" | Relationship<TGenerated>
> & { $id: RowId<TTable> };

// Not a list of names: `template` is a relationship on one table and a column on another.
type Relationship<TGenerated> = {
  [K in keyof TGenerated]: TGenerated[K] extends Models.Row | Models.Row[]
    ? K
    : never;
}[keyof TGenerated];

export type Student = RowOf<"students", Students>;
export type Subject = RowOf<"subjects", Subjects>;
export type Template = RowOf<"document_templates", DocumentTemplates>;
export type TemplateSummary = Omit<Template, "template" | "userId">;

export type Session = RowOf<"tutoring_sessions", TutoringSessions> & {
  student: Student | null;
  subject: Subject | null;
};

// The generated type has an enum here, which cannot be compared with the plain values of a form.
type DocumentRow = Omit<RowOf<"documents", Documents>, "type"> & {
  type: DocumentType;
};

export type DocumentSummary = DocumentRow & {
  student: Student | null;
  template: TemplateSummary | null;
};

export type DocumentDetail = DocumentRow & {
  student: Student | null;
  template: Template | null;
  sessions: Session[];
};

/** The columns each table accepts when writing; `userId` and permissions are added by the db client. */
export interface RowInput {
  students: z.output<typeof studentFormSchema> & {
    archivedAt?: string | null;
  };
  subjects: z.output<typeof subjectFormSchema> & {
    archivedAt?: string | null;
  };
  tutoring_sessions: Omit<
    z.output<typeof sessionDetailsFormSchema>,
    "paidAt" | "amountPaid"
  > & {
    paidAt?: string | null;
    amountPaid?: number | null;
    completedAt?: string | null;
    cancelledAt?: string | null;
  };
  documents: z.output<typeof documentFormSchema> & {
    fileId?: string | null;
  };
  document_templates: z.output<typeof templateFormSchema>;
}
