import { Tooltip } from "@heroui/react";
import { Link } from "@tanstack/react-router";
import { BookOpen } from "lucide-react";
import { Focusable } from "react-aria-components";

import { AccountMenu } from "./account-menu";
import { NAV_ITEMS } from "./nav-items";
import { SearchDialog } from "./search-dialog";

/** Top bar. Its page links shrink to icons on tablets; phones have the bottom bar instead. */
export function AppNav() {
  return (
    <header className="sticky top-0 z-50 border-b border-separator bg-background/80 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
      {/* The border belongs to the 4rem that `--top-bar-height` promises. */}
      <div className="container mx-auto flex h-[calc(4rem-1px)] items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-4 xl:gap-8">
          <Link
            to="/app"
            activeOptions={{ exact: true }}
            className="flex min-h-11 items-center gap-2.5"
          >
            <span className="flex size-9 items-center justify-center rounded-xl bg-accent text-accent-foreground">
              <BookOpen className="size-5" />
            </span>
            <span className="text-xl font-semibold tracking-tight">
              Tutor<span className="text-accent">Track</span>
            </span>
          </Link>
          <nav aria-label="Main" className="hidden md:block">
            <ul className="flex items-center gap-1">
              {NAV_ITEMS.map(({ label, icon: Icon, link }) => (
                <li key={label}>
                  <Tooltip>
                    <Focusable>
                      <Link
                        {...link}
                        className="flex h-11 min-w-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-medium transition-colors lg:h-9 lg:pointer-coarse:h-11"
                        inactiveProps={{
                          className: "text-muted hover:text-foreground",
                        }}
                        activeProps={{
                          className: "bg-accent-soft text-accent",
                        }}
                      >
                        <Icon className="size-5 lg:hidden xl:block xl:size-4" />
                        <span className="sr-only lg:not-sr-only">{label}</span>
                      </Link>
                    </Focusable>
                    <Tooltip.Content placement="bottom" className="lg:hidden">
                      {label}
                    </Tooltip.Content>
                  </Tooltip>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="flex items-center gap-1 md:gap-2">
          <SearchDialog />
          <AccountMenu />
        </div>
      </div>
    </header>
  );
}
