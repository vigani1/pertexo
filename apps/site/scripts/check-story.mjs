/**
 * Fails when the homepage story contradicts itself: a line without a recording,
 * a picture taken after its line ended, or a path that jumps back in time.
 */
import console from 'node:console';
import { existsSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { NAVIGATION } from '../src/content/navigation.ts';
import { CAMERA_KEYS } from '../src/story/camera/shot-keys.ts';
import { PATH_KEYS } from '../src/story/orb/path-keys.ts';
import { PLAYBACK_PACING, STORY_END } from '../src/story/timeline/moments.ts';
import {
  CHAPTERS,
  CHAPTERS_END,
  GREETING_VOICE,
  LINES,
} from '../src/story/timeline/script.ts';

const voices = path.resolve(import.meta.dirname, '../public/voice');
const problems = [];
const expect = (isTrue, problem) => {
  if (!isTrue) problems.push(problem);
};

function expectOrder(name, times) {
  for (const [index, time] of times.entries())
    expect(
      Number.isFinite(time) && (index === 0 || time > times[index - 1]),
      `${name}: ${time}s doesn't come after ${times[index - 1]}s.`,
    );
}

/** Spans in order, none of them running into the next. */
function expectSpans(name, spans) {
  for (const [index, { from, to }] of spans.entries()) {
    expect(from < to, `${name}: the one at ${from}s ends before it starts.`);
    expect(
      index === 0 || from >= spans[index - 1].to,
      `${name}: the one at ${from}s starts before the last one ends.`,
    );
  }
}

expectSpans('Lines', LINES);
expectSpans('Playback pacing', PLAYBACK_PACING);
expectOrder(
  'Camera shots',
  CAMERA_KEYS.map(({ time }) => time),
);
expectOrder(
  'Orb path',
  PATH_KEYS.map(({ time }) => time),
);
expectOrder('Chapters', [...CHAPTERS.map(({ from }) => from), CHAPTERS_END]);
expect(CHAPTERS_END < STORY_END, 'Chapters: they outlast the story.');

const published = new Set(
  NAVIGATION.flatMap(({ pages }) => pages.map(({ slug }) => slug)),
);
for (const { from, to, still, text, written } of LINES) {
  expect(from <= still && still <= to, `"${text}" has its still elsewhere.`);
  expect(
    written === undefined || published.has(written.guide),
    `"${text}" leads to ${written?.guide}, which isn't published.`,
  );
}
for (const [index, { label, from, opensAt }] of CHAPTERS.entries()) {
  const end = CHAPTERS[index + 1]?.from ?? CHAPTERS_END;
  expect(from <= opensAt && opensAt < end, `${label} opens another chapter.`);
}
for (const voice of [GREETING_VOICE, ...LINES.map((line) => line.voice)])
  expect(
    existsSync(path.join(voices, `say${voice}.mp3`)),
    `public/voice/say${voice}.mp3 is missing.`,
  );
for (const { time, at } of PATH_KEYS)
  expect(
    at === 'cover' || at().every(Number.isFinite),
    `Orb path: there is no such place at ${time}s.`,
  );

if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exitCode = 1;
} else console.log(`The story holds together, all ${STORY_END} seconds of it.`);
