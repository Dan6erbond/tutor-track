import type { Session } from "@/lib/appwrite/rows";

/** A session is scheduled, completed or cancelled; the two stamps exclude each other. */
export type SessionStatus = "scheduled" | "completed" | "cancelled";

export const sessionStatus = ({
  completedAt,
  cancelledAt,
}: Pick<Session, "completedAt" | "cancelledAt">): SessionStatus =>
  cancelledAt ? "cancelled" : completedAt ? "completed" : "scheduled";

export const SESSION_STATUS = {
  scheduled: {
    label: "Scheduled",
    color: "accent",
    text: "text-accent",
    description: "This session is currently scheduled.",
  },
  completed: {
    label: "Completed",
    color: "success",
    text: "text-success",
    description: "This session is completed.",
  },
  cancelled: {
    label: "Cancelled",
    color: "danger",
    text: "text-danger",
    description: "This session was cancelled.",
  },
} as const satisfies Record<SessionStatus, object>;
