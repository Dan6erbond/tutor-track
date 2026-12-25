import type { Session } from "@/lib/appwrite/rows";

/** Money really received. Adds whole centimes, because adding decimals leaves rounding errors. */
export const sumPaid = (sessions: Pick<Session, "amountPaid">[]) =>
  sessions.reduce(
    (sum, { amountPaid }) => sum + Math.round((amountPaid ?? 0) * 100),
    0,
  ) / 100;
