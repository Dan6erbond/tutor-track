// Not allowed in file names on Windows; a slash is not allowed anywhere.
const FORBIDDEN = /[\\/:*?"<>|]/g;
// Control characters, invisible ones that can reverse the shown order, and halves of an emoji.
const INVISIBLE = /[\p{Cc}\p{Cf}\p{Cs}]/gu;
// Names Windows keeps for devices, also with an ending.
const RESERVED = /^(con|prn|aux|nul|com\d|lpt\d)(?=\.|$)/i;

/** Well below the 255 most systems allow, some of which count bytes. */
const MAX_CHARACTERS = 100;

/** File name for a PDF that every system accepts, made from a name the user typed. */
export function pdfFileName(name: string) {
  const cleaned = name
    .replace(/\s+/g, " ")
    .replace(INVISIBLE, "")
    .replace(FORBIDDEN, "-");
  const base = [...cleaned]
    .slice(0, MAX_CHARACTERS)
    .join("")
    // A leading dot hides the file, and Windows drops spaces and dots at the end.
    .replace(/^[. ]+|[. ]+$/g, "")
    .replace(RESERVED, "$1_");
  return `${base || "Document"}.pdf`;
}

/** Header that shows a file in the browser and names it when the user saves it from there. */
export const inlineDisposition = (fileName: string) =>
  `inline; filename*=UTF-8''${encodeURIComponent(fileName).replace(
    /['()*]/g,
    (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
  )}`;
