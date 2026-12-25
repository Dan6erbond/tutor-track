const isMac = () => /Mac|iPhone|iPad/.test(navigator.platform);

/** Ctrl and the key, or Cmd and the key on a Mac. */
export const isShortcut = (
  event: Pick<
    KeyboardEvent,
    "key" | "ctrlKey" | "metaKey" | "altKey" | "shiftKey"
  >,
  key: string,
) =>
  (isMac() ? event.metaKey : event.ctrlKey) &&
  // AltGr counts as Ctrl and Alt on Windows, and types a character.
  !event.altKey &&
  !event.shiftKey &&
  event.key.toLowerCase() === key;

/** Text for a `Kbd`. */
export const shortcutLabel = (key: string) =>
  isMac() ? `⌘${key}` : `Ctrl ${key}`;

/** Value for `aria-keyshortcuts`. */
export const ariaShortcut = (key: string) =>
  `${isMac() ? "Meta" : "Control"}+${key}`;
