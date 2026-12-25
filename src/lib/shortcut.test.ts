import { afterEach, expect, it, vi } from "vitest";

import { isShortcut } from "./shortcut";

const press = (keys: Partial<KeyboardEvent>) => ({
  key: "s",
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  shiftKey: false,
  ...keys,
});

afterEach(() => vi.unstubAllGlobals());

it("needs Ctrl, or Cmd on a Mac, and no other modifier", () => {
  vi.stubGlobal("navigator", { platform: "Win32" });
  expect(isShortcut(press({ ctrlKey: true }), "s")).toBe(true);
  expect(isShortcut(press({ ctrlKey: true, key: "S" }), "s")).toBe(true);
  expect(isShortcut(press({ metaKey: true }), "s")).toBe(false);
  expect(isShortcut(press({ ctrlKey: true, altKey: true }), "s")).toBe(false);
  vi.stubGlobal("navigator", { platform: "MacIntel" });
  expect(isShortcut(press({ metaKey: true }), "s")).toBe(true);
  expect(isShortcut(press({ ctrlKey: true }), "s")).toBe(false);
});
