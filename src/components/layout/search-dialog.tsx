import {
  Button,
  Header,
  Kbd,
  ListBox,
  Modal,
  SearchField,
  Spinner,
} from "@heroui/react";
import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import {
  CalendarDays,
  FilePlus,
  GraduationCap,
  type LucideIcon,
  Plus,
  Search,
} from "lucide-react";
import { useState } from "react";
import { Autocomplete, useFilter } from "react-aria-components";
import { useDebounceValue, useEventListener } from "usehooks-ts";

import { useDb } from "@/hooks/use-db";
import type { Session } from "@/lib/appwrite/rows";
import { formatTime, formatWeekday } from "@/lib/format";
import { ariaShortcut, isShortcut, shortcutLabel } from "@/lib/shortcut";
import { sessionQueries } from "@/queries/sessions";
import { studentQueries } from "@/queries/students";

import { NAV_ITEMS } from "./nav-items";

const MAX_PER_GROUP = 5;

/** Search button of the top bar with its dialog, which Ctrl+K (Cmd+K on a Mac) opens too. */
export function SearchDialog() {
  const [isOpen, setIsOpen] = useState(false);

  useEventListener("keydown", (event) => {
    if (!isShortcut(event, "k")) return;
    // Also when nothing opens: the browser would jump to its address bar.
    event.preventDefault();
    if (event.repeat) return;
    // Not on top of another dialog: leaving the page from there would lose what was typed.
    if (isOpen || !document.querySelector("[role=dialog], [role=alertdialog]"))
      setIsOpen(!isOpen);
  });

  return (
    <Modal isOpen={isOpen} onOpenChange={setIsOpen}>
      <Button
        variant="tertiary"
        aria-label="Search"
        aria-keyshortcuts={ariaShortcut("K")}
        className="size-11 px-0 text-muted md:not-pointer-coarse:size-9 xl:not-pointer-coarse:w-auto xl:not-pointer-coarse:px-3"
      >
        <Search className="size-4" />
        <span className="hidden xl:not-pointer-coarse:inline">Search</span>
        <Kbd variant="light" className="hidden xl:not-pointer-coarse:inline-flex">
          {shortcutLabel("K")}
        </Kbd>
      </Button>
      <Modal.Backdrop>
        <Modal.Container placement="top" size="lg">
          <Modal.Dialog aria-label="Search" className="gap-2 p-3">
            <SearchPanel onDone={() => setIsOpen(false)} />
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}

interface Result {
  id: string;
  icon: LucideIcon;
  label: string;
  detail?: string;
  open: () => unknown;
}

/** Mounted only while the dialog is open, so every search starts empty. */
function SearchPanel({ onDone }: { onDone: () => void }) {
  const db = useDb();
  const navigate = useNavigate();
  const { contains } = useFilter({ sensitivity: "base" });
  const [text, setText] = useState("");
  const term = text.trim();
  const [debouncedTerm] = useDebounceValue(term, 250);

  const students = useInfiniteQuery({
    ...studentQueries.list(db, debouncedTerm),
    enabled: debouncedTerm !== "",
    placeholderData: keepPreviousData,
  });
  const upcoming = useInfiniteQuery(
    sessionQueries.list(db, { filter: "upcoming" }),
  );
  const open = useInfiniteQuery(sessionQueries.list(db, { filter: "open" }));
  const completed = useInfiniteQuery(
    sessionQueries.list(db, { filter: "completed" }),
  );

  const matches = (...values: (string | null | undefined)[]) =>
    values.some((value) => value && contains(value, term));

  const sessionResults = (sessions: Session[]): Result[] =>
    sessions
      .filter(
        ({ student, subject }) =>
          !term || matches(student?.name, subject?.name),
      )
      .slice(0, term ? MAX_PER_GROUP : 3)
      .map((session) => ({
        id: session.$id,
        icon: CalendarDays,
        label: session.student?.name ?? "Unknown student",
        detail: [
          session.subject?.name,
          formatWeekday(session.date),
          formatTime(session.date),
        ]
          .filter(Boolean)
          .join(" · "),
        open: () =>
          navigate({
            to: "/app/sessions/$sessionId",
            params: { sessionId: session.$id },
          }),
      }));

  const actions: Result[] = [
    {
      id: "log-session",
      icon: Plus,
      label: "Log session",
      open: () => navigate({ to: "/app/sessions", search: { create: true } }),
    },
    {
      id: "new-confirmation",
      icon: FilePlus,
      label: "New payment confirmation",
      open: () =>
        navigate({ to: "/app/documents", search: { create: true } }),
    },
    {
      id: "new-income-listing",
      icon: FilePlus,
      label: "New income listing",
      open: () => navigate({ to: "/app/documents/income" }),
    },
  ];

  const pages = NAV_ITEMS.map(
    ({ label, icon, link }): Result => ({
      id: link.to,
      icon,
      label,
      open: () => navigate({ to: link.to }),
    }),
  );

  const groups = [
    {
      title: "Students",
      // Filtered again, because rows of the previous term stay until the new ones arrive.
      results: (term ? (students.data ?? []) : [])
        .filter(({ name, email }) => matches(name, email))
        .slice(0, MAX_PER_GROUP)
        .map(
          (student): Result => ({
            id: student.$id,
            icon: GraduationCap,
            label: student.name,
            detail: student.email ?? undefined,
            open: () =>
              navigate({
                to: "/app/students/$studentId",
                params: { studentId: student.$id },
              }),
          }),
        ),
    },
    {
      title: "Quick actions",
      results: actions.filter(({ label }) => matches(label) || !term),
    },
    {
      title: "Upcoming sessions",
      results: sessionResults(upcoming.data ?? []),
    },
    {
      title: "Recent sessions",
      results: sessionResults(
        [...(open.data ?? []), ...(completed.data ?? [])].sort(
          (a, b) => Date.parse(b.date) - Date.parse(a.date),
        ),
      ),
    },
    {
      title: "Pages",
      results: pages.filter(({ label }) => matches(label) || !term),
    },
  ].filter(({ results }) => results.length > 0);

  const isSearching =
    term !== "" && (term !== debouncedTerm || students.isFetching);

  return (
    <Autocomplete inputValue={text} onInputChange={setText}>
      <SearchField
        aria-label="Search pages, students and sessions"
        variant="secondary"
        autoFocus
      >
        <SearchField.Group className="h-11">
          <SearchField.SearchIcon />
          <SearchField.Input placeholder="Search students, sessions, pages…" />
          {isSearching && <Spinner size="sm" color="accent" className="me-2" />}
          <SearchField.ClearButton />
        </SearchField.Group>
      </SearchField>
      <ListBox
        aria-label="Search results"
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
        onAction={(key) => {
          onDone();
          void groups
            .flatMap(({ results }) => results)
            .find(({ id }) => id === key)
            ?.open();
        }}
        renderEmptyState={() => (
          <p className="p-6 text-center text-sm text-muted">
            {isSearching
              ? "Searching…"
              : students.isError
                ? "Could not search the students. Try again."
                : "Nothing found"}
          </p>
        )}
      >
        {groups.map(({ title, results }) => (
          <ListBox.Section key={title} id={title}>
            <Header>{title}</Header>
            {results.map(({ id, icon: Icon, label, detail }) => (
              <ListBox.Item
                key={id}
                id={id}
                textValue={label}
                className="min-h-11 data-focused:bg-default"
              >
                <Icon className="size-4 text-muted" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">
                    {label}
                  </span>
                  {detail && (
                    <span className="block truncate text-xs text-muted">
                      {detail}
                    </span>
                  )}
                </span>
              </ListBox.Item>
            ))}
          </ListBox.Section>
        ))}
      </ListBox>
    </Autocomplete>
  );
}
