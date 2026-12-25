import {
  Button,
  cn,
  Skeleton,
  ToggleButton,
  ToggleButtonGroup,
} from "@heroui/react";
import {
  parseAbsoluteToLocal,
  parseDate,
  toCalendarDate,
} from "@internationalized/date";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, CircleAlert } from "lucide-react";
import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { useMediaQuery } from "usehooks-ts";

import { EmptyCard } from "@/components/ui/empty-card";
import { useDb } from "@/hooks/use-db";
import { useToday } from "@/hooks/use-today";
import type { SessionFormValues } from "@/lib/schemas/session";
import {
  type CalendarSearch,
  type CalendarView,
  calendarViewSchema,
} from "@/lib/schemas/session-calendar";
import {
  calendarPeriod,
  calendarTitle,
  pageCalendar,
} from "@/lib/session-calendar";
import { sessionCalendarQueries } from "@/queries/session-calendar";

const loadGrid = () => import("./calendar-grid");
const CalendarGrid = lazy(loadGrid);

const VIEW_LABELS: Record<CalendarView, string> = {
  day: "Day",
  week: "Week",
  month: "Month",
};

export interface SessionCalendarProps extends CalendarSearch {
  /** Receives only what changes. An undefined date means today. */
  onChange: (change: Partial<CalendarSearch>) => void;
  /** Called with a start and duration when the user picks an empty time. */
  onCreate: (values: Pick<SessionFormValues, "date" | "duration">) => void;
}

/** Sessions by day, week or month. */
export function SessionCalendar({
  view: chosenView,
  date: chosenDate,
  onChange,
  onCreate,
}: SessionCalendarProps) {
  const isWide = useMediaQuery("(min-width: 48rem)");
  const today = useToday();
  const view = chosenView ?? (isWide ? "week" : "day");
  const day = chosenDate
    ? parseDate(chosenDate)
    : toCalendarDate(parseAbsoluteToLocal(today.from));
  const dayKey = day.toString();
  const period = useMemo(
    () => calendarPeriod(view, parseDate(dayKey)),
    [view, dayKey],
  );
  const { data, isLoadingError, refetch } = useQuery(
    sessionCalendarQueries.period(useDb(), period),
  );

  const current = useMemo(
    () => data && { view, date: dayKey, period, sessions: data },
    [view, dayKey, period, data],
  );
  // The previous period stays on screen until the next one is loaded.
  const [lastLoaded, setLastLoaded] = useState(current);
  if (current && current !== lastLoaded) setLastLoaded(current);
  const shown = current ?? lastLoaded;

  // Together with the sessions, not after them.
  useEffect(() => {
    loadGrid().catch(() => {});
  }, []);

  const showPage = (direction: 1 | -1) =>
    onChange({ date: pageCalendar(view, day, direction).toString() });
  const loading = (
    <div role="status" className="h-full">
      <span className="sr-only">Loading sessions</span>
      <Skeleton className="h-full rounded-none" />
    </div>
  );

  return (
    <section aria-label="Session calendar" className="flex flex-1 flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          isIconOnly
          variant="tertiary"
          aria-label={`Previous ${view}`}
          onPress={() => showPage(-1)}
        >
          <ChevronLeft className="size-5" />
        </Button>
        <h2
          aria-live="polite"
          className="title-section min-w-0 flex-1 text-center text-balance sm:order-last sm:text-start"
        >
          {calendarTitle(view, day)}
        </h2>
        <Button
          isIconOnly
          variant="tertiary"
          aria-label={`Next ${view}`}
          onPress={() => showPage(1)}
        >
          <ChevronRight className="size-5" />
        </Button>
        {/* The controls take a row of their own on phones. */}
        <div className="flex w-full items-center justify-between gap-2 sm:w-auto">
          <Button
            variant="tertiary"
            onPress={() => onChange({ date: undefined })}
          >
            Today
          </Button>
          <ToggleButtonGroup
            aria-label="Calendar view"
            selectionMode="single"
            disallowEmptySelection
            selectedKeys={[view]}
            onSelectionChange={([key]) =>
              onChange({ view: calendarViewSchema.parse(key) })
            }
          >
            {calendarViewSchema.options.map((option, index) => (
              <ToggleButton key={option} id={option}>
                {index > 0 && <ToggleButtonGroup.Separator />}
                {VIEW_LABELS[option]}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
        </div>
      </div>

      {isLoadingError ? (
        // Never an empty calendar: it would look as if the sessions were gone.
        <EmptyCard
          icon={CircleAlert}
          title="Could not load the sessions"
          description="Your data is safe. Check your connection and try again."
        >
          <Button variant="secondary" onPress={() => refetch()}>
            Try again
          </Button>
        </EmptyCard>
      ) : (
        // Takes the rest of the page, but never more than fits between the bars of a phone.
        <div className="relative min-h-[min(28rem,calc(100dvh-var(--top-bar-height)-var(--bottom-bar-height)))] flex-1 overflow-hidden rounded-3xl border border-border bg-surface">
          <div
            aria-busy={!current}
            // Not to be used while it still shows the previous period.
            inert={!current && !!shown}
            className={cn(
              "absolute inset-0 transition-opacity motion-reduce:transition-none",
              !current && shown && "opacity-60",
            )}
          >
            <Suspense fallback={loading}>
              {shown ? (
                <CalendarGrid
                  // A new period starts at its own scroll position.
                  key={`${shown.view} ${shown.date}`}
                  {...shown}
                  onShowDay={(date) => onChange({ view: "day", date })}
                  onCreate={onCreate}
                />
              ) : (
                loading
              )}
            </Suspense>
          </div>
        </div>
      )}
    </section>
  );
}
