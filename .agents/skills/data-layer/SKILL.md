---
name: data-layer
description: How TutorTrack reads and writes Appwrite rows through its db client, TanStack Query option factories, cursor pagination and cache invalidation. Use when adding or changing a query, mutation, list, count, relationship or file upload.
---

# Data layer

A component never calls the Appwrite SDK. The path is always: component → option factory in `src/queries` or `src/mutations` → `Db` from `src/lib/appwrite/db.ts` → Appwrite.

`createDb(auth)` limits every list and count to the signed-in user's rows, and sets `userId` and the row permissions on create. Components get it from `useDb()`, loaders from `createDb(context.auth)`.

## Queries

```ts
export const studentQueries = {
  list: (db: Db, search = "") =>
    pagedQueryOptions<Student>(
      ["students", "list", db.userId, { search }],
      (cursor) => db.page("students", [Query.isNull("archivedAt"), Query.orderAsc("name")], cursor),
    ),
};
```

- **Key**: the table id first, then `list`, `count` or `detail`, then the user id and the parameters. TypeScript rejects a key that does not start with a table id. Invalidation depends on this.
- **Lists** use `pagedQueryOptions` with `db.page`, and `PagedList` renders them and loads more on scroll. Never use a plain `listRows`: Appwrite silently returns only 25 rows.
- **Counts** use `db.count`, which counts in the database. Never load rows to count them.
- **Relationships** are only loaded when selected: `Query.select(["*", "student.*"])`. The generated types claim they are always present; `src/lib/appwrite/rows.ts` has the real types, where a related row is `null` after it was deleted.
- **Search** uses `Query.contains`, because full-text search needs an index and at least three characters.
- **A new filter or sort order** on a list needs a matching index, see the `database-changes` skill.
- Database joins need a flat result with one key per column. Use them for reports or for sorting by a related column, not to load a row with its relations.

## Mutations

```ts
archive: (db: Db, id: RowId<"students">) =>
  mutationOptions({
    mutationFn: () => db.update("students", id, { archivedAt: new Date().toISOString() }),
    meta: { writes: ["students"], success: "Student archived" },
  }),
```

- `meta.writes` names the tables the mutation changes. Afterwards, also after an error, the query client refetches them and every table that shows their rows (`EMBEDDED_IN` in `src/lib/query-client.ts`). Do not call `invalidateQueries` or `setQueryData` in components.
- `meta.success` shows a message after success. Errors always show one (`meta.failure` sets its title), unless `hideErrorToast` is set because the caller shows it.
- `mutateAsync` resolves after the refetch started by `writes`, so a drawer that closes afterwards shows the new data.
- A form that stays open after creating a row takes its id from `newRowId()` first, so saving again cannot create a copy. Example: `templateMutations.save`.
- When a mutation replaces a file, upload the new one and store its id before deleting the old one.

## A new table

Add its id to `src/lib/appwrite/const.ts`, its row type and `RowInput` entry to `rows.ts`, and its `EMBEDDED_IN` entry. TypeScript reports the places that are missing.
