import { Button, Card, Tabs } from "@heroui/react";
import { buttonVariants } from "@heroui/styles";
import {
  noop,
  useInfiniteQuery,
  useQuery,
  useSuspenseQuery,
} from "@tanstack/react-query";
import {
  createFileRoute,
  Link,
  stripSearchParams,
} from "@tanstack/react-router";
import {
  Archive,
  CalendarX,
  ChevronLeft,
  CircleCheck,
  FileCheck,
  FilePlus,
  GraduationCap,
  NotebookPen,
  Pencil,
  Plus,
} from "lucide-react";
import { type ReactNode, useState } from "react";

import { SessionCard } from "@/components/sessions/card";
import { CreateSessionForm } from "@/components/sessions/create-form";
import { SessionNoteCard } from "@/components/sessions/note-card";
import { ARCHIVE_NOTE } from "@/components/students/card";
import { StudentDocumentCard } from "@/components/students/document-card";
import { EditStudentForm } from "@/components/students/edit-form";
import { UnpaidSummary } from "@/components/students/unpaid-summary";
import { ArchiveDialog } from "@/components/ui/archive-dialog";
import { EmptyCard } from "@/components/ui/empty-card";
import { FormDrawer } from "@/components/ui/form-drawer";
import { PageHeader } from "@/components/ui/page-header";
import { PagedList } from "@/components/ui/paged-list";
import { useDb } from "@/hooks/use-db";
import { createDb } from "@/lib/appwrite/db";
import { formatMoney } from "@/lib/format";
import { createZodParams, loadOrNotFound } from "@/lib/router";
import type { RowId } from "@/lib/schemas/common";
import {
  studentDetailSearchSchema,
  studentParamsSchema,
  type StudentTab,
  studentTabSchema,
} from "@/lib/schemas/student";
import { studentMutations } from "@/mutations/students";
import { documentQueries } from "@/queries/documents";
import { sessionQueries } from "@/queries/sessions";
import { studentQueries } from "@/queries/students";

const TABS: Record<
  StudentTab,
  {
    label: string;
    Panel: (props: { studentId: RowId<"students"> }) => ReactNode;
  }
> = {
  sessions: { label: "Sessions", Panel: SessionsPanel },
  unpaid: { label: "Unpaid", Panel: UnpaidPanel },
  notes: { label: "Notes", Panel: NotesPanel },
  confirmations: { label: "Confirmations", Panel: ConfirmationsPanel },
};

export const Route = createFileRoute("/app/students/$studentId")({
  params: createZodParams(studentParamsSchema),
  validateSearch: studentDetailSearchSchema,
  search: { middlewares: [stripSearchParams({ tab: "sessions" })] },
  loader: async ({ context: { auth, queryClient }, params: { studentId } }) => {
    const db = createDb(auth);
    void queryClient
      .query(sessionQueries.unpaidTotals(db, studentId))
      .catch(noop);
    await loadOrNotFound(queryClient.query(studentQueries.detail(db, studentId)));
  },
  component: StudentPage,
});

function StudentPage() {
  const db = useDb();
  const { studentId } = Route.useParams();
  const { tab } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: student } = useSuspenseQuery(
    studentQueries.detail(db, studentId),
  );
  const { data: [unpaid] = [] } = useQuery(
    sessionQueries.unpaidTotals(db, studentId),
  );
  const [dialog, setDialog] = useState<"edit" | "log" | "archive" | null>(null);
  const closeDialog = () => setDialog(null);
  const { Panel } = TABS[tab];

  return (
    <div className="space-y-8">
      {/* A long name or email address has no spaces to break at. */}
      <div className="space-y-2 wrap-anywhere">
        <Link
          to="/app/students"
          className="flex min-h-11 w-fit items-center gap-1 text-sm font-semibold text-muted transition-colors hover:text-foreground"
        >
          <ChevronLeft className="size-4" /> Students
        </Link>
        <PageHeader
          icon={GraduationCap}
          title={student.name}
          description={[
            student.archivedAt && "Archived",
            student.email ?? "No email",
            student.hourlyRate === null
              ? "No hourly rate"
              : `${formatMoney(student.hourlyRate)} per hour`,
          ]
            .filter(Boolean)
            .join(" · ")}
        >
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <Button
              className="max-sm:col-span-2 max-sm:w-full"
              onPress={() => setDialog("log")}
            >
              <Plus className="size-4" /> Log session
            </Button>
            <Link
              to="/app/documents"
              search={{ create: true, student: studentId }}
              className={buttonVariants({
                variant: "secondary",
                className: "max-sm:col-span-2 max-sm:w-full",
              })}
            >
              <FilePlus className="size-4" /> Create confirmation
            </Link>
            <Button
              variant="secondary"
              className="max-sm:w-full"
              onPress={() => setDialog("edit")}
            >
              <Pencil className="size-4" /> Edit
            </Button>
            {!student.archivedAt && (
              <Button
                variant="danger-soft"
                className="max-sm:w-full"
                onPress={() => setDialog("archive")}
              >
                <Archive className="size-4" /> Archive
              </Button>
            )}
          </div>
        </PageHeader>
      </div>

      {unpaid && (
        <Card className="gap-1 p-4">
          <h2 className="title-section">Unpaid</h2>
          <UnpaidSummary total={unpaid} />
        </Card>
      )}

      <Tabs
        variant="secondary"
        selectedKey={tab}
        onSelectionChange={(key) =>
          navigate({
            search: { tab: studentTabSchema.parse(key) },
            replace: true,
          })
        }
      >
        <Tabs.ListContainer>
          <Tabs.List aria-label="Records of this student">
            {Object.entries(TABS).map(([id, { label }]) => (
              <Tabs.Tab key={id} id={id}>
                {label}
                <Tabs.Indicator />
              </Tabs.Tab>
            ))}
          </Tabs.List>
        </Tabs.ListContainer>
        <Tabs.Panel id={tab} className="pt-6">
          <Panel studentId={studentId} />
        </Tabs.Panel>
      </Tabs>

      <FormDrawer
        title="Edit student"
        isOpen={dialog === "edit"}
        onOpenChange={closeDialog}
      >
        <EditStudentForm student={student} onDone={closeDialog} />
      </FormDrawer>
      <FormDrawer
        title="Log session"
        isOpen={dialog === "log"}
        onOpenChange={closeDialog}
      >
        <CreateSessionForm studentId={studentId} onDone={closeDialog} />
      </FormDrawer>
      <ArchiveDialog
        noun="student"
        name={student.name}
        note={ARCHIVE_NOTE}
        archive={studentMutations.archive(db, studentId)}
        onArchived={() => navigate({ to: "/app/students" })}
        isOpen={dialog === "archive"}
        onOpenChange={closeDialog}
      />
    </div>
  );
}

interface PanelProps {
  studentId: RowId<"students">;
}

function SessionsPanel({ studentId }: PanelProps) {
  const sessions = useInfiniteQuery(
    sessionQueries.list(useDb(), { filter: "all", studentId }),
  );
  return (
    <PagedList
      query={sessions}
      className="grid grid-cols-1 gap-4 lg:grid-cols-2"
      empty={<EmptyCard icon={CalendarX} title="No sessions yet" />}
    >
      {(session) => <SessionCard session={session} title="date" />}
    </PagedList>
  );
}

function UnpaidPanel({ studentId }: PanelProps) {
  const sessions = useInfiniteQuery(
    sessionQueries.list(useDb(), { filter: "unpaid", studentId }),
  );
  return (
    <PagedList
      query={sessions}
      className="grid grid-cols-1 gap-4 lg:grid-cols-2"
      empty={<EmptyCard icon={CircleCheck} title="Everything is paid" />}
    >
      {(session) => <SessionCard session={session} title="date" />}
    </PagedList>
  );
}

function NotesPanel({ studentId }: PanelProps) {
  const sessions = useInfiniteQuery(
    sessionQueries.list(useDb(), { filter: "all", studentId, hasNotes: true }),
  );
  return (
    <PagedList
      query={sessions}
      className="grid grid-cols-1 gap-4 lg:grid-cols-2"
      empty={
        <EmptyCard
          icon={NotebookPen}
          title="No notes yet"
          description="Notes written in this student's sessions appear here."
        />
      }
    >
      {(session) => <SessionNoteCard session={session} />}
    </PagedList>
  );
}

function ConfirmationsPanel({ studentId }: PanelProps) {
  const documents = useInfiniteQuery(
    documentQueries.list(useDb(), studentId),
  );
  return (
    <PagedList
      query={documents}
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
      empty={<EmptyCard icon={FileCheck} title="No confirmations yet" />}
    >
      {(document) => <StudentDocumentCard document={document} />}
    </PagedList>
  );
}
