import { Card, ToggleButton } from "@heroui/react";
import { useSelector } from "@tanstack/react-form";
import { useMutation, useQuery } from "@tanstack/react-query";
import { CalendarCheck, CreditCard, Save } from "lucide-react";
import { useRef } from "react";

import { FormRoot } from "@/components/form/form";
import { useDb } from "@/hooks/use-db";
import type { Session } from "@/lib/appwrite/rows";
import { sessionAmount } from "@/lib/billing";
import { useAppForm } from "@/lib/form";
import { rowFormValues, schemaFormOptions } from "@/lib/form-schema";
import { formatDate } from "@/lib/format";
import {
  defaultSessionDetailsValues,
  sessionDetailsFormSchema,
} from "@/lib/schemas/session";
import { sessionMutations } from "@/mutations/sessions";
import { studentQueries } from "@/queries/students";

import { SessionFieldGroup, sessionFields } from "./form-fields";

export function SessionDetailsForm({ session }: { session: Session }) {
  const db = useDb();
  const update = useMutation(sessionMutations.update(db, session.$id));
  // Stored or typed amount to restore when "Paid" is switched off and on again.
  const enteredAmount = useRef(session.amountPaid);
  // Amount the form filled in itself; it may be worked out anew, unlike an entered one.
  const suggestedAmount = useRef<number | null>(null);
  const form = useAppForm(
    schemaFormOptions({
      schema: sessionDetailsFormSchema,
      defaultValues: rowFormValues(
        sessionDetailsFormSchema,
        defaultSessionDetailsValues(),
        session,
      ),
      onSubmit: async (values, formApi) => {
        await update.mutateAsync(values);
        // Once stored, the amount counts as entered.
        suggestedAmount.current = null;
        // Untouched again, so the form follows later changes of the stored session.
        formApi.reset(formApi.state.values);
      },
    }),
  );

  const studentId = useSelector(form.store, ({ values }) => values.student);
  const isStoredStudent = studentId === session.student?.$id;
  const { data: chosenStudent } = useQuery({
    ...studentQueries.detail(db, studentId),
    enabled: !!studentId && !isStoredStudent,
  });
  const hourlyRate = (isStoredStudent ? session.student : chosenStudent)
    ?.hourlyRate;

  return (
    <FormRoot form={form}>
      <Card className="space-y-6 p-4 sm:p-6">
        <SessionFieldGroup form={form} fields={sessionFields} />

        <section className="space-y-5 border-t border-separator pt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 title-section">
              <CreditCard className="size-5 text-accent" /> Payment
            </h2>
            <form.AppField
              name="paidAt"
              listeners={{
                // The amount only exists together with the payment date.
                onChange: ({ value, fieldApi: { form } }) => {
                  if (!value) {
                    const amount = form.getFieldValue("amountPaid");
                    enteredAmount.current =
                      amount === suggestedAmount.current ? null : amount;
                    form.setFieldValue("amountPaid", null);
                    return;
                  }
                  suggestedAmount.current =
                    enteredAmount.current === null
                      ? (sessionAmount(
                          hourlyRate,
                          form.getFieldValue("duration"),
                        ) ?? 0)
                      : null;
                  form.setFieldValue(
                    "amountPaid",
                    enteredAmount.current ?? suggestedAmount.current,
                  );
                },
              }}
            >
              {(field) => (
                <ToggleButton
                  isSelected={!!field.state.value}
                  onChange={(isPaid) =>
                    field.handleChange(
                      isPaid
                        ? (session.paidAt ?? new Date().toISOString())
                        : null,
                    )
                  }
                >
                  <CalendarCheck className="size-4" />
                  {field.state.value ? "Paid" : "Mark as paid"}
                </ToggleButton>
              )}
            </form.AppField>
          </div>

          <form.Subscribe selector={(state) => state.values.paidAt}>
            {(paidAt) =>
              paidAt && (
                <form.AppField name="amountPaid">
                  {(field) => (
                    <field.NumberField
                      label="Amount received"
                      description={`Recorded on ${formatDate(paidAt)}`}
                      className="md:max-w-xs"
                      minValue={0}
                      formatOptions={{ style: "currency", currency: "CHF" }}
                    />
                  )}
                </form.AppField>
              )
            }
          </form.Subscribe>
        </section>

        <form.SubmitButton className="w-full sm:w-fit sm:self-end">
          <Save className="size-4" /> Save changes
        </form.SubmitButton>
      </Card>
    </FormRoot>
  );
}
