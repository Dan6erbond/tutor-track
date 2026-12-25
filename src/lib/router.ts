import { notFound } from "@tanstack/react-router";
import { z } from "zod";

import { isNotFound } from "./query-client";

/**
 * Route `params` option backed by a Zod schema. Params that fail to parse make the
 * route not match, so a malformed URL ends in the not-found page instead of a query.
 */
export function createZodParams<
  TSchema extends z.ZodObject<Record<string, z.ZodType<unknown, string>>>,
>(schema: TSchema) {
  return {
    parse: (raw: z.input<TSchema>): z.output<TSchema> | false => {
      const result = schema.safeDecode(raw);
      return result.success ? result.data : false;
    },
    stringify: (params: z.output<TSchema>): z.input<TSchema> =>
      schema.encode(params),
  };
}

/** Awaits a detail query in a route loader; a row that does not exist (any more) shows the not-found page. */
export async function loadOrNotFound<TData>(query: Promise<TData>) {
  try {
    return await query;
  } catch (error) {
    if (isNotFound(error)) throw notFound();
    throw error;
  }
}
