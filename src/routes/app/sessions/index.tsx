import { Button, Tabs, ToggleButton, ToggleButtonGroup } from "@heroui/react";
import { noop, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import {
  createFileRoute,
  retainSearchParams,
  stripSearchParams,
} from "@tanstack/react-router";
import { CalendarDays, CalendarX, List, Plus } from "lucide-react";

import { SessionCalendar } from "@/components/sessions/calendar";
import { SessionCard } from "@/components/sessions/card";
import { CreateSessionForm } from "@/components/sessions/create-form";
import { EmptyCard } from "@/components/ui/empty-card";
import { FormDrawer } from "@/components/ui/form-drawer";
import { PageHeader } from "@/components/ui/page-header";
import { PagedList } from "@/components/ui/paged-list";
import { useDb } from "@/hooks/use-db";
import { createDb } from "@/lib/appwrite/db";
import {
  sessionDisplaySchema,
  type SessionFilter,
  sessionFilterSchema,
  sessionSearchSchema,
  withoutSessionForm,
} from "@/lib/schemas/session";
import { sessionQueries } from "@/queries/sessions";

// The filters that ask for action come first, so a phone shows them without scrolling.
const FILTER_LABELS: Record<SessionFilter, string> = {
  upcoming: "Upcoming",
  open: "Open",
  unpaid: "Unpaid",
  completed: "Completed",
  cancelled: "Cancelled",
  all: "All",
};

export const Route = createFileRoute("/app/sessions/")({
  validateSearch: sessionSearchSchema,
  search: {
    middlewares: [
      stripSearchParams({ display: "list", filter: "upcoming" }),
      // "Log session" in the search dialog and the like leave the list or calendar as it is.
      retainSearchParams(["display", "filter", "view", "date"]),
    ],
  },
  loaderDeps: ({ search: { display, filter } }) => ({ display, filter }),
  loader: ({ context: { auth, queryClient }, deps: { display, filter } }) => {
    // The calendar's period depends on the user's time zone, which the server does not know.
    if (display === "calendar") return;
    void queryClient
      .infiniteQuery(sessionQueries.list(createDb(auth), { filter }))
      .catch(noop);
  },
  component: SessionsPage,
});

function SessionsPage() {
  const db = useDb();
  const {
    display,
    filter,
    create,
    student,
    start,
    duration,
    view,
    date,
  } = Route.useSearch();
  const isList = display === "list";
  const navigate = Route.useNavigate();
  const sessions = useInfiniteQuery({
    ...sessionQueries.list(db, { filter }),
    enabled: isList,
  });
  const { data: count } = useQuery({
    ...sessionQueries.count(db, filter),
    enabled: isList,
  });

  const openForm = () =>
    navigate({
      search: (search) => ({ ...withoutSessionForm(search), create: true }),
    });
  // Replaces the entry, so Back does not open the form again.
  const closeForm = () =>
    navigate({ search: withoutSessionForm, replace: true });

  return (
    // At least as high as the screen, so the calendar can fill what the header leaves.
    <div className="flex min-h-[calc(100dvh-var(--app-chrome-height))] flex-col gap-8">
      <PageHeader
        icon={CalendarDays}
        title="Sessions"
        description="Track your hours and student meetings."
        // The number belongs to the filter of the list.
        count={isList ? count : undefined}
      >
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <ToggleButtonGroup
            aria-label="Show sessions as"
            selectionMode="single"
            disallowEmptySelection
            className="max-md:w-full"
            selectedKeys={[display]}
            onSelectionChange={([key]) =>
              navigate({
                search: (search) => ({
                  ...search,
                  display: sessionDisplaySchema.parse(key),
                }),
              })
            }
          >
            <ToggleButton id="list" className="max-md:flex-1">
              <List className="size-4" /> List
            </ToggleButton>
            <ToggleButton id="calendar" className="max-md:flex-1">
              <ToggleButtonGroup.Separator />
              <CalendarDays className="size-4" /> Calendar
            </ToggleButton>
          </ToggleButtonGroup>
          <Button className="max-md:w-full" onPress={openForm}>
            <Plus className="size-4" /> Log session
          </Button>
        </div>
      </PageHeader>

      {isList ? (
        <Tabs
          variant="secondary"
          selectedKey={filter}
          onSelectionChange={(key) =>
            navigate({
              search: (search) => ({
                ...search,
                filter: sessionFilterSchema.parse(key),
              }),
            })
          }
        >
          <Tabs.ListContainer>
            <Tabs.List aria-label="Filter sessions">
              {Object.entries(FILTER_LABELS).map(([id, label]) => (
                <Tabs.Tab key={id} id={id}>
                  {label}
                  <Tabs.Indicator />
                </Tabs.Tab>
              ))}
            </Tabs.List>
          </Tabs.ListContainer>
          <Tabs.Panel id={filter} className="pt-6">
            <PagedList
              query={sessions}
              className="grid grid-cols-1 gap-4 lg:grid-cols-2"
              empty={
                <EmptyCard
                  icon={CalendarX}
                  title={
                    filter === "all"
                      ? "No sessions yet"
                      : `No ${FILTER_LABELS[filter].toLowerCase()} sessions`
                  }
                />
              }
            >
              {(session) => <SessionCard session={session} />}
            </PagedList>
          </Tabs.Panel>
        </Tabs>
      ) : (
        <SessionCalendar
          view={view}
          date={date}
          onChange={(change) =>
            navigate({ search: (search) => ({ ...search, ...change }) })
          }
          onCreate={(picked) =>
            navigate({
              search: (search) => ({
                ...search,
                create: true,
                start: picked.date.toAbsoluteString(),
                duration: picked.duration,
              }),
            })
          }
        />
      )}

      <FormDrawer
        title="Log session"
        isOpen={!!create}
        onOpenChange={(isOpen) => {
          if (!isOpen) void closeForm();
        }}
      >
        <CreateSessionForm
          studentId={student}
          start={start}
          duration={duration}
          onDone={closeForm}
        />
      </FormDrawer>
    </div>
  );
}
