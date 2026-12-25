import { useRouteContext } from "@tanstack/react-router";
import { useMemo } from "react";

import { createDb } from "@/lib/appwrite/db";

/** Data client of the signed-in user, for components below `/app`. */
export function useDb() {
  const auth = useRouteContext({ from: "/app", select: ({ auth }) => auth });
  return useMemo(() => createDb(auth), [auth]);
}
