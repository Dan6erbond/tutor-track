import { buttonVariants } from "@heroui/styles";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarX, ChevronLeft } from "lucide-react";

import { IncomeForm } from "@/components/documents/income-form";
import { EmptyCard } from "@/components/ui/empty-card";
import { useDb } from "@/hooks/use-db";
import { createDb } from "@/lib/appwrite/db";
import { parsePeriod, swissToday, yearPeriod } from "@/lib/period";
import { periodSearchSchema } from "@/lib/schemas/document";
import { paidSessionQueries } from "@/queries/paid-sessions";

export const Route = createFileRoute("/app/documents/income")({
  validateSearch: periodSearchSchema,
  loader: async ({ context: { auth, queryClient } }) => {
    await queryClient.query(paidSessionQueries.years(createDb(auth)));
  },
  component: NewIncomeListingPage,
});

function NewIncomeListingPage() {
  const { from, to } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: years } = useSuspenseQuery(paidSessionQueries.years(useDb()));

  // A tax return is about the previous year; without payments then, the newest year helps more.
  const previous = swissToday().year - 1;
  const defaultYear =
    years.find(({ year }) => year === previous)?.year ?? years[0]?.year;
  const period =
    parsePeriod(from, to) ?? yearPeriod(defaultYear ?? previous);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex items-start gap-2">
        <Link
          to="/app/documents"
          aria-label="Back to documents"
          className={buttonVariants({
            variant: "ghost",
            isIconOnly: true,
            className: "size-11 shrink-0",
          })}
        >
          <ChevronLeft className="size-5" />
        </Link>
        <div className="min-w-0 space-y-1 pt-1">
          <h1 className="title-page">New income listing</h1>
          <p className="text-muted">
            For your tax return: the payments of all students by the day you
            received them.
          </p>
        </div>
      </header>

      {years.length === 0 ? (
        <EmptyCard
          icon={CalendarX}
          title="No payments yet"
          description="Mark a session as paid, then it can be listed here."
        />
      ) : (
        <IncomeForm
          years={years}
          period={period}
          onPeriodChange={({ start, end }) =>
            navigate({
              search: { from: start.toString(), to: end.toString() },
              replace: true,
              resetScroll: false,
            })
          }
          onCreated={(documentId) =>
            navigate({
              to: "/app/documents/$documentId",
              params: { documentId },
            })
          }
        />
      )}
    </div>
  );
}
