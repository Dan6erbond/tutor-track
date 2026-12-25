type Rgb = readonly [red: number, green: number, blue: number];

/** Channels from 0 to 255, or null when the text is not a colour like #3b82f6. */
export const parseHexColor = (color: string | null | undefined): Rgb | null => {
  const digits = /^#([0-9a-f]{6})$/i.exec(color ?? "")?.[1];
  if (!digits) return null;
  const channel = (start: number) =>
    Number.parseInt(digits.slice(start, start + 2), 16);
  return [channel(0), channel(2), channel(4)];
};

// Relative luminance and contrast ratio as defined by WCAG 2.
const luminance = (rgb: Rgb) => {
  const [red, green, blue] = rgb.map((value) => {
    const share = value / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};

export const contrastRatio = (first: Rgb, second: Rgb) => {
  const [darker, lighter] = [luminance(first), luminance(second)].sort(
    (a, b) => a - b,
  );
  return (lighter + 0.05) / (darker + 0.05);
};

const BLACK: Rgb = [0, 0, 0];
const WHITE: Rgb = [255, 255, 255];

/** Black or white, whichever is easier to read. The better one always reaches 4.5:1. */
export const readableTextColor = (background: Rgb) =>
  contrastRatio(background, BLACK) >= contrastRatio(background, WHITE)
    ? "#000000"
    : "#ffffff";
