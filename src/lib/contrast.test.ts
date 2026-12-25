import { expect, it } from "vitest";

import { contrastRatio, parseHexColor, readableTextColor } from "./contrast";
import { CANCELLED_COLOR_SHARE } from "./session-calendar";

const CHANNEL = [0, 51, 102, 119, 128, 153, 204, 255];
const COLORS = CHANNEL.flatMap((red) =>
  CHANNEL.flatMap((green) =>
    CHANNEL.map((blue) => [red, green, blue] as const),
  ),
);

it("reads six-digit colours and nothing else", () => {
  expect(parseHexColor("#3B82f6")).toEqual([59, 130, 246]);
  for (const color of [null, undefined, "", "red", "#fff", "#12345g"])
    expect(parseHexColor(color)).toBeNull();
});

it("matches the contrast ratios of WCAG", () => {
  expect(contrastRatio([0, 0, 0], [255, 255, 255])).toBeCloseTo(21);
  expect(contrastRatio([255, 255, 255], [119, 119, 119])).toBeCloseTo(4.48, 2);
});

it("finds readable text for every colour", () => {
  expect(readableTextColor([234, 179, 8])).toBe("#000000");
  expect(readableTextColor([30, 41, 59])).toBe("#ffffff");
  for (const color of COLORS) {
    const text = parseHexColor(readableTextColor(color));
    expect(text && contrastRatio(color, text)).toBeGreaterThanOrEqual(4.5);
  }
});

it.each([
  // [theme, surface, foreground] as in src/styles.css, converted to sRGB
  ["light", 255, 24],
  ["dark", 24, 252],
])("keeps a cancelled session readable in the %s theme", (_, surface, text) => {
  const share = CANCELLED_COLOR_SHARE / 100;
  for (const color of COLORS) {
    const [red, green, blue] = color.map(
      (value) => value * share + surface * (1 - share),
    );
    expect(
      contrastRatio([red, green, blue], [text, text, text]),
    ).toBeGreaterThanOrEqual(4.5);
  }
});
