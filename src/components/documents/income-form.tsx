import { Alert, Card } from "@heroui/react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";

import { FormRoot } from "@/components/form/form";
import { useDb } from "@/hooks/use-db";
import { useAppForm } from "@/lib/form";
import { schemaFormOptions } from "@/lib/form-schema";
import { formatPeriod, type Period, periodColumns } from "@/lib/period";
import type { RowId } from "@/lib/schemas/common";
import { incomeListingFormSchema } from "@/lib/schemas/document";
import { documentMutations } from "@/mutations/documents";
import { type PaidYear, paidSessionQueries } from "@/queries/paid-sessions";

import { incomeListingName, useDefaultName } from "./name";
import { PeriodPicker } from "./period-picker";
import { SelectionBar } from "./selection-bar";
import { SessionChecklist } from "./session-checklist";
import { StarterTemplate } from "./starter-template";
import { useSessionSelection } from "./use-session-selection";

interface IncomeFormProps {
  years: PaidYear[];
  period: Period;
  onPeriodChange: (period: Period) => void;
  onCreated: (id: RowId<"documents">) => Promise<void>;
}

/** Creates an income listing from all payments of a period. */
export function IncomeForm({
  years,
  period,
  onPeriodChange,
  onCreated,
}: IncomeFormProps) {
  const db = useDb();
  const query = useQuery(paidSessionQueries.list(db, period));
  // A failed refetch keeps the old list, which may lack a new payment.
  const selection = useSessionSelection(query.isError ? undefined : query.data);
  const create = useMutation(documentMutations.create(db));
  const defaultName = incomeListingName(period);
  const [initialName] = useState(defaultName);
  const form = useAppForm(
    schemaFormOptions({
      schema: incomeListingFormSchema,
      defaultValues: { name: initialName, template: "" },
      onSubmit: async (values) => {
        await onCreated(
          await create.mutateAsync({
            ...values,
            ...periodColumns(period),
            type: "income_listing",
            student: null,
            sessions: selection.selected.map(({ $id }) => $id),
          }),
        );
      },
    }),
  );
  useDefaultName(defaultName, (update) => form.setFieldValue("name", update));

  return (
    <FormRoot
      form={form}
      className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]"
    >
      <Card className="flex flex-col gap-6 p-4 sm:p-6 lg:sticky lg:top-[calc(var(--top-bar-height)+1.5rem)]">
        <PeriodPicker
          label="Payments received in"
          years={years}
          value={period}
          onChange={(next) => {
            if (!next) return;
            selection.selectAll();
            onPeriodChange(next);
          }}
        />
        <form.AppField name="template">
          {(field) => (
            <div className="flex flex-col gap-3">
              <field.TemplateField label="Template" />
              <StarterTemplate
                starter="income"
                value={field.state.value}
                onChange={field.handleChange}
              />
            </div>
          )}
        </form.AppField>
        <form.AppField name="name">
          {(field) => <field.TextField label="Name of the document" />}
        </form.AppField>
        <UnpaidNotice period={period} />
      </Card>

      <section aria-label="Payments" className="min-w-0">
        <SessionChecklist
          query={query}
          selection={selection}
          canGroupByStudent
          emptyText={`No payments between ${formatPeriod(period)}.`}
        />
      </section>

      <SelectionBar
        selection={selection}
        period={period}
        className="bottom-[calc(var(--bottom-bar-height)+0.75rem)] lg:col-span-2"
      >
        <form.SubmitButton
          size="lg"
          className="w-full sm:w-auto"
          isDisabled={selection.selected.length === 0}
        >
          Create listing
        </form.SubmitButton>
      </SelectionBar>
    </FormRoot>
  );
}

/** What the listing leaves out. An unpaid session has no payment day, so its own day decides. */
function UnpaidNotice({ period }: { period: Period }) {
  const { data: count = 0, isError } = useQuery(
    paidSessionQueries.unpaidCount(useDb(), period),
  );
  if (isError)
    return (
      <p className="text-sm text-muted">
        Unpaid sessions of this period could not be checked.
      </p>
    );
  if (count === 0) return null;
  return (
    <Alert>
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Title>
          {count === 1
            ? "1 completed session in this period is unpaid and not included"
            : `${count} completed sessions in this period are unpaid and not included`}
        </Alert.Title>
        <Alert.Description>
          <Link
            to="/app/sessions"
            search={{ filter: "unpaid" }}
            target="_blank"
            className="inline-flex min-h-11 items-center underline"
          >
            Show unpaid sessions
          </Link>
        </Alert.Description>
      </Alert.Content>
    </Alert>
  );
}
