import { toast } from "@heroui/react";
import {
  infiniteQueryOptions,
  MutationCache,
  QueryCache,
  QueryClient,
  type QueryKey,
} from "@tanstack/react-query";
import { AppwriteException } from "appwrite";

import type { TableId } from "@/lib/appwrite/const";
import { PAGE_SIZE } from "@/lib/appwrite/db";

/**
 * Every query key starts with the table it reads. Rows also show up embedded in other
 * tables' queries (a session card shows the student's name), so writing to a table
 * invalidates the tables listed here as well as itself.
 */
const EMBEDDED_IN: Record<TableId, TableId[]> = {
  students: ["tutoring_sessions", "documents"],
  subjects: ["tutoring_sessions", "documents"],
  tutoring_sessions: ["documents"],
  documents: [],
  document_templates: ["documents"],
};

interface AppMutationMeta extends Record<string, unknown> {
  /** Tables the mutation writes to; their queries are refetched afterwards. */
  writes?: TableId[];
  /** Toast shown after success. */
  success?: string;
  /** Title of the toast after an error. */
  failure?: string;
  /** Set when the caller shows the error itself. */
  hideErrorToast?: boolean;
}

declare module "@tanstack/react-query" {
  interface Register {
    mutationMeta: AppMutationMeta;
    queryKey: readonly [TableId | "auth", ...unknown[]];
  }
}

const invalidateTables = (queryClient: QueryClient, tables: TableId[]) =>
  Promise.all(
    [...new Set(tables.flatMap((table) => [table, ...EMBEDDED_IN[table]]))].map(
      (table) => queryClient.invalidateQueries({ queryKey: [table] }),
    ),
  );

export const isNotFound = (error: unknown) =>
  error instanceof AppwriteException && error.code === 404;

/** A row with this id exists already. */
export const isConflict = (error: unknown) =>
  error instanceof AppwriteException && error.code === 409;

// Appwrite refused the request, so retrying cannot help; 429 (rate limit) can.
const isRejected = (error: unknown) =>
  error instanceof AppwriteException &&
  error.code >= 400 &&
  error.code < 500 &&
  error.code !== 429;

export function createQueryClient() {
  const queryClient: QueryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        // The server answers at once with the error page instead of holding the request.
        retry: (failures, error) =>
          typeof window !== "undefined" && failures < 3 && !isRejected(error),
      },
    },
    queryCache: new QueryCache({
      // A missing row ends in the not-found page.
      onError: (error) => {
        if (!isNotFound(error)) showError("Could not load data", error);
      },
    }),
    mutationCache: new MutationCache({
      onSuccess: (_data, _variables, _context, { meta }) => {
        if (meta?.success) toast.success(meta.success);
      },
      // After an error too: the write may have arrived although its response got lost.
      onSettled: async (_data, _error, _variables, _context, { meta }) => {
        if (meta?.writes) await invalidateTables(queryClient, meta.writes);
      },
      onError: (error, _variables, _context, { meta }) => {
        if (!meta?.hideErrorToast) 
          showError(meta?.failure ?? "Could not save", error);
      },
    }),
  });
  return queryClient;
}

function showError(title: string, error: Error) {
  // The toast queue is global, so on the server it would be shared between requests.
  if (typeof window === "undefined") return;
  toast.danger(title, { description: error.message });
}

/** Infinite query over a cursor-paged list; `data` is the flat list of rows. */
export function pagedQueryOptions<TRow extends { $id: string }>(
  queryKey: readonly [TableId, ...unknown[]] & QueryKey,
  loadPage: (cursor: string | null) => Promise<TRow[]>,
) {
  return infiniteQueryOptions({
    queryKey,
    queryFn: ({ pageParam }) => loadPage(pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) =>
      lastPage.length === PAGE_SIZE ? lastPage[PAGE_SIZE - 1].$id : null,
    select: ({ pages }) => pages.flat(),
  });
}
