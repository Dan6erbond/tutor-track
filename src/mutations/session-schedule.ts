import { mutationOptions } from "@tanstack/react-query";

import type { Db } from "@/lib/appwrite/db";
import type { Session } from "@/lib/appwrite/rows";
import {
  applyChanges,
  changedColumns,
  isMovable,
  isSameSchedule,
  type ScheduleChange,
} from "@/lib/session-schedule";

export const sessionScheduleKey = ["tutoring_sessions", "schedule"] as const;

export const sessionScheduleMutations = {
  /**
   * Moves a session or changes its duration, and undoes that. While it is pending the
   * calendar shows the new time, see `useSessionSchedule`.
   */
  change: (db: Db) =>
    mutationOptions({
      mutationKey: sessionScheduleKey,
      // One after the other, so an earlier write can never arrive after a later one.
      scope: { id: "session-schedule" },
      // Offline it fails at once instead of showing a time that is not saved.
      networkMode: "always",
      mutationFn: async (change: ScheduleChange) => {
        // The session may have been edited, completed or paid elsewhere in the meantime.
        const stored = await db.get<Session>("tutoring_sessions", change.id);
        if (!isMovable(stored) || !isSameSchedule(stored, change.from))
          throw new Error(
            "The session was changed in the meantime, so it was left as it is.",
          );
        await db.update("tutoring_sessions", change.id, changedColumns(change));
      },
      // Keeps the new time on screen even if refetching fails.
      onSuccess: (_data, change, _result, { client }) => {
        client.setQueriesData<Session[]>(
          { queryKey: ["tutoring_sessions", "calendar", db.userId] },
          (sessions) => sessions && applyChanges(sessions, [change]),
        );
      },
      meta: {
        writes: ["tutoring_sessions"],
        failure: "Could not change the session",
      },
    }),
};
