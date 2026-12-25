---
name: pdf-templates
description: How TutorTrack designs and generates PDFs with PDFMe - variables, pre-built templates, tables over several pages, income listings and loading sessions completely. Use when changing a template, a variable, the template editor, a payment confirmation or the income listing.
---

# PDF templates and documents

## Variables

`documentVariables` in `src/lib/pdfme/variables.ts` computes every value a template can use; `VARIABLE_GROUPS` lists the ones the editor offers.

- Stored templates refer to variables by name and rely on their format. Add a new variable instead of renaming or changing one. Variables the editor no longer offers stay in `documentVariables`.
- PDFMe turns a value that looks like a number into one: `80.00` prints as `80`. Amounts therefore carry their currency (`CHF 80.00`).
- A locked multi-variable text reads its values from the template, not from the inputs. Pass templates through `documentTemplate` before showing or generating them.
- Read-only text replaces `{name}` itself. For editable text `documentInputs` does it, and also passes on the text's own content: PDFMe shows that on screen but leaves it out of the PDF.
- A table is filled by its field name, for example `incomeTable`. A renamed table prints its sample rows; the editor warns about it.

## Tables and pages

- A table continues on further pages only on a blank page. On a background PDF the rows below the edge would vanish, so the table plugin in `plugins.ts` throws instead. Use `pdfmePlugins` everywhere, never PDFMe's own table.
- Set `repeatHead` on a table. Fields below it move down with it; whatever belongs together must have the same position and height, or a page break can separate it.
- Before generating, `keepTogether` moves the last rows to the last page when the total or signature would stand there alone. It splits the table into two fields, so pass both the template and the inputs it returns.
- Page numbers and footers go into `basePdf.staticSchema`.
- After changing a pre-built template, generate it with few, about twenty, and 300 sessions and look at the pages.

## Income

- Income counts on the day it was received (`paidAt`) in Swiss time. Use `src/lib/period.ts` for period limits, and `amountPaid` for amounts, never one calculated from the hourly rate.
- Load sessions for a document with `loadAllRows` or `paidSessionQueries`. They throw when a row is missing; a normal list returns one page.

## Documents

- The column `type` of the table `documents` tells a payment confirmation from an income listing. Never guess it from the student: a confirmation whose student was deleted has none either.
- `periodStart` and `periodEnd` hold the chosen period as Swiss days, both included. Write them with `periodColumns` and read them with `storedPeriod`. A payment confirmation has them only when a period was chosen; without them, the document shows the first to the last payment.
- The default names are in `src/components/documents/name.ts`. A name follows the period until the user types one (`followDefault`).
- A finished document can be renamed, but its PDF never changes. Pass a name through `pdfFileName` before using it for a file.

## Saving in the editor

- Saving keeps the editor open. PDFMe reports some edits only when their field loses the focus, and those of its side panel a moment later, so `saveTemplate` calls `commitEdits` of the designer first.
- Never call `updateTemplate` after saving: PDFMe then drops the selection and the undo history.
- A new template stays on the route `/app/templates/new` after its first save, because another route would start a new designer. A route mask shows the address of the created template, which opens after a reload.

## Loading

PDFMe's designer, form and generator are several megabytes. Load them through `TemplateDesigner`, `PdfForm` or a dynamic import. A route file must not import `src/lib/schemas/template.ts` for its parameters; those are in `template-route.ts`.
