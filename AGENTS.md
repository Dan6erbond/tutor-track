# TutorTrack

A web app for tutors: students, subjects, tutoring sessions, and documents (payment confirmations and income listings) as PDF files. Built with TanStack Start, HeroUI v3, Tailwind CSS v4, Appwrite and PDFMe. One tutor uses it for real work.

`CLAUDE.md` only points here. Add new project rules to this file; move a topic into a skill once it needs more than a few lines or an example.

## Production data

There is one Appwrite project, and it holds real data. The local dev server uses it too, so everything saved in the browser is real. There are no backups on the current plan.

- Never create, change or delete rows to try something out. Ask the user first.
- Never change tables, columns, indexes or buckets without the user's approval.
- Never run `appwrite push`. It deletes indexes that are missing from the local config, and it recreates (empties) columns whose type changed.

## Skills to read first

- **Reading or writing data, or adding a query or mutation**: [.agents/skills/data-layer/SKILL.md](.agents/skills/data-layer/SKILL.md)
- **Building or changing a form, or a Zod schema**: [.agents/skills/forms/SKILL.md](.agents/skills/forms/SKILL.md)
- **Changing PDF templates, their variables, payment confirmations or the income listing**: [.agents/skills/pdf-templates/SKILL.md](.agents/skills/pdf-templates/SKILL.md)
- **Changing tables, columns or indexes**: [.agents/skills/database-changes/SKILL.md](.agents/skills/database-changes/SKILL.md)
- **General Appwrite reference**: [appwrite-typescript](.agents/skills/appwrite-typescript/SKILL.md) for the SDK, [appwrite-cli](.agents/skills/appwrite-cli/SKILL.md) for the command line. Where they differ from the rules here, the rules here win.

## Commands

- `pnpm dev` starts the app on port 3000. Copy `.env.local.example` to `.env.local` and fill it in first.
- `pnpm typecheck`, `pnpm test` and `pnpm build` must all pass before a change is done. GitHub Actions runs them for every pull request and push to `master` (`.github/workflows/verify.yml`), with placeholder settings and without access to Appwrite.
- `pnpm appwrite:types` pulls the live table definitions and regenerates `src/lib/appwrite/types.ts`. It only reads from Appwrite. Run it after every change of a table, column or index, also one made in the Appwrite console, and commit `appwrite.config.json` and `types.ts` together. Otherwise `.github/workflows/appwrite.yml` fails for every pull request, because it compares both files with the live database. Its secret `APPWRITE_SCHEMA_KEY` is a key that can only read table definitions.

## Where things live

- `src/routes`: pages. A route holds its search and path parameter schemas, its loader and the page component. Never edit `src/routeTree.gen.ts`.
- `src/components/{feature}`: components of one feature, for example `sessions/card.tsx`.
- `src/components/ui`: building blocks shared by features (paged list, row picker, form drawer, page header, empty state, confirmation dialog). Look here before writing a new one.
- `src/components/form`: the field components behind `useAppForm`.
- `src/queries`, `src/mutations`: one file per table, exporting option factories.
- `src/lib/schemas`: every Zod schema, one file per feature, `common.ts` for shared codecs.
- `src/lib/appwrite`: `db.ts` (the only way to rows and files), `rows.ts` (row types), `functions.ts` (server functions for signing in and out), `types.ts` (generated, never edit).
- `src/lib/pdfme`: PDFMe plugins and the variables that templates can use.

File names are kebab-case. Imports across folders use the `@/` alias.

## Routes

- Give every search parameter a Zod schema through `validateSearch`, with `.default()` and `.catch()` so a broken URL still opens the page. Remove defaults from the URL with `stripSearchParams`.
- Give every path parameter a schema through `params: createZodParams(schema)`. Ids are branded per table (`RowId<"students">`), so a student id cannot be passed where a session id belongs.
- Loaders start loading into the query cache; components read with `useQuery`, `useInfiniteQuery` or `useSuspenseQuery` and the same option factory. Detail pages wrap the query in `loadOrNotFound`, so a deleted row shows the not-found page.
- Everything under `/app` renders in the browser only (`ssr: "data-only"`); its loaders also run on the server. The signed-in user comes from the route context: `context.auth` in loaders, `useDb()` in components.
- While the next page loads, the old one stays visible under a thin progress bar (`NavigationProgress`). Do not add a `pendingComponent` to a page; the one on `/app` is only for the first load.

## Code style

- Prefer an installed library over own code, and an existing component or helper over a new one. Remove what a change makes unused.
- Strict TypeScript, no `any`. Derive types from Zod schemas and generated Appwrite types instead of writing them twice.
- Comments explain why, in one or two plain sentences.
- Test logic that can break silently (codecs, schemas, mappings, cache rules) with Vitest next to the file. Tests never call Appwrite.

## Interface

- Use HeroUI components and their variants before custom styling. The documentation of the installed version is in `node_modules/@heroui/react/docs`; start with `llms.txt` and read the component's page instead of guessing its parts.
- TanStack packages ship guides in `node_modules/@tanstack/*/skills`.
- Use semantic colours (`bg-accent`, `bg-accent-soft`, `text-accent-soft-foreground`, `text-muted`), never fixed ones. A name without a suffix is a background, `-foreground` is the text on it.
- `text-accent` is a darker purple than `bg-accent` in light mode, because the accent itself is unreadable as text (`--accent-text` in `src/styles.css`).
- Headings use `title-page`, `title-section` or `title-card` and are never heavier than semibold. A `Card` keeps its own corners; other frames of that size use `rounded-3xl`, small boxes inside them `rounded-xl`.
- A page that fills the screen is `calc(100dvh - var(--app-chrome-height))` high. The variable covers the top bar, the bottom bar on phones and the page padding.
- On touch devices `src/styles.css` makes every control at least 44 pixels high. Do not set these sizes per component.
- Icons come from Lucide, sized with `size-*`. A button with only an icon needs an `aria-label`.
- When a card has one obvious main action, a click anywhere on it triggers that action. Put `stretched-card` on the `Card`, `stretched-link` on one plain `Link` or `<button>` around the title, and `stretched-actions` on a wrapper around any other buttons (utilities in `src/styles.css`). Never wrap the card in a link, and do not use a HeroUI `Button` or `buttonVariants` for the stretched element: they are positioned, so the click area would stay as small as the button. Arrows and pencils on such a card are plain icons, not second links.
- Format dates and names with `src/lib/format.ts`.
- Keyboard shortcuts use `useEventListener` from `usehooks-ts` with the helpers in `src/lib/shortcut.ts`, because no installed library covers them. Show the shortcut in a `Kbd`, and set `aria-keyshortcuts`.
- The interface is built with HeroUI. For components it does not have, look at shadcn registries such as DiceUI for inspiration and component design.
- Discuss redesigns and new interface libraries with the user before building them.
