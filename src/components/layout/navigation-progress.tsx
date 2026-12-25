import { ProgressBar } from "@heroui/react";
import { useRouterState } from "@tanstack/react-router";
import { useDebounceValue } from "usehooks-ts";

/** Thin bar at the top while the next page loads; until then the old page stays visible. */
export function NavigationProgress() {
  const isLoading = useRouterState({ select: (state) => state.isLoading });
  // Appears late, so fast navigations do not flicker, but disappears at once.
  const [wasLoading] = useDebounceValue(isLoading, 120);
  const isVisible = isLoading && wasLoading;

  return (
    <>
      <span role="status" className="sr-only">
        {isVisible && "Loading page"}
      </span>
      {isVisible && (
        // Hidden from screen readers, because the status above already announces it.
        <div
          aria-hidden
          className="pointer-events-none fixed inset-x-0 top-0 z-60"
        >
          <ProgressBar
            isIndeterminate
            size="sm"
            aria-label="Loading page"
            className="[--progress-bar-fill:var(--accent-text)]"
          >
            <ProgressBar.Track className="rounded-none bg-transparent">
              <ProgressBar.Fill />
            </ProgressBar.Track>
          </ProgressBar>
        </div>
      )}
    </>
  );
}
