import { ID, type Models, Permission, Query, Role } from "appwrite";

import type { RowId } from "@/lib/schemas/common";

import { bucketId, databaseId, type TableId } from "./const";
import type { Auth } from "./functions";
import { createClient } from "./index";
import type { RowInput } from "./rows";

export const PAGE_SIZE = 25;

/** Id for a row that is created later. Creating it twice then fails instead of adding a copy. */
export const newRowId = <TTable extends TableId>() =>
  ID.unique() as RowId<TTable>;

/**
 * The user's own rows: lists and counts are limited to `userId`, and creating a row sets it
 * together with the row permissions. Reading or changing a single row relies on those
 * permissions alone. Queries and mutations go through this, not the raw SDK.
 */
export function createDb({ session, user }: Auth) {
  const { tables, storage } = createClient(session);
  const userId = user.$id;
  const owned = (queries: string[]) => [
    Query.equal("userId", userId),
    ...queries,
  ];
  const permissions = [
    Permission.read(Role.user(userId)),
    Permission.update(Role.user(userId)),
    Permission.delete(Role.user(userId)),
  ];

  return {
    userId,

    /** One page of rows after `cursor` (the id of the last row already loaded). */
    async page<TRow extends { $id: string }>(
      tableId: TableId,
      queries: string[],
      cursor: string | null,
    ) {
      const { rows } = await tables.listRows<Models.Row & TRow>({
        databaseId,
        tableId,
        // Counting is a separate query, see `count`.
        total: false,
        queries: owned([
          ...queries,
          Query.limit(PAGE_SIZE),
          ...(cursor ? [Query.cursorAfter(cursor)] : []),
        ]),
      });
      return rows as TRow[];
    },

    async count(tableId: TableId, queries: string[] = []) {
      const { rows } = await tables.listRows<Models.Row & { count: number }>({
        databaseId,
        tableId,
        queries: owned([...queries, Query.count("*", "count")]),
      });
      return rows[0]?.count ?? 0;
    },

    async get<TRow>(tableId: TableId, rowId: string, select: string[] = ["*"]) {
      const row = await tables.getRow({
        databaseId,
        tableId,
        rowId,
        queries: [Query.select(select)],
      });
      return row as unknown as TRow;
    },

    async create<TTable extends TableId>(
      tableId: TTable,
      data: RowInput[TTable],
      rowId = newRowId<TTable>(),
    ) {
      const row = await tables.createRow({
        databaseId,
        tableId,
        rowId,
        data: { ...data, userId },
        permissions,
      });
      return row.$id as RowId<TTable>;
    },

    async update<TTable extends TableId>(
      tableId: TTable,
      rowId: RowId<TTable>,
      data: Partial<RowInput[TTable]>,
    ) {
      await tables.updateRow({ databaseId, tableId, rowId, data });
    },

    async uploadFile(file: File) {
      const { $id } = await storage.createFile({
        bucketId,
        fileId: ID.unique(),
        file,
        permissions,
      });
      return $id;
    },

    async deleteFile(fileId: string) {
      await storage.deleteFile({ bucketId, fileId });
    },
  };
}

export type Db = ReturnType<typeof createDb>;
