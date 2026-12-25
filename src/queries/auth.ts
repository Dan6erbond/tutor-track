import { queryOptions } from "@tanstack/react-query";

import { getAuth } from "@/lib/appwrite/functions";

export const authQueryOptions = queryOptions({
  queryKey: ["auth"],
  queryFn: () => getAuth(),
  // Checked again on navigation, so a session ended elsewhere leads to the login page.
  staleTime: 60_000,
});
