import type { Session, Student } from "@/lib/appwrite/rows";

/** Price of a session in CHF, rounded to five centimes; null when the rate or the duration is missing. */
export function sessionAmount(
  hourlyRate: number | null | undefined,
  minutes: number | null | undefined,
) {
  if (hourlyRate == null || minutes == null) return null;
  // Whole centimes, because 80.10 × 45 / 60 in francs can end up just below the half and round down.
  const centimes = Math.round(hourlyRate * 100) * minutes;
  return (Math.round(centimes / 60 / 5) * 5) / 100;
}

/** The part of an unpaid session that the totals need. */
export type UnpaidSession = Pick<Session, "$id" | "duration"> & {
  student: Pick<Student, "$id" | "name" | "hourlyRate"> | null;
};

export interface UnpaidTotal {
  /** Null for sessions whose student was deleted. */
  student: UnpaidSession["student"];
  sessions: number;
  minutes: number;
  /** Sum of the sessions with a known price; null when there is none. */
  amount: number | null;
  /** Sessions left out of `amount`, because the rate or the duration is missing. */
  withoutAmount: number;
}

/** Unpaid sessions summed up per student, the largest amount first. */
export function unpaidTotals(sessions: UnpaidSession[]): UnpaidTotal[] {
  const totals = new Map<string | null, UnpaidTotal>();
  for (const { student, duration } of sessions) {
    const key = student?.$id ?? null;
    const total = totals.get(key) ?? {
      student,
      sessions: 0,
      minutes: 0,
      amount: null,
      withoutAmount: 0,
    };
    totals.set(key, total);
    total.sessions += 1;
    total.minutes += duration ?? 0;
    const amount = sessionAmount(student?.hourlyRate, duration);
    if (amount === null) total.withoutAmount += 1;
    // Rounded again, because adding decimals leaves errors like 0.30000000000000004.
    else total.amount = Math.round(((total.amount ?? 0) + amount) * 100) / 100;
  }
  return [...totals.values()].sort(
    (a, b) =>
      (b.amount ?? -1) - (a.amount ?? -1) ||
      b.sessions - a.sessions ||
      (a.student?.name ?? "").localeCompare(b.student?.name ?? ""),
  );
}
