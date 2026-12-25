import { Button, Card, Chip, Skeleton } from "@heroui/react";
import { buttonVariants } from "@heroui/styles";
import { noop, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CircleCheck, LayoutDashboard, Plus } from "lucide-react";
import { type ReactNode, useState } from "react";

import { SessionCard } from "@/components/sessions/card";
import { UnpaidStudentCard } from "@/components/students/unpaid-summary";
import { PageHeader } from "@/components/ui/page-header";
import { PagedList } from "@/components/ui/paged-list";
import { useDb } from "@/hooks/use-db";
import { useToday } from "@/hooks/use-today";
import { createDb } from "@/lib/appwrite/db";
import { dayRange } from "@/lib/day";
import { formatTime, formatWeekday } from "@/lib/format";
import { sessionQueries } from "@/queries/sessions";

export const Route = createFileRoute("/app/")({
  loader: ({ context: { auth, queryClient } }) => {
    const db = createDb(auth);
    void queryClient.query(sessionQueries.unpaidTotals(db)).catch(noop);
    // The server does not know the user's time zone, so it cannot tell which day it is.
    if (typeof window === "undefined") return;
    const today = dayRange();
    void queryClient.infiniteQuery(sessionQueries.day(db, today)).catch(noop);
    void queryClient
      .infiniteQuery(
        sessionQueries.list(db, { filter: "open", before: today.from }),
      )
      .catch(noop);
  },
  component: DashboardPage,
});

function DashboardPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        icon={LayoutDashboard}
        title="Dashboard"
        description="Here is what's on your plate."
      >
        <Link
          to="/app/sessions"
          search={{ create: true }}
          className={buttonVariants({ className: "max-md:w-full" })}
        >
          <Plus className="size-4" /> New session
        </Link>
      </PageHeader>

      <TodaySection />
      <OpenSection />
      <UnpaidSection />
      <AllDone />
    </div>
  );
}

function Section({
  title,
  count,
  action,
  children,
}: {
  title: string;
  count?: number;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h2 className="flex items-center gap-2 title-section">
          {title}
          {!!count && (
            <Chip size="sm" variant="soft" className="tabular-nums">
              {count}
            </Chip>
          )}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

const SESSION_GRID = "grid grid-cols-1 gap-4 lg:grid-cols-2";

const sectionLink =
  "flex min-h-11 shrink-0 items-center gap-1.5 text-sm font-semibold text-accent-soft-foreground";

function TodaySection() {
  const today = useInfiniteQuery(sessionQueries.day(useDb(), useToday()));
  return (
    <Section
      title="Today"
      action={
        <Link to="/app/sessions" className={sectionLink}>
          Upcoming <ArrowRight className="size-4" />
        </Link>
      }
    >
      <PagedList query={today} className={SESSION_GRID} empty={<QuietDay />}>
        {(session) => <SessionCard session={session} />}
      </PagedList>
    </Section>
  );
}

/** One line instead of an empty box: nothing today, and what comes next. */
function QuietDay() {
  const { data: [next] = [] } = useInfiniteQuery(
    sessionQueries.list(useDb(), { filter: "upcoming" }),
  );
  return (
    <p className="wrap-anywhere text-muted">
      No sessions today.
      {next && (
        <>
          {" Next: "}
          <Link
            to="/app/sessions/$sessionId"
            params={{ sessionId: next.$id }}
            className="font-semibold text-foreground underline underline-offset-4"
          >
            {next.student?.name ?? "Unknown student"},{" "}
            {formatWeekday(next.date)}, {formatTime(next.date)}
          </Link>
        </>
      )}
    </p>
  );
}

/** Few enough that the unpaid sessions below stay within reach on a phone. */
const OPEN_SHOWN = 5;

/** Open sessions before today; those of today are in the section above. */
const useOpenCount = () =>
  useQuery(
    sessionQueries.count(useDb(), "open", { before: useToday().from }),
  ).data;

function OpenSection() {
  const { from } = useToday();
  const open = useInfiniteQuery(
    sessionQueries.list(useDb(), { filter: "open", before: from }),
  );
  const count = useOpenCount();
  // No placeholder while loading: on most days there is nothing to show.
  if (!open.isLoadingError && !open.data?.length) return null;
  return (
    <Section
      title="Still open"
      count={count}
      action={
        (open.data?.length ?? 0) > OPEN_SHOWN && (
          <Link
            to="/app/sessions"
            search={{ filter: "open" }}
            className={sectionLink}
          >
            View all <ArrowRight className="size-4" />
          </Link>
        )
      }
    >
      <PagedList
        query={{
          ...open,
          data: open.data?.slice(0, OPEN_SHOWN),
          hasNextPage: false,
        }}
        className={SESSION_GRID}
        empty={null}
      >
        {(session) => <SessionCard session={session} />}
      </PagedList>
    </Section>
  );
}

const STUDENTS_SHOWN = 6;

function UnpaidSection() {
  const [showAll, setShowAll] = useState(false);
  const {
    data: totals = [],
    isPending,
    isLoadingError,
    refetch,
  } = useQuery(sessionQueries.unpaidTotals(useDb()));

  if (isPending) return <Skeleton className="h-24 rounded-3xl" />;
  if (isLoadingError)
    return (
      <Section title="Unpaid">
        <Card className="flex flex-row items-center justify-between gap-4 p-4">
          <p>Could not load the unpaid sessions.</p>
          <Button variant="secondary" size="sm" onPress={() => refetch()}>
            Try again
          </Button>
        </Card>
      </Section>
    );
  if (totals.length === 0) return null;

  return (
    <Section
      title="Unpaid"
      count={totals.reduce((sum, { sessions }) => sum + sessions, 0)}
      action={
        <Link
          to="/app/sessions"
          search={{ filter: "unpaid" }}
          className={sectionLink}
        >
          View all <ArrowRight className="size-4" />
        </Link>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(showAll ? totals : totals.slice(0, STUDENTS_SHOWN)).map((total) => (
          <UnpaidStudentCard key={total.student?.$id ?? "none"} total={total} />
        ))}
      </div>
      {!showAll && totals.length > STUDENTS_SHOWN && (
        <Button
          variant="secondary"
          className="max-sm:w-full"
          onPress={() => setShowAll(true)}
        >
          Show all {totals.length} students
        </Button>
      )}
    </Section>
  );
}

/** Closes the page on days when nothing is left to complete or to collect. */
function AllDone() {
  const count = useOpenCount();
  const { data: totals } = useQuery(sessionQueries.unpaidTotals(useDb()));
  if (count !== 0 || totals?.length !== 0) return null;
  return (
    <p className="flex items-center gap-2 text-muted">
      <CircleCheck className="size-5 shrink-0 text-success" />
      All past sessions are completed and paid.
    </p>
  );
}
