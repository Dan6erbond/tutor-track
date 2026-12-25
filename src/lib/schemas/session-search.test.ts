import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { Route as SessionsRoute } from "@/routes/app/sessions/index";

import { type SessionSearch, sessionSearchSchema, withoutSessionForm } from "./session";

describe("sessionSearchSchema", () => {
  it("opens the list of upcoming sessions without parameters", () => {
    expect(sessionSearchSchema.parse({})).toEqual({ display: "list", filter: "upcoming" });
  });

  it("drops broken values one by one and keeps the others", () => {
    const search = sessionSearchSchema.parse({
      display: "calendar",
      filter: "x",
      view: "year",
      date: "2026-02-30",
      create: true,
      student: "_x",
      start: "tomorrow",
      duration: -5,
    });
    expect(JSON.parse(JSON.stringify(search))).toEqual({
      display: "calendar",
      filter: "upcoming",
      create: true,
    });
  });

  it("closes the form without leaving the calendar", () => {
    const search = sessionSearchSchema.parse({
      display: "calendar",
      filter: "open",
      view: "week",
      date: "2026-01-06",
      create: true,
      student: "s1",
      start: "2026-01-06T14:00:00.000Z",
      duration: 45,
    });
    expect(JSON.parse(JSON.stringify(withoutSessionForm(search)))).toEqual({
      display: "calendar",
      filter: "open",
      view: "week",
      date: "2026-01-06",
    });
  });
});

describe("links to the page", () => {
  /** Address a navigation leads to, with the search options of the real page. */
  const follow = async (
    from: string,
    search: object | ((search: SessionSearch) => object),
  ) => {
    const root = createRootRoute();
    const { validateSearch, search: options } = SessionsRoute.options;
    const page = createRoute({
      getParentRoute: () => root,
      path: "/sessions",
      validateSearch,
      search: options,
    } as never);
    const router = createRouter({
      routeTree: root.addChildren([page]),
      history: createMemoryHistory({ initialEntries: [from] }),
    });
    await router.load();
    return router.buildLocation({ to: "/sessions", search } as never).href;
  };
  const calendar = "/sessions?display=calendar&view=month&date=2026-01-06";

  it("keeps the calendar and its period when the form is opened from elsewhere", async () => {
    const href = await follow(calendar, { create: true });
    for (const part of ["display=calendar", "view=month", "date=2026-01-06", "create=true"])
      expect(href).toContain(part);
  });

  it("switches back to the list and remembers the period", async () => {
    const href = await follow(calendar, (search) => ({ ...search, display: "list" }));
    expect(href).not.toContain("display");
    expect(href).toContain("view=month");
  });

  it("returns to today", async () => {
    const href = await follow(calendar, (search) => ({ ...search, date: undefined }));
    expect(href).toContain("display=calendar");
    expect(href).not.toContain("date");
  });
});
