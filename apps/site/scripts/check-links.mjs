/** Fails when a built page links to a page, file or heading the site doesn't have. */
import console from 'node:console';
import { existsSync, globSync, readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const dist = path.resolve(import.meta.dirname, '../dist');
const pages = new Map(
  globSync('**/*.html', { cwd: dist }).map((file) => {
    const html = readFileSync(path.join(dist, file), 'utf8');
    const address = `/${file.replaceAll('\\', '/').replace(/index\.html$/u, '')}`;
    const ids = new Set(
      [...html.matchAll(/\sid="([^"]+)"/gu)].map((m) => m[1]),
    );
    return [address, { html, ids }];
  }),
);
const broken = [];
for (const [address, { html }] of pages)
  for (const [, href] of html.matchAll(/<a\s[^>]*?href="([^"]+)"/gu)) {
    if (/^[a-z][a-z+.-]*:/iu.test(href)) continue;
    const { pathname, hash } = new URL(href, `https://site.invalid${address}`);
    const target = pages.get(decodeURI(pathname));
    const anchor = decodeURIComponent(hash.slice(1));
    if (target === undefined) {
      if (!existsSync(path.join(dist, pathname)))
        broken.push(`${address} links to ${href}: no such page`);
    } else if (anchor !== '' && !target.ids.has(anchor))
      broken.push(`${address} links to ${href}: no such heading`);
  }
if (broken.length > 0) {
  console.error([...new Set(broken)].join('\n'));
  process.exitCode = 1;
} else console.log(`Every link on ${pages.size} pages leads somewhere.`);
