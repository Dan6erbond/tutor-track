# TutorTrack revamp

**Goal**: rebuild TutorTrack on a clean, type-safe base with current libraries, then improve the interface so that a tutor can plan sessions, follow payments and create documents for students and the tax return with little effort.

**Current state** (25 December 2026): the refactor and the new features are on `master` and live at https://tutor-track.appwrite.network. The type check, the unit tests and the production build pass, and the live sign-in page loads. Nobody has signed in to the live version yet, and most new screens have not been opened in a browser.

**What comes next**: check the live version after signing in, then go through every page at all screen sizes and fix what turns up. Open work is every task below whose status is not "done".

**What needs the user**:

- Sign in to the live version, create an income listing and open an older template.
- Try the calendar, the template editor and signing on a phone.

## Important to know

### The app and local development share one production database

Everything saved locally is real, and the current Appwrite plan has no backups. Tables, columns and indexes are changed only after approval, one targeted command at a time, never with `appwrite push`.

### Every push to `master` goes live

Appwrite builds and publishes each push to `master`, which takes about three minutes. An earlier deployment can be activated again in the Appwrite console, but the confirmations pages of versions before the revamp no longer work, because their table is deleted.

### Income counts on the day it was received

The income listing uses the payment date and the amount that was really received, in Swiss time. It never uses an amount calculated from the hourly rate. When a payment cannot be loaded, the listing shows an error instead of being incomplete.

### The browser talks to Appwrite directly

The session secret is therefore available to JavaScript in the browser, which weakens the protection of the login cookie. It was like this before the refactor and is not changed.

## What was asked for

### Technical audit and refactor

Review the whole code base for reuse, single responsibility and duplication, prefer established libraries over own code, and update to the latest TanStack and Appwrite versions. In particular:

- **Router**: typed search and path parameters with Zod, and a progress bar while the old page stays visible.
- **Forms**: shared field components, field groups and one form setup.
- **Schemas**: one folder for all Zod schemas, with codecs that convert between forms, Appwrite and PDFMe.
- **Queries**: reusable queries and mutations with cache keys that are easy to refresh, and working pagination.
- **Appwrite**: the new query features and column types, with every table change announced first.
- **Project rules**: `AGENTS.md` and skills that stay up to date.

### Interface revamp

Discuss ideas first, then build them. HeroUI is the component library; shadcn registries such as DiceUI serve as inspiration for components it does not have. The whole interface has to be responsive, not only the navigation.

### Templates and tax documents

The most important use of the app is the tax return. Building a template that lists all sessions with totals was too hard, so there should be ready-made templates, an easier editor and a quick way to choose all sessions of a year or period.

## Tasks

### Refactor the data layer, forms and routes

**Status**: done

**Result**: one Appwrite client for all rows and files, cursor pagination, database counts, central cache refreshing, shared form fields, and Zod schemas for forms, routes and stored data. Three independent reviews were done and their findings fixed. Among the old faults that are gone: lists stopped at 25 entries, durations were rounded without notice, and signatures were lost when sessions changed.

**Evidence**: creating, listing, searching, paying, exporting a PDF and deleting were run against the live project with a test account.

### Rewrite the project documentation

**Status**: done

**Result**: `AGENTS.md` describes structure and conventions and leads to skills for data, forms, database changes and PDF templates. The outdated `DEV_DOC.md` was removed.

### Make whole cards clickable

**Status**: done

**Result**: a click anywhere on a card triggers its main action, while other buttons on it keep working.

### Show today's work on the dashboard

**Status**: in progress

**Result**: the dashboard shows today's sessions, open sessions from earlier days that can be completed with one click, and unpaid sessions per student with the amount owed.

**Remaining**: check it in the browser.

### Give each student a page

**Status**: in progress

**Result**: the page has tabs for sessions, unpaid sessions, notes and documents, and buttons to edit, archive, log a session and create a document.

**Remaining**: check it in the browser.

### Add an hourly rate per student

**Status**: in progress

**Result**: students have an optional rate in CHF (column `hourlyRate`). Marking a session as paid suggests the amount, rounded to five centimes, and never replaces an existing one. Totals say when a rate or duration is missing.

**Remaining**: try the suggested amount in the real form.

### Add a filter for open sessions

**Status**: done

**Result**: the filter "Open" shows past sessions that are neither completed nor cancelled.

### Add a calendar

**Status**: in progress

**Result**: the sessions page switches between list and calendar with week, day and month views. Scheduled sessions can be moved and resized by dragging, with an undo. The grid comes from FullCalendar, because HeroUI has none; everything around it is HeroUI.

**Remaining**: nobody has seen it on screen yet. Check loading, dragging, undo, a failed save, dark mode and touch.

### Improve readability and add dark mode

**Status**: in progress

**Result**: purple text is dark enough to read, the Inter font is loaded, and headings and corners follow one rule. The account menu offers System, Light and Dark.

**Remaining**: check that a reload in dark mode does not flash.

### Make the navigation and all pages responsive

**Status**: in progress

**Result**: phones have a bottom bar with a "More" sheet, tablets show icons, and computers show text links. Controls are at least 44 pixels high on touch screens.

**Remaining**: check every page at 320, 390, 768, 1024 and 1280 pixels, including open dropdowns, forms with the keyboard open, and the PDF pages.

### Add a search with Ctrl+K

**Status**: in progress

**Result**: the search finds students and sessions, opens pages and starts new sessions, payment confirmations and income listings.

**Remaining**: check the two document actions in the browser.

### Offer ready-made templates and an easier editor

**Status**: in progress

**Result**: a new template starts from a payment confirmation, an income listing or a blank page. The editor lists all values by plain names, inserts them with one tap and previews the document with example data. PDFMe's designer needs a large screen, so smaller ones offer only renaming and a preview.

**Remaining**: try inserting values in the real designer, open templates made before the refactor, and sign on a real phone.

### Fill variables in every kind of text field

**Status**: done

**Result**: `{studentName}` and the other variables work in "Text" and in "Multi-Variable Text" fields, locked or editable. A locked multi-variable text printed its sample value instead of the real one; this is fixed. The value list now also inserts into a selected multi-variable text.

**Evidence**: a PDF with all four combinations was generated and its text read back.

### Create an income listing for the tax return

**Status**: in progress

**Result**: a year or date range selects all sessions paid in it, with a live total. Single sessions can be unticked, and unpaid sessions and missing amounts are pointed out.

**Remaining**: go through the whole flow with 300 sessions in the final version. An earlier version stored and returned all 300.

### Rename "Confirmations" to "Documents"

**Status**: in progress

**Result**: navigation, page title and address (`/app/documents`) use the general name, because the page holds payment confirmations and income listings. Both are created with a document-and-plus icon. The list and the page show the stored name of each document, for example "Income listing 2025".

**Remaining**: check it in the browser.

### Store the name and period of a document

**Status**: in progress

**Result**: the app uses the new table `documents`, which stores the name, the type and the period. The name is filled in with the year or period, or with the student's name, and can be changed when creating a document and later on its page, also when the PDF is finished. The downloaded file has the same name. A reopened draft remembers its period, and a payment confirmation with a chosen period now also warns about missing payments. Old documents were not needed any more, so they were not moved: the table `payment_confirmations` and its PDFs are deleted.

**Evidence**: creating, renaming, listing and removing sessions from a document with 300 sessions worked against the live project. Sessions, students, subjects and templates had the same number of entries before and after the old table was deleted.

**Remaining**: go through creating, renaming, changing the period and exporting in the browser.

### Save a template with Ctrl+S

**Status**: in progress

**Result**: Ctrl+S (Cmd+S on a Mac) and the save button store the template and keep the editor open, with its selection and undo history. The first save of a new template creates it, and later ones update it.

**Remaining**: try it in the real designer: while typing in a text on the page, in a field of the side panel, and with a new template followed by a reload. Saving ends the editing of a text on the page, so it needs another click before typing on.

### Remove the test data

**Status**: done

**Result**: all 353 test entries were checked to belong to the test account and deleted.

### Run the production build

**Status**: done

**Result**: the build passes when Vite is started directly with `node node_modules/vite/bin/vite.js build`.

### Check the live version after signing in

**Status**: open

**Evidence so far**: the deployment succeeded, the sign-in page and its files load, and visitors who are not signed in are sent to it.

**Remaining**: sign in, create an income listing for a year, export it, and open an older template.

### Return to the calendar from a session's page

**Status**: in progress

**Result**: "Back to sessions" opens the calendar with the same view and date when the session was opened from there, and otherwise the list with the same filter. The address of the session's page remembers both, so this also works after a reload and in a new tab.

**Evidence**: unit tests follow the links from the calendar to a session and back, with the search options of the real pages.

**Remaining**: check it in the browser.

### Warn about a partly cleared date

**Status**: done

**Result**: a session cannot be saved while a part of its date is missing; the field asks for a full date and time. Typing the missing part again removes the error. The range "Other period" for documents shows an error too, and names the period that still applies.

**Evidence**: clearing, retyping, picking the same day in the calendar and saving were tried on the real fields in Chromium, with 24-hour and AM/PM times.

### Keep the total and signature with the table in PDFs

**Status**: done

**Result**: when the total or the signature would stand alone on the last page, the last three sessions move there with them. It works for every template with one table on a blank page, and never adds a page. The form on screen still shows the old page break; only the created PDF has the new one.

**Evidence**: unit tests lay out both ready-made templates with 1 to 70 and 300 sessions. PDFs with 20, 25 and 299 sessions were generated, and the pages of the first two looked at.

### Compare the table definitions with the live database

**Status**: done

**Result**: tables, columns and types match the live database. The index `user_idx` of the table `documents` was missing in `appwrite.config.json` and is added there; the database was not changed.

**Evidence**: the live definitions were read with the API key and compared entry by entry, and the types generated from them equal `src/lib/appwrite/types.ts`.

### Check every change automatically

**Status**: done

**Result**: GitHub Actions runs the type check, the unit tests and the production build for every pull request and every push to `master`. It uses placeholder settings, so no key is stored on GitHub. A failed check does not stop Appwrite from publishing a push to `master`.

### Notice outdated table definitions automatically

**Status**: done

**Result**: a second workflow compares `appwrite.config.json` with the live database, and then the generated types with that file. It runs for every pull request, every push to `master` and once a week.

**Evidence**: with the secret `APPWRITE_SCHEMA_KEY`, a run on GitHub read all five tables and found no difference. A missing index, outdated types and a wrong key were tried locally and fail as intended.

### Restore the package tools on the development computer

**Status**: blocked

**Notes**: `pnpm` and the Appwrite command line do not work on that computer at the moment; other environments are not affected. Until then, the checks run directly through Node: `node node_modules/typescript/bin/tsc --noEmit`, `node node_modules/vitest/vitest.mjs run` and `node node_modules/vite/bin/vite.js build`. Afterwards, `pnpm install` should restore the project's commands.

## Decision log

<details>
<summary>Decisions and their reasons</summary>

- **Database relationships stay.** Replacing them with plain ids would change production data without a clear gain.
- **Students and subjects are archived, not deleted,** because sessions and documents refer to them.
- **Unused full-text indexes on students were removed.** The search finds parts of a word and does not use them.
- **FullCalendar instead of an own grid.** It covers overlapping sessions, dragging, touch and clock changes. A paid HeroUI Pro calendar was rejected.
- **Only scheduled sessions can be dragged,** because completed and paid ones are records that feed the documents.
- **The old page stays visible during navigation.** A full-page loader appears only on the first load.
- **Inserted values use locked "Text" fields.** PDFMe fills placeholders in them, and the sentence cannot be changed by accident in the finished document.
- ~~An income listing is a document without a student, so no new table was needed.~~ Replaced by the table `documents`, because the name, the type and the period had no place.
- **The save button of the template editor stays on the page,** like Ctrl+S. Two ways to save that end in different places would be confusing, and the editor has a link back.
- **A new template keeps its route after the first save,** and only the address changes. Opening the other route would start a new designer and lose the undo history.

</details>
