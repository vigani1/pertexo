/**
 * Turns the repository's Markdown guides into the site's docs pages.
 *
 * The guides stay plain GitHub Markdown and are the only copy anyone edits.
 * Each build reads them again, takes the title and description from the text,
 * and points links at the site (or at GitHub for files that are not public
 * pages). A guide that is missing, or a link that leads nowhere, stops the build.
 */
import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';

import {
  DOCS_HOME,
  NAVIGATION,
  REPOSITORY,
  sourceOf,
} from '../src/content/navigation.ts';
import { renderApiReference } from './api-reference.mjs';

const root = path.resolve(import.meta.dirname, '../../..');
const output = path.resolve(import.meta.dirname, '../src/content/docs/docs');
const DESCRIPTION_LIMIT = 160;
const ALERTS = {
  NOTE: 'note',
  IMPORTANT: 'note',
  TIP: 'tip',
  WARNING: 'caution',
  CAUTION: 'caution',
};

/** Writes every docs page and returns the sidebar that lists them. */
export function importGuides() {
  const pages = NAVIGATION.flatMap((group) => group.pages);
  const addresses = new Map(
    pages.map((page) => [sourceOf(page), `/docs/${page.slug}/`]),
  );
  addresses.set('docs/guides/README.md', DOCS_HOME);
  const problems = [];
  const written = pages.flatMap((page) => {
    const source = sourceOf(page);
    if (!existsSync(path.join(root, source))) {
      problems.push(`${source} is in the navigation but does not exist`);
      return [];
    }
    const text = readFileSync(path.join(root, source), 'utf8');
    const joined = /^> \[!\w+\][^\S\n]*\S.*$/mu.exec(text);
    if (joined)
      problems.push(
        `${source}: a callout's kind needs its own line: ${joined[0]}`,
      );
    const guide = page.generated
      ? renderApiReference(JSON.parse(text))
      : readGuide(text);
    // The reference is written as if it sat beside the guides.
    const from = page.generated ? 'docs/guides/api-reference.md' : source;
    const body = rewriteLinks(toAsides(guide.body), from, addresses, problems);
    return [{ page, source, ...guide, body }];
  });
  if (problems.length > 0)
    throw new Error(`The docs can't be built:\n- ${problems.join('\n- ')}`);

  rmSync(output, { recursive: true, force: true });
  mkdirSync(output, { recursive: true });
  for (const entry of written) writePage(entry);
  // The first group stays open; the others open with a page of theirs.
  return NAVIGATION.map((group, index) => ({
    label: group.label,
    collapsed: index > 0,
    items: group.pages.map((page) => ({
      label: page.label,
      slug: `docs/${page.slug}`,
    })),
  }));
}

function writePage({ page, source, title, description, body }) {
  const front = {
    title,
    description,
    ...(page.generated ? {} : { editUrl: `${REPOSITORY}/edit/main/${source}` }),
    ...(page.generated ? { tableOfContents: { maxHeadingLevel: 2 } } : {}),
  };
  // JSON is valid YAML, so nothing in a title needs special quoting.
  const header = Object.entries(front)
    .map(([key, value]) => `${key}: ${JSON.stringify(value)}`)
    .join('\n');
  writeFileSync(
    path.join(output, `${page.slug}.md`),
    `---\n${header}\n---\n\n${body.trim()}\n`,
  );
}

function readGuide(text) {
  const [, title, body] = /^# (.+)\n([\s\S]*)$/u.exec(
    text.replaceAll('\r\n', '\n').trimStart(),
  ) ?? [undefined, undefined, undefined];
  if (title === undefined)
    throw new Error('A guide must start with "# Title".');
  const [lead = ''] = body.trim().split(/\n{2,}/u);
  return { title: plain(title), description: shorten(plain(lead)), body };
}

function plain(markdown) {
  return markdown
    .replace(/!?\[([^\]]*)\]\([^)]*\)/gu, '$1')
    .replace(/[*_`]/gu, '')
    .replace(/\s+/gu, ' ')
    .trim();
}

function shorten(text) {
  if (text.length <= DESCRIPTION_LIMIT) return text;
  const cut = text.slice(0, DESCRIPTION_LIMIT - 1);
  return `${cut.slice(0, cut.lastIndexOf(' '))}…`;
}

/** GitHub's `> [!NOTE]` blocks become Starlight asides. */
function toAsides(markdown) {
  return outsideCode(markdown, (text) =>
    text.replace(
      /^> \[!(\w+)\]\n((?:>.*(?:\n|$))*)/gmu,
      (block, kind, quoted) => {
        const aside = ALERTS[kind];
        if (aside === undefined) return block;
        const lines = quoted.trimEnd().split('\n');
        const content = lines
          .map((line) => line.replace(/^> ?/u, ''))
          .join('\n');
        const heading = /^\*\*(.+?)\*\*\n\n/u.exec(content);
        const label = heading ? `[${heading[1]}]` : '';
        const rest = heading ? content.slice(heading[0].length) : content;
        return `:::${aside}${label}\n${rest}\n:::\n`;
      },
    ),
  );
}

function rewriteLinks(markdown, from, addresses, problems) {
  const resolve = (target) => {
    if (/^(?:[a-z][a-z+.-]*:|#|\/)/iu.test(target)) return target;
    const [file, anchor] = target.split('#');
    const full = path.posix.join(path.posix.dirname(from), file);
    const hash = anchor === undefined ? '' : `#${anchor}`;
    const address = addresses.get(full);
    if (address !== undefined) return `${address}${hash}`;
    if (existsSync(path.join(root, full)))
      return `${REPOSITORY}/blob/main/${full}${hash}`;
    problems.push(`${from} links to ${target}, which does not exist`);
    return target;
  };
  // An image is bundled from the repository, not linked to.
  const image = (target) =>
    /^[a-z]+:/iu.test(target)
      ? target
      : path
          .relative(output, path.join(root, path.posix.dirname(from), target))
          .replaceAll('\\', '/');
  return outsideCode(markdown, (text) =>
    text
      .replace(
        /(!?)\[((?:[^[\]]|\[[^\]]*\])*)\]\(([^)\s]+)\)/gu,
        (_, mark, label, target) =>
          `${mark}[${label}](${mark ? image(target) : resolve(target)})`,
      )
      .replace(
        /^(\[[^\]]+\]:\s+)(\S+)/gmu,
        (_, label, target) => `${label}${resolve(target)}`,
      ),
  );
}

/** Applies a change to the text, leaving fenced code blocks alone. */
function outsideCode(markdown, change) {
  return markdown
    .split(/(^ *```[\s\S]*?^ *```[^\n]*$)/gmu)
    .map((part, index) => (index % 2 === 0 ? change(part) : part))
    .join('');
}
