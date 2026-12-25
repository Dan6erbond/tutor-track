import {
  Description,
  FieldError,
  type Key,
  Label,
  ListBox,
  Select,
  Spinner,
} from "@heroui/react";
import {
  type DefaultError,
  type UseInfiniteQueryOptions,
  useInfiniteQuery,
  useQueries,
  type UseQueryOptions,
} from "@tanstack/react-query";
import { type ReactNode, useState } from "react";
import { Collection, ListBoxLoadMoreItem } from "react-aria-components";

import type { TableId } from "@/lib/appwrite/const";

type RowKey = readonly [TableId, ...unknown[]];

export interface RowSelectProps<
  TRow extends { $id: string },
  TSelectedKey extends RowKey,
> {
  label: string;
  description?: string;
  className?: string;
  placeholder?: string;
  error?: string;
  isDisabled?: boolean;
  /** Paged options, loaded further as the list scrolls. */
  options: UseInfiniteQueryOptions<
    TRow[],
    DefaultError,
    TRow[],
    RowKey,
    string | null
  >;
  /** Loads a selected row that is not among the loaded pages, so it still has a label. */
  selectedOptions: (id: string) => UseQueryOptions<TRow, DefaultError, TRow, TSelectedKey>;
  /** Plain text of a row, for typing to select and screen readers. */
  getText: (row: TRow) => string;
  renderOption: (row: TRow) => ReactNode;
  renderSelected: (rows: TRow[]) => ReactNode;
  value: string[];
  onChange: (ids: string[]) => void;
  selectionMode?: "single" | "multiple";
}

/** Select over rows of a table, shared by every student, subject, session and template picker. */
export function RowSelect<
  TRow extends { $id: string },
  TSelectedKey extends RowKey,
>({
  label,
  description,
  className,
  placeholder = "Select…",
  error,
  isDisabled,
  options,
  selectedOptions,
  getText,
  renderOption,
  renderSelected,
  value,
  onChange,
  selectionMode = "single",
}: RowSelectProps<TRow, TSelectedKey>) {
  const {
    data: loaded = [],
    isPending,
    isLoadingError,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery(options);

  // The first selection stays on offer, even an archived row that no list returns.
  const [initialIds] = useState(value);
  const missingIds = isPending
    ? []
    : [...new Set([...initialIds, ...value])].filter(
        (id) => !loaded.some((row) => row.$id === id),
      );
  const missing = useQueries({
    queries: missingIds.map(selectedOptions),
    combine: (results) =>
      results.flatMap(({ data }) => (data ? [data as TRow] : [])),
  });
  const rows = [...missing, ...loaded];
  const selected = rows.filter((row) => value.includes(row.$id));

  return (
    <Select
      className={className}
      variant="secondary"
      placeholder={placeholder}
      selectionMode={selectionMode}
      value={selectionMode === "multiple" ? value : (value[0] ?? null)}
      onChange={(keys: Key | Key[] | null) =>
        onChange((Array.isArray(keys) ? keys : keys ? [keys] : []).map(String))
      }
      onOpenChange={(isOpen) => {
        if (isOpen && isLoadingError) void refetch();
      }}
      isInvalid={!!error}
      isDisabled={isDisabled}
      validationBehavior="aria"
    >
      <Label>{label}</Label>
      <Select.Trigger>
        <Select.Value>
          {({ defaultChildren }) =>
            selected.length > 0 ? renderSelected(selected) : defaultChildren
          }
        </Select.Value>
        <Select.Indicator />
      </Select.Trigger>
      {description && <Description>{description}</Description>}
      <FieldError>{error}</FieldError>
      <Select.Popover>
        <ListBox
          aria-label={label}
          className="max-h-75 overflow-y-auto"
          renderEmptyState={() => (
            <p className="p-4 text-center text-sm text-muted">
              {isPending
                ? "Loading…"
                : isLoadingError
                  ? "Could not load the list. Open it again to retry."
                  : "Nothing to select yet"}
            </p>
          )}
        >
          <Collection items={rows}>
            {(row) => (
              <ListBox.Item id={row.$id} textValue={getText(row)}>
                {renderOption(row)}
                <ListBox.ItemIndicator />
              </ListBox.Item>
            )}
          </Collection>
          <ListBoxLoadMoreItem
            isLoading={isFetchingNextPage}
            onLoadMore={() => {
              if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
            }}
          >
            <div className="flex justify-center py-2">
              <Spinner size="sm" color="accent" />
            </div>
          </ListBoxLoadMoreItem>
        </ListBox>
      </Select.Popover>
    </Select>
  );
}
