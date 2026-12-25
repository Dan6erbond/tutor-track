import { toast } from "@heroui/react";
import {
  type QueryClient,
  useMutation,
  useMutationState,
} from "@tanstack/react-query";

import { useDb } from "@/hooks/use-db";
import { formatClock } from "@/lib/session-calendar";
import {
  isLatestChange,
  type ScheduleChange,
  undoChange,
} from "@/lib/session-schedule";
import {
  sessionScheduleKey,
  sessionScheduleMutations,
} from "@/mutations/session-schedule";

const UNDO_TIME = 10_000;

const PENDING = {
  mutationKey: sessionScheduleKey,
  status: "pending",
} as const;

// Outside React, because the message stays on screen when the user opens another page.
const undoToasts = new Map<ScheduleChange["id"], string>();

const closeUndoToast = (id: ScheduleChange["id"]) => {
  const shown = undoToasts.get(id);
  if (shown) toast.close(shown);
  undoToasts.delete(id);
};

const pendingVariables = (client: QueryClient) =>
  client
    .getMutationCache()
    .findAll(PENDING)
    .map((mutation) => mutation.state.variables as ScheduleChange);

const describe = ({ from, to, isUndo }: ScheduleChange) => {
  const back = isUndo ? " back" : "";
  if (from.date === to.date)
    return `Duration changed${back} to ${to.duration} minutes`;
  const day = new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(new Date(to.date));
  return `Moved${back} to ${day}, ${formatClock(to.date)}`;
};

/** Changes the time of sessions, with a message to undo it, and the changes not saved yet. */
export function useSessionSchedule() {
  const options = sessionScheduleMutations.change(useDb());
  const { mutate } = useMutation({
    ...options,
    // An older message would undo to a time before this change.
    onMutate: ({ id }) => closeUndoToast(id),
    onSuccess: (data, change, result, context) => {
      options.onSuccess?.(data, change, result, context);
      if (!isLatestChange(pendingVariables(context.client), change)) return;
      if (change.isUndo) {
        toast.success(describe(change));
        return;
      }
      undoToasts.set(
        change.id,
        toast.success(describe(change), {
          timeout: UNDO_TIME,
          actionProps: {
            children: "Undo",
            variant: "secondary",
            onPress: () => mutate(undoChange(change)),
          },
        }),
      );
    },
  });
  const pendingChanges = useMutationState({
    filters: PENDING,
    select: (mutation) => mutation.state.variables as ScheduleChange,
  });
  return { changeSchedule: mutate, pendingChanges };
}
