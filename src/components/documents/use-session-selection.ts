import { useState } from "react";

import type { Session } from "@/lib/appwrite/rows";
import { sumPaid } from "@/lib/pdfme/totals";

const NONE: ReadonlySet<string> = new Set();

/**
 * Selection over a loaded list in which everything is selected until it is unticked, so a
 * payment that was just added is included rather than silently left out.
 * With `initial`, only those sessions start selected, for editing a stored document.
 */
export function useSessionSelection(
  sessions: Session[] | undefined,
  initial?: ReadonlySet<string>,
) {
  const [unticked, setUnticked] = useState<ReadonlySet<string> | null>(null);
  const excluded =
    unticked ??
    (initial && sessions
      ? new Set<string>(
          sessions.filter(({ $id }) => !initial.has($id)).map(({ $id }) => $id),
        )
      : NONE);
  const selected = sessions?.filter(({ $id }) => !excluded.has($id)) ?? [];

  return {
    sessions,
    selected,
    total: sumPaid(selected),
    excludedCount: (sessions?.length ?? 0) - selected.length,
    isSelected: ({ $id }: Session) => !excluded.has($id),
    toggle: (changed: Session[], isSelected: boolean) => {
      const next = new Set(excluded);
      for (const { $id } of changed)
        if (isSelected) next.delete($id);
        else next.add($id);
      setUnticked(next);
    },
    selectAll: () => setUnticked(NONE),
  };
}

export type SessionSelection = ReturnType<typeof useSessionSelection>;
