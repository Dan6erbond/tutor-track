import { createRouter } from "@tanstack/react-router";
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query";

import { NotFound, RouteError } from "@/components/ui/route-states";
import { createQueryClient } from "@/lib/query-client";

import { routeTree } from "./routeTree.gen";

export function getRouter() {
  // One client per router: on the server a shared one would leak rows between users.
  const queryClient = createQueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreload: "intent",
    defaultPreloadStaleTime: 0,
    defaultErrorComponent: RouteError,
    defaultNotFoundComponent: NotFound,
    // No pending component: the old page stays until the new one is ready, see NavigationProgress.
  });

  setupRouterSsrQueryIntegration({ router, queryClient });

  return router;
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
