import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { useDb } from "@/hooks/use-db";
import type { Period } from "@/lib/period";
import { documentQueries } from "@/queries/documents";
import { paidSessionQueries } from "@/queries/paid-sessions";

import { PeriodPicker } from "./period-picker";
import { SessionChecklist } from "./session-checklist";
import { useSessionSelection } from "./use-session-selection";

/** Payments of a student: those not confirmed yet, or all of a chosen period. */
export function useStudentSessions(studentId: string) {
  const db = useDb();
  const [period, setPeriod] = useState<Period | null>(null);
  const paid = useQuery({
    ...paidSessionQueries.list(db, period, studentId),
    enabled: !!studentId,
  });
  const confirmed = useQuery({
    ...documentQueries.confirmedSessionIds(db, studentId),
    enabled: !!studentId,
  });

  const confirmedIds = new Set(confirmed.data);
  const failed = [paid, confirmed].find(({ isError }) => isError);
  const sessions =
    failed || !paid.data || !confirmed.data
      ? undefined
      : period
        ? paid.data
        : paid.data.filter(({ $id }) => !confirmedIds.has($id));
  const selection = useSessionSelection(sessions);

  return {
    period,
    selection,
    confirmedIds,
    query: {
      isPending: !sessions,
      isError: !!failed,
      isFetching: paid.isFetching || confirmed.isFetching,
      error: failed?.error ?? null,
      refetch: (failed ?? paid).refetch,
    },
    setPeriod: (next: Period | null) => {
      selection.selectAll();
      setPeriod(next);
    },
    reset: () => {
      selection.selectAll();
      setPeriod(null);
    },
  };
}

export function StudentSessions({
  studentId,
  sessions: { period, setPeriod, selection, confirmedIds, query },
}: {
  studentId: string;
  sessions: ReturnType<typeof useStudentSessions>;
}) {
  const { data: years = [] } = useQuery(
    paidSessionQueries.years(useDb(), studentId),
  );
  return (
    <>
      <PeriodPicker
        label="Payments"
        allTime="Not confirmed yet"
        years={years}
        value={period}
        onChange={setPeriod}
      />
      <SessionChecklist
        query={query}
        selection={selection}
        emptyText={
          period
            ? "No payments in this period."
            : years.length > 0
              ? "All payments of this student are already on a confirmation. Choose a year to confirm them again."
              : "This student has no paid sessions yet."
        }
        note={({ $id }) =>
          confirmedIds.has($id) ? "Already on a confirmation" : undefined
        }
      />
    </>
  );
}
