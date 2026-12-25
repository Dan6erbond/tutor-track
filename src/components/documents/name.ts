import { useEffect, useRef } from "react";

import { formatPeriod, type Period, periodYear } from "@/lib/period";

/** Size of the name column. */
const MAX_LENGTH = 255;

const periodName = (period: Period) =>
  String(periodYear(period) ?? formatPeriod(period));

/** Default name of an income listing, such as "Income listing 2025". */
export const incomeListingName = (period: Period) =>
  `Income listing ${periodName(period)}`;

/** Default name of a payment confirmation, such as "Payment confirmation Anna Keller 2025". */
export function confirmationName(student: string, period: Period | null) {
  const suffix = period ? ` ${periodName(period)}` : "";
  const start = `Payment confirmation ${student}`;
  return start.slice(0, MAX_LENGTH - suffix.length).trimEnd() + suffix;
}

/** The next default name, unless the user typed one of their own. */
export const followDefault = (
  name: string,
  previousDefault: string | undefined,
  nextDefault: string,
) => (name === previousDefault || !name.trim() ? nextDefault : name);

/** Keeps the name field of a new document on its default until the user types a name. */
export function useDefaultName(
  defaultName: string,
  updateName: (update: (name: string) => string) => void,
) {
  const previousRef = useRef<string>(undefined);
  useEffect(() => {
    const previous = previousRef.current;
    previousRef.current = defaultName;
    updateName((name) => followDefault(name, previous, defaultName));
  }, [defaultName]);
}
