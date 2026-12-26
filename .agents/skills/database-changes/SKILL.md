---
name: database-changes
description: How to change TutorTrack's Appwrite tables, columns and indexes safely on the live production database. Use before adding, changing or removing a table, column, relationship, index or bucket.
---

# Database changes

The database is production, without backups. Tell the user what you want to change and why, and wait for approval.

1. Show the user the exact change: table, column or index, type, and whether existing rows are affected.
2. After approval, run one targeted command per change, for example `pnpm exec appwrite tables-db create-datetime-column` or `create-index`. Check the options with `--help`. Never use `appwrite push`.
3. Wait until Appwrite reports the column or index as `available`; an index on a column that is still being created fails.
4. Run `pnpm appwrite:types`, then `pnpm typecheck`. Never edit `appwrite.config.json` or `types.ts` by hand.
5. Commit both files and merge them soon: until they are on `master`, the workflow "Appwrite definitions" fails for every other pull request.

## Rules

- Add new columns as optional, because existing rows have no value for them.
- Changing the type of a column empties it. Add a new column, copy the values, switch the code, and only then remove the old one with separate approval.
- Archive rows by setting `archivedAt` instead of deleting them; sessions and documents refer to them.
- Every list filters by `userId`, so an index starts with `userId`, then the filtered columns, then the sorted one.
- Keep relationships as they are. Appwrite's bulk operations do not work on tables that have them.
