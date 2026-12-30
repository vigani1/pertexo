# @pertexo/site

Follow the [root rules](../../AGENTS.md); this file only adds to them.

## Purpose and boundary

The public website: the homepage story and the docs. It is built to plain static
files with Astro and Starlight, and nothing else in the repository depends on
it. It imports no Pertexo package and no other app's code, so a build needs no
database, server or credentials.

It is its own pnpm workspace with its own lockfile, so none of its dependencies
reach the product's images, licence notices or audit. Run its commands from this
folder: `pnpm install`, then `pnpm dev` (http://127.0.0.1:4321).

It shares two things with the rest of the repository, both checked:

- **The guides.** `docs/guides/*.md` and the operations pages named in
  `src/content/navigation.ts` are the only copy of the docs.
  `scripts/import-guides.mjs` turns them into pages on every build; never edit
  `src/content/docs/docs`.
- **The colours.** `src/styles/theme.css` repeats the app's values under the
  app's names, and `scripts/check-theme.mjs` fails when one differs.

## Layout

- `src/content/navigation.ts`: every public page, in order. A guide that isn't listed
  here isn't published.
- `src/pages/`: the homepage, the docs' front page and the missing-page screen.
- `src/story/`: the homepage story. `lines.json` holds what the orb says and
  which guide each line leads to; the page prints the same lines as text.
- `src/components/`: the parts that replace Starlight's own, and the marks.
- `public/voice/`: the recorded lines, numbered as in `lines.json`.
  They aren't under the repository's license; see `NOTICE`.
- `scripts/`: what runs around a build.

## Where new code goes

- A guide: `docs/guides/<slug>.md`, then one line in `src/content/navigation.ts`.
- A page that isn't a guide: `src/pages/`, with parts it shares in
  `src/components/`.
- A colour: the app's token, added to `src/styles/theme.css`. Only the page's
  own glow and weave are defined here.
- A change to the story: `src/story/`. Words go in `lines.json`.

## Defaults and config

- `SITE_URL`, read in `astro.config.mjs`, sets the public address at build time.
  Without it the sitemap, canonical links and social image are left out.
- `vercel.json` holds the hosting setup. Vercel builds this folder on every push to
  `main` and serves it at https://pertexo.vercel.app; other branches aren't deployed.

## Rules

- A guide is GitHub Markdown: a `# Title`, then one paragraph that also serves
  as the page's search description. Use `> [!NOTE]`, `> [!TIP]` and
  `> [!CAUTION]` for asides, and link to files, not to site addresses.
- Every claim on the homepage and in a guide is true of the current code.
- The homepage loads no voice until someone reaches for the play button, and a
  docs page loads nothing from the story.
- Motion belongs to the homepage. The docs stay still.

## Exceptions

- Component files are kebab-case `.astro` files, and `src/content.config.ts` has
  the name Astro looks for.
- The site is not a TypeScript project reference: Astro builds and checks it.

## What guards it

- `pnpm build` here: every listed guide exists, every link and heading it points
  to exists, and the colours match the app's.
- `pnpm typecheck` here: the Astro and TypeScript code.
- CI runs both on every change, because a guide or an app colour can break the
  site without touching this folder.
- `pnpm check` at the root: names, structure and environment reads.
