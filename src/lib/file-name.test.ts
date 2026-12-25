import { expect, it } from "vitest";

import { inlineDisposition, pdfFileName } from "./file-name";

it.each([
  ["Income listing 2025", "Income listing 2025.pdf"],
  ["Zoë: 1/2 \\ \"A\" <b>|?*", "Zoë- 1-2 - -A- -b----.pdf"],
  ["../../etc/passwd", "-..-etc-passwd.pdf"],
  ["a\nb\u202Efdp.exe", "a bfdp.exe.pdf"],
  ["CON", "CON_.pdf"],
  ["con.txt", "con_.txt.pdf"],
  ["Conrad", "Conrad.pdf"],
  [" ... ", "Document.pdf"],
  ["broken \uD83D", "broken.pdf"],
  ["😀".repeat(200), `${"😀".repeat(100)}.pdf`],
])("turns %j into the safe file name %j", (name, fileName) => {
  expect(pdfFileName(name)).toBe(fileName);
});

it("puts any file name into a header without breaking it", () => {
  expect(inlineDisposition("Zoë's (1).pdf")).toBe(
    "inline; filename*=UTF-8''Zo%C3%AB%27s%20%281%29.pdf",
  );
});
