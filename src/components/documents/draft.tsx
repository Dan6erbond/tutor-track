import { Alert, Button } from "@heroui/react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useRouteContext } from "@tanstack/react-router";
import { CalendarDays, FileCheck, FileX } from "lucide-react";
import { useMemo, useRef, useState } from "react";

import { EmptyCard } from "@/components/ui/empty-card";
import { FormDrawer } from "@/components/ui/form-drawer";
import { useDb } from "@/hooks/use-db";
import type { DocumentDetail } from "@/lib/appwrite/rows";
import { formatMoney } from "@/lib/format";
import { sumPaid } from "@/lib/pdfme/totals";
import { documentInputs, documentTemplate } from "@/lib/pdfme/variables";
import {
  formatPeriod,
  paymentPeriod,
  type Period,
  storedPeriod,
} from "@/lib/period";
import { pdfmeTemplateCodec } from "@/lib/schemas/template";
import { documentMutations } from "@/mutations/documents";
import { paidSessionQueries } from "@/queries/paid-sessions";

import { ListingSessionsForm } from "./listing-sessions-form";
import { PdfForm, type PdfFormHandle } from "./pdf-form";
import { ConfirmationSessionsForm } from "./confirmation-sessions-form";

/** A document without a PDF yet: check its sessions, fill in the form and export it. */
export function DocumentDraft({ document }: { document: DocumentDetail }) {
  const tutor = useRouteContext({
    from: "/app",
    select: ({ auth }) => auth.user,
  });
  const formRef = useRef<PdfFormHandle>(null);
  const [isSessionsOpen, setIsSessionsOpen] = useState(false);
  const exportPdf = useMutation(
    documentMutations.exportPdf(useDb(), document.$id),
  );

  const { sessions, student } = document;
  const isListing = document.type === "income_listing";
  const chosenPeriod = storedPeriod(document);
  const period = chosenPeriod ?? paymentPeriod(sessions);
  // Without a chosen period or its student, a confirmation has nothing to be compared with.
  const checkedPeriod = isListing ? period : student && chosenPeriod;
  // Text, because a new period object with the same days must not reset the form.
  const periodKey = period && formatPeriod(period);

  const layout = document.template?.template;
  const stored = useMemo(
    () => (layout ? pdfmeTemplateCodec.encode(layout) : null),
    [layout],
  );
  const { template, inputs } = useMemo(() => {
    if (!stored) return { template: null, inputs: [] };
    const data = { sessions, student, tutor, period };
    return {
      template: documentTemplate(stored, data),
      inputs: documentInputs(stored, data),
    };
  }, [stored, sessions, student, tutor, periodKey]);

  if (!template)
    return (
      <EmptyCard
        icon={FileX}
        title="The template was deleted"
        description="Create a new document with another template."
      />
    );

  const handleExport = () => {
    // Read now: the form is gone if the user leaves the page during the export.
    const filledIn = formRef.current?.getInputs();
    if (!filledIn) return;
    exportPdf.mutate(async () => {
      // Large libraries, only needed for the export itself.
      const [{ generate }, { keepTogether }, { pdfmePlugins }] = await Promise.all([
        import("@pdfme/generator"),
        import("@/lib/pdfme/keep-together"),
        import("@/lib/pdfme/plugins"),
      ]);
      const bytes = await generate({
        ...(await keepTogether(template, filledIn)),
        plugins: pdfmePlugins,
      });
      return new Uint8Array(bytes);
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <p className="font-semibold tabular-nums">
            {formatMoney(sumPaid(sessions))}
          </p>
          <p className="text-sm text-muted">
            {sessions.length} {sessions.length === 1 ? "session" : "sessions"}
            {periodKey && `, paid ${periodKey}`}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <Button variant="secondary" onPress={() => setIsSessionsOpen(true)}>
            <CalendarDays className="size-4" /> Sessions
          </Button>
          <Button isPending={exportPdf.isPending} onPress={handleExport}>
            <FileCheck className="size-4" /> Create PDF
          </Button>
        </div>
      </div>

      {checkedPeriod && (
        <Completeness
          sessions={sessions}
          studentId={isListing ? undefined : student?.$id}
          period={checkedPeriod}
          onReview={() => setIsSessionsOpen(true)}
        />
      )}

      <PdfForm
        ref={formRef}
        template={template}
        inputs={inputs}
        className="h-[calc(100dvh-var(--app-chrome-height))] min-h-96"
      />

      <FormDrawer
        title="Included sessions"
        isOpen={isSessionsOpen}
        onOpenChange={setIsSessionsOpen}
      >
        {isListing && period ? (
          <ListingSessionsForm
            listing={document}
            initialPeriod={period}
            onSaved={() => setIsSessionsOpen(false)}
          />
        ) : (
          <ConfirmationSessionsForm
            confirmation={document}
            onDone={() => setIsSessionsOpen(false)}
          />
        )}
      </FormDrawer>
    </div>
  );
}

/**
 * Compares the document with every payment of its period in the database, so a payment that was
 * unticked, recorded later or lost on the way is never missing without notice.
 */
function Completeness({
  sessions,
  studentId,
  period,
  onReview,
}: {
  sessions: DocumentDetail["sessions"];
  /** Only the payments of this student; all students without one. */
  studentId?: string;
  period: Period;
  onReview: () => void;
}) {
  const { data: paid, isError } = useQuery(
    paidSessionQueries.list(useDb(), period, studentId),
  );

  if (isError)
    return (
      <Alert status="danger">
        <Alert.Indicator />
        <Alert.Content>
          <Alert.Title>Could not check that the document is complete</Alert.Title>
          <Alert.Description>
            Reload the page before you create the PDF.
          </Alert.Description>
        </Alert.Content>
      </Alert>
    );
  if (!paid) return null;

  const listed = new Set(sessions.map(({ $id }) => $id));
  const inPeriod = new Set(paid.map(({ $id }) => $id));
  const missing = paid.filter(({ $id }) => !listed.has($id));
  const outside = sessions.filter(({ $id }) => !inPeriod.has($id));
  if (missing.length === 0 && outside.length === 0)
    return (
      <p className="text-sm text-muted">
        All {paid.length} payments of this period are included.
      </p>
    );

  return (
    <Alert status="warning">
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Title>
          {missing.length > 0
            ? `${missing.length} of ${paid.length} payments of this period are not included`
            : `${outside.length} listed sessions were not paid in this period`}
        </Alert.Title>
        <Alert.Description>
          {missing.length > 0 && `${formatMoney(sumPaid(missing))} is missing. `}
          {missing.length > 0 &&
            outside.length > 0 &&
            `${outside.length} listed sessions were not paid in this period. `}
          That is fine if you chose it on purpose.
        </Alert.Description>
        <Button
          size="sm"
          variant="secondary"
          className="mt-3"
          onPress={onReview}
        >
          Check the sessions
        </Button>
      </Alert.Content>
    </Alert>
  );
}
