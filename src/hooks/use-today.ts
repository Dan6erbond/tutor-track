import { useState } from "react";
import { useInterval } from "usehooks-ts";

import { dayRange } from "@/lib/day";

/** Today in the user's time zone; moves on when the page stays open past midnight. */
export function useToday() {
  const [today, setToday] = useState(() => dayRange());
  useInterval(() => {
    const current = dayRange();
    // The same object keeps React from rendering again every minute.
    setToday((shown) => (shown.from === current.from ? shown : current));
  }, 60_000);
  return today;
}
