import { Toast } from "@heroui/react";
import type { QueryClient } from "@tanstack/react-query";
import { TanStackDevtools } from "@tanstack/react-devtools";
import {
  ClientOnly,
  createRootRouteWithContext,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import { ThemeProvider } from "next-themes";
import type { ReactNode } from "react";

import { NavigationProgress } from "@/components/layout/navigation-progress";
import { authQueryOptions } from "@/queries/auth";

import appCss from "../styles.css?url";

export const Route = createRootRouteWithContext<{
  queryClient: QueryClient;
}>()({
  beforeLoad: async ({ context }) => ({
    auth: await context.queryClient.query(authQueryOptions),
  }),
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      {
        name: "viewport",
        // The page reaches below notches (styles.css adds the safe areas), and the keyboard
        // covers the bottom bar instead of pushing it up.
        content:
          "width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-visual",
      },
      { title: "TutorTrack" },
    ],
    links: [{ rel: "stylesheet", href: appCss }],
  }),
  shellComponent: RootDocument,
});

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body className="bg-background pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)] text-foreground antialiased">
        {/* Its inline script sets the theme class before anything is painted. */}
        <ThemeProvider
          attribute="class"
          // Not the default "theme", which other projects on localhost use as well.
          storageKey="tutor-track-theme"
          disableTransitionOnChange
        >
          <ClientOnly>
            <NavigationProgress />
          </ClientOnly>
          {children}
          <Toast.Provider placement="bottom end" />
        </ThemeProvider>
        <TanStackDevtools
          config={{ position: "middle-right" }}
          plugins={[
            { name: "TanStack Router", render: <TanStackRouterDevtoolsPanel /> },
          ]}
        />
        <Scripts />
      </body>
    </html>
  );
}
