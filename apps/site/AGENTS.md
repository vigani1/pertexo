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

- `src/content/navigation.ts`: every public page, in order. A guide that isn't
  listed here isn't published.
- `src/pages/`: the homepage and the missing-page screen. `/docs/` opens the
  first guide (`DOCS_HOME` in `src/content/navigation.ts`).
- `src/layouts/`: the page shell the homepage and the missing-page screen share.
- `src/components/`: the parts that replace Starlight's own, and the marks.
- `src/styles/`: the colours and fonts, the docs' look and the homepage's.
- `src/story/`: the homepage story; see below.
- `public/voice/`: the recorded lines, numbered as in
  `story/timeline/script.ts`. They aren't under the repository's license; see
  `NOTICE`.
- `scripts/`: what runs around a build.

## The story

One number drives it: `clock.position`, in story seconds. Playing or scrolling
moves it, and `render.ts` draws the whole page for that moment, so any moment
looks the same however the visitor got there. Plain TypeScript, no framework.

- `story.ts` starts it; `render.ts` draws one frame.
- `timeline/`: the clock, the moments more than one part keeps to, and the
  script: every line, its recording, its still and its guide.
- `playback/`: playing, scrolling, captions and the visitor's controls.
- `markup/`: the board's Astro parts. Code finds them by `data-part`.
- `workflow/`: the example workflow as data: its steps, wires and places.
- `board/`: what happens on the board, one file for each scene.
- `camera/`: the shots, and the projection from the board to the screen.
- `orb/`: its path, its look and the WebGL that paints it and the wires.
- `runaway/`: the tool call that runs away.
- `audio/`: the voice, the music and the sound effects.
- `styles/`: the look of the stage and of each part.

## Where new code goes

- A guide: `docs/guides/<slug>.md`, then one line in
  `src/content/navigation.ts`.
- A page that isn't a guide: `src/pages/`, with parts it shares in
  `src/components/`.
- A colour: the app's token, added to `src/styles/theme.css`. Only the page's
  own glow and weave are defined here.
- A change to the story: the scene's file in `src/story/board/`. Words go in
  `timeline/script.ts`; a time that two files need goes in
  `timeline/moments.ts`.

## Defaults and config

- `SITE_URL`, read in `astro.config.mjs`, sets the public address at build time.
  Without it the sitemap, canonical links and social image are left out.
- `vercel.json` holds the hosting setup. Vercel builds this folder on every push
  to `main` and serves it at https://pertexo.vercel.app; other branches aren't
  deployed.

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
  to exists, the colours match the app's, and the story's lines, recordings,
  shots and orb path agree with each other (`scripts/check-story.mjs`).
- `pnpm typecheck` here: the Astro and TypeScript code.
- CI runs both on every change, because a guide or an app colour can break the
  site without touching this folder.
- `pnpm check` at the root: names, structure and environment reads.
