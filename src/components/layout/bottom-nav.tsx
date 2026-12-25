import { cn, Drawer } from "@heroui/react";
import { Link, useLocation } from "@tanstack/react-router";
import { Ellipsis } from "lucide-react";
import { useState } from "react";
import { Button } from "react-aria-components";

import { NAV_ITEMS } from "./nav-items";

// Each entry grows from the width of its label: equal columns would cut off longer ones on small phones.
const ENTRY =
  "flex h-full min-w-11 flex-auto flex-col items-center justify-center gap-1 rounded-xl px-0.5 text-[11px] font-medium outline-none focus-visible:inset-ring-2 focus-visible:inset-ring-focus data-focus-visible:inset-ring-2 data-focus-visible:inset-ring-focus";
const ACTIVE = "text-accent";
const INACTIVE = "text-muted";

const barItems = NAV_ITEMS.filter(({ isOnPhoneBar }) => isOnPhoneBar);
const moreItems = NAV_ITEMS.filter(({ isOnPhoneBar }) => !isOnPhoneBar);

const IconPill = ({
  icon: Icon,
  isActive,
}: {
  icon: typeof Ellipsis;
  isActive: boolean;
}) => (
  <span className={cn("rounded-full px-3 py-1", isActive && "bg-accent-soft")}>
    <Icon className="size-5" />
  </span>
);

/** Page links at the bottom of the screen, on phones only. */
export function BottomNav() {
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  // Changes on click like the links do; `useMatchRoute` would wait until the page has loaded.
  const pathname = useLocation({ select: (location) => location.pathname });
  const isMoreActive = moreItems.some(
    ({ link }) => pathname === link.to || pathname.startsWith(`${link.to}/`),
  );

  return (
    <nav
      aria-label="Main"
      // `--bottom-bar-height` in styles.css looks for this attribute.
      data-bottom-bar
      className="fixed inset-x-0 bottom-0 z-50 h-(--bottom-bar-height) border-t border-separator bg-background/90 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
    >
      <ul className="flex h-full">
        {barItems.map(({ label, icon, link }) => (
          <li key={label} className="flex flex-auto">
            <Link
              {...link}
              className={ENTRY}
              activeProps={{ className: ACTIVE }}
              inactiveProps={{ className: INACTIVE }}
            >
              {({ isActive }) => (
                <>
                  <IconPill icon={icon} isActive={isActive} />
                  {label}
                </>
              )}
            </Link>
          </li>
        ))}
        <li className="flex flex-auto">
          <Drawer isOpen={isMoreOpen} onOpenChange={setIsMoreOpen}>
            <Button
              aria-current={isMoreActive || undefined}
              className={cn(ENTRY, isMoreActive ? ACTIVE : INACTIVE)}
            >
              <IconPill icon={Ellipsis} isActive={isMoreActive} />
              More
            </Button>
            <Drawer.Backdrop>
              <Drawer.Content placement="bottom">
                <Drawer.Dialog>
                  <Drawer.Handle />
                  <Drawer.CloseTrigger />
                  <Drawer.Header>
                    <Drawer.Heading className="title-section">
                      More
                    </Drawer.Heading>
                  </Drawer.Header>
                  <Drawer.Body>
                    <ul className="flex flex-col gap-1">
                      {moreItems.map(({ label, icon: Icon, link }) => (
                        <li key={label}>
                          <Link
                            {...link}
                            onClick={() => setIsMoreOpen(false)}
                            className="flex min-h-12 items-center gap-4 rounded-xl px-3 text-base font-medium"
                            activeProps={{
                              className: "bg-accent-soft text-accent",
                            }}
                            inactiveProps={{ className: "text-foreground" }}
                          >
                            <Icon className="size-5" />
                            {label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </Drawer.Body>
                </Drawer.Dialog>
              </Drawer.Content>
            </Drawer.Backdrop>
          </Drawer>
        </li>
      </ul>
    </nav>
  );
}
