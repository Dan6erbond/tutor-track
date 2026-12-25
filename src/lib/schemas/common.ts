import {
  parseAbsoluteToLocal,
  type ZonedDateTime,
} from "@internationalized/date";
import { z } from "zod";

import type { TableId } from "@/lib/appwrite/const";

/** Id of a row, branded with its table so a student id cannot be passed as a session id. */
export type RowId<TTable extends TableId> = string & z.$brand<TTable>;

// Appwrite's own rule for custom ids: 36 characters, not starting with a special character.
const rowIdPattern = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/;

/** Reads and writes a plain string; only the static type carries the brand. */
export const rowIdSchema = <TTable extends TableId>(
  _table: TTable,
  message = "Invalid id",
) =>
  z.string().regex(rowIdPattern, message) as unknown as z.ZodType<
    RowId<TTable>,
    string
  >;

export const requiredText = (message: string) =>
  z.string().trim().min(1, message).max(255, "Use at most 255 characters");

/** Text input ⇄ nullable column: an empty input is stored as null. */
export const optionalTextCodec = z.codec(z.string(), z.string().nullable(), {
  decode: (text) => text.trim() || null,
  encode: (stored) => stored ?? "",
});

/** Email input ⇄ nullable email column. */
export const optionalEmailCodec = z.codec(
  z.union([z.literal(""), z.email()], "Enter a valid email address"),
  z.string().nullable(),
  { decode: (text) => text || null, encode: (stored) => stored ?? "" },
);

/** Date picker value ⇄ ISO timestamp column. */
export const zonedDateTimeCodec = z.codec(
  z.custom<ZonedDateTime>(
    (value) =>
      typeof value === "object" &&
      value !== null &&
      "toAbsoluteString" in value,
    "Enter a full date and time",
  ),
  z.iso.datetime({ offset: true }),
  {
    decode: (date) => date.toAbsoluteString(),
    encode: (iso) => parseAbsoluteToLocal(iso),
  },
);
