import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

import { AppNav } from "@/components/layout/app-nav";
import { BottomNav } from "@/components/layout/bottom-nav";
import { RoutePending } from "@/components/ui/route-states";

export const Route = createFileRoute("/app")({
  // Loaders run on the server, components only in the browser: dates need the user's
  // time zone and PDFMe needs the DOM.
  ssr: "data-only",
  beforeLoad: ({ context: { auth } }) => {
    if (!auth) throw redirect({ to: "/login" });
    return { auth };
  },
  // Stands in for the app in the server's HTML. The infinite delay keeps it away from navigations.
  pendingComponent: RoutePending,
  pendingMs: Number.POSITIVE_INFINITY,
  component: AppLayout,
});

function AppLayout() {
  return (
    <div className="flex min-h-dvh flex-col pb-(--bottom-bar-height)">
      <AppNav />
      <main className="container mx-auto flex-1 px-4 py-(--page-padding) sm:px-6 lg:px-8">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  );
}
