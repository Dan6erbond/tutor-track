import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { Route as SessionRoute } from "@/routes/app/sessions/$sessionId";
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

describe("links to the sessions and back", () => {
  /** Address a navigation leads to, with the search options of the real pages. */
  const follow = async (
    from: string,
    search?: object | ((search: SessionSearch) => object),
    to = "/sessions",
  ) => {
    const root = createRootRoute();
    const pages = [
      { path: "/", options: { validateSearch: undefined, search: undefined } },
      { path: "/sessions", options: SessionsRoute.options },
      { path: "/sessions/s1", options: SessionRoute.options },
    ].map(({ path, options }) =>
      createRoute({
        getParentRoute: () => root,
        path,
        validateSearch: options.validateSearch,
        search: options.search,
      } as never),
    );
    const router = createRouter({
      routeTree: root.addChildren(pages),
      history: createMemoryHistory({ initialEntries: [from] }),
    });
    await router.load();
    return router.buildLocation({ to, search } as never).href;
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

  it("returns from a session to the same calendar", async () => {
    const session = await follow(calendar, undefined, "/sessions/s1");
    expect(session).toMatch(/^\/sessions\/s1\?/);
    expect(await follow(session)).toBe(calendar);
  });

  it("returns from a session to the same filter of the list", async () => {
    const session = await follow("/sessions?filter=unpaid", undefined, "/sessions/s1");
    expect(await follow(session)).toBe("/sessions?filter=unpaid");
  });

  it("can switch back to the first filter", async () => {
    const href = await follow("/sessions?filter=unpaid", (search) => ({
      ...search,
      filter: "upcoming",
    }));
    expect(href).toBe("/sessions");
  });

  it("follows a link that names another filter", async () => {
    expect(await follow("/sessions/s1?filter=unpaid", { filter: "open" })).toBe(
      "/sessions?filter=open",
    );
  });

  it("does not take the form of the calendar along to a session", async () => {
    const href = await follow(`${calendar}&create=true`, undefined, "/sessions/s1");
    expect(href).not.toContain("create");
  });

  it("returns from a session to the list when it was opened elsewhere", async () => {
    for (const from of ["/", "/sessions"]) {
      const session = await follow(from, undefined, "/sessions/s1");
      expect(session).toBe("/sessions/s1");
      expect(await follow(session)).toBe("/sessions");
    }
  });
});
