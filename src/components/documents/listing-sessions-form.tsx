import { Button } from "@heroui/react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { useDb } from "@/hooks/use-db";
import type { DocumentDetail } from "@/lib/appwrite/rows";
import { type Period, periodColumns } from "@/lib/period";
import { documentMutations } from "@/mutations/documents";
import { paidSessionQueries } from "@/queries/paid-sessions";

import { followDefault, incomeListingName } from "./name";
import { PeriodPicker } from "./period-picker";
import { SelectionBar } from "./selection-bar";
import { SessionChecklist } from "./session-checklist";
import { useSessionSelection } from "./use-session-selection";

/** Changes the period and the sessions of an income listing that is still a draft. */
export function ListingSessionsForm({
  listing,
  initialPeriod,
  onSaved,
}: {
  listing: DocumentDetail;
  initialPeriod: Period;
  onSaved: () => void;
}) {
  const db = useDb();
  const [period, setPeriod] = useState(initialPeriod);
  const [initial] = useState<ReadonlySet<string>>(
    () => new Set(listing.sessions.map(({ $id }) => $id)),
  );
  const { data: years = [] } = useQuery(paidSessionQueries.years(db));
  const query = useQuery(paidSessionQueries.list(db, period));
  const selection = useSessionSelection(
    query.isError ? undefined : query.data,
    initial,
  );
  const update = useMutation(documentMutations.update(db, listing.$id));

  return (
    <div className="flex flex-col gap-5">
      <PeriodPicker
        label="Payments received in"
        years={years}
        value={period}
        onChange={(next) => {
          if (!next) return;
          selection.selectAll();
          setPeriod(next);
        }}
      />
      <SessionChecklist
        query={query}
        selection={selection}
        canGroupByStudent
        emptyText="No payments in this period."
      />
      <SelectionBar selection={selection} period={period} className="bottom-0">
        <Button
          size="lg"
          fullWidth
          isDisabled={selection.selected.length === 0}
          isPending={update.isPending}
          onPress={() =>
            update.mutate(
              {
                sessions: selection.selected.map(({ $id }) => $id),
                ...periodColumns(period),
                name: followDefault(
                  listing.name,
                  incomeListingName(initialPeriod),
                  incomeListingName(period),
                ),
              },
              { onSuccess: onSaved },
            )
          }
        >
          Save changes
        </Button>
      </SelectionBar>
    </div>
  );
}
