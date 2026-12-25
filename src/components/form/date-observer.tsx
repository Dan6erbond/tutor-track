import { use, useEffect, useEffectEvent } from "react";
import { DateFieldStateContext } from "react-aria-components";

export type DateCompleteness = "empty" | "partial" | "full";

/**
 * Tells how much of a date is filled in, which a picker does not report itself: while a part is
 * missing, it keeps its last value. Render it once inside `DateField.Input`.
 */
export function DateObserver({
  onChange,
}: {
  onChange: (completeness: DateCompleteness) => void;
}) {
  const parts =
    use(DateFieldStateContext)?.segments.filter(
      ({ isEditable }) => isEditable,
    ) ?? [];
  const missing = parts.filter(({ isPlaceholder }) => isPlaceholder).length;
  const completeness =
    missing === 0 ? "full" : missing === parts.length ? "empty" : "partial";
  const report = useEffectEvent(onChange);
  useEffect(() => report(completeness), [completeness]);
  return null;
}
