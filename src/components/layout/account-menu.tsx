import { Avatar, Dropdown, Header, Label, Separator } from "@heroui/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouteContext, useRouter } from "@tanstack/react-router";
import { LogOut, Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import type { KeyboardEvent } from "react";

import { initials } from "@/lib/format";
import { authMutations } from "@/mutations/auth";

const THEMES = [
  { id: "system", label: "System", icon: Monitor },
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
];

/** The menu only knows up and down; the themes sit side by side, so left and right work there too. */
function moveBetweenThemes(event: KeyboardEvent<HTMLElement>) {
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  const current = (event.target as Element).closest("[role=menuitemradio]");
  const next =
    event.key === "ArrowLeft"
      ? current?.previousElementSibling
      : current?.nextElementSibling;
  if (next instanceof HTMLElement && next.role === "menuitemradio")
    next.focus();
}

export function AccountMenu() {
  const user = useRouteContext({
    from: "/app",
    select: ({ auth }) => auth.user,
  });
  const { theme = "system", setTheme } = useTheme();
  const signOut = useMutation(
    authMutations.signOut(useQueryClient(), useRouter()),
  );

  return (
    <Dropdown>
      <Dropdown.Trigger
        aria-label="Account menu"
        className="flex size-11 items-center justify-center rounded-full"
      >
        <Avatar size="sm">
          <Avatar.Fallback className="bg-accent text-xs font-semibold text-accent-foreground">
            {initials(user.name, 2)}
          </Avatar.Fallback>
        </Avatar>
      </Dropdown.Trigger>
      <Dropdown.Popover placement="bottom end" className="w-64">
        <div className="px-4 py-3">
          <p className="truncate text-sm font-semibold">{user.name}</p>
          <p className="truncate text-xs text-muted">{user.email}</p>
        </div>
        <Separator />
        <div className="flex min-h-0 flex-col" onKeyDown={moveBetweenThemes}>
          <Dropdown.Menu>
            {/* Radio items of the menu instead of a ToggleButtonGroup, which the menu's keyboard control would skip. */}
            <Dropdown.Section
              selectionMode="single"
              disallowEmptySelection
              shouldCloseOnSelect={false}
              selectedKeys={[theme]}
              onSelectionChange={(keys) => {
                const [key] = keys;
                if (key) setTheme(String(key));
              }}
              className="grid grid-cols-3 gap-1"
            >
              <Header className="col-span-full">Theme</Header>
              {THEMES.map(({ id, label, icon: Icon }) => (
                <Dropdown.Item
                  key={id}
                  id={id}
                  textValue={label}
                  className="min-w-0 flex-col justify-center gap-1 rounded-xl bg-default/60 px-1 py-2 text-xs font-medium ring-inset ring-offset-0 data-selected:bg-accent-soft data-selected:text-accent-soft-foreground"
                >
                  <Icon className="size-4" />
                  {label}
                </Dropdown.Item>
              ))}
            </Dropdown.Section>
            <Separator />
            <Dropdown.Item
              id="logout"
              textValue="Log out"
              variant="danger"
              onAction={() => signOut.mutate()}
            >
              <LogOut className="size-4 text-danger" />
              <Label>Log out</Label>
            </Dropdown.Item>
          </Dropdown.Menu>
        </div>
      </Dropdown.Popover>
    </Dropdown>
  );
}
