/** Fails when a colour the site shares with the app has a different value there. */
import console from 'node:console';
import { readFileSync } from 'node:fs';
import process from 'node:process';

const THEMES = [':root {', ":root[data-theme='light'] {"];
const read = (file) =>
  readFileSync(new URL(file, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const site = read('../src/styles/theme.css');
const app = read('../../web/src/styles/globals.css');

/** The custom properties of the first block that opens with `selector`. */
function valuesOf(css, selector) {
  const start = css.indexOf(`\n${selector}`);
  const block = css.slice(start, css.indexOf('\n}', start));
  return new Map(
    [...block.matchAll(/^ {2}(--[\w-]+):\s*([^;]+);/gmu)].map((match) => [
      match[1],
      match[2].replace(/\s+/gu, ' ').trim(),
    ]),
  );
}

const different = THEMES.flatMap((selector) => {
  const theirs = valuesOf(app, selector);
  return [...valuesOf(site, selector)]
    .filter(([name, value]) => theirs.get(name) !== value)
    .map(
      ([name, value]) =>
        `${selector} ${name} is ${value} here and ${theirs.get(name)} in the app`,
    );
});
if (different.length > 0) {
  console.error(different.join('\n'));
  process.exitCode = 1;
} else console.log("The site's colours match the app's.");
