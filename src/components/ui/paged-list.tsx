import { Button, Skeleton, Spinner } from "@heroui/react";
import type { UseInfiniteQueryResult } from "@tanstack/react-query";
import { CircleAlert } from "lucide-react";
import { Fragment, type ReactNode, useEffect } from "react";
import { useIntersectionObserver } from "usehooks-ts";

import { EmptyCard } from "./empty-card";

interface PagedListProps<TRow extends { $id: string }> {
  /** Result of `useInfiniteQuery` with one of the paged `list` options. */
  query: Pick<
    UseInfiniteQueryResult<TRow[]>,
    | "data"
    | "isPending"
    | "isLoadingError"
    | "refetch"
    | "hasNextPage"
    | "isFetchingNextPage"
    | "isFetchNextPageError"
    | "fetchNextPage"
  >;
  /** Grid classes of the list. */
  className?: string;
  empty: ReactNode;
  children: (row: TRow) => ReactNode;
}

/** Rows of a paged query with loading, error, empty and load-more-on-scroll states. */
export function PagedList<TRow extends { $id: string }>({
  query: {
    data: rows = [],
    isPending,
    isLoadingError,
    refetch,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    fetchNextPage,
  },
  className = "grid gap-4",
  empty,
  children,
}: PagedListProps<TRow>) {
  const { ref, isIntersecting } = useIntersectionObserver({
    rootMargin: "250px",
  });

  // Runs again after each page, so a page too short to scroll keeps loading.
  useEffect(() => {
    if (
      isIntersecting &&
      hasNextPage &&
      !isFetchingNextPage &&
      !isFetchNextPageError
    )
      void fetchNextPage();
  }, [
    isIntersecting,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    fetchNextPage,
  ]);

  if (isPending)
    return (
      <div className={className}>
        {["first", "second", "third"].map((key) => (
          <Skeleton key={key} className="h-24 rounded-3xl" />
        ))}
      </div>
    );

  // Never the empty state: it would look as if the data were gone.
  if (isLoadingError)
    return (
      <EmptyCard
        icon={CircleAlert}
        title="Could not load the list"
        description="Your data is safe. Check your connection and try again."
      >
        <Button variant="secondary" onPress={() => refetch()}>
          Try again
        </Button>
      </EmptyCard>
    );

  if (rows.length === 0) return empty;

  return (
    <>
      <div className={className}>
        {rows.map((row) => (
          <Fragment key={row.$id}>{children(row)}</Fragment>
        ))}
      </div>
      {hasNextPage && (
        <div ref={ref} className="flex justify-center py-8">
          {isFetchNextPageError && !isFetchingNextPage ? (
            <Button variant="secondary" onPress={() => fetchNextPage()}>
              Load more
            </Button>
          ) : (
            <Spinner color="accent" />
          )}
        </div>
      )}
    </>
  );
}
