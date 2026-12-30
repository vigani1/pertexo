import { clock } from '../timeline/clock.ts';
import { playingTime } from '../timeline/moments.ts';
import { GREETING_VOICE, LINES } from '../timeline/script.ts';
import { runningMixer, soundIsMuted } from './mixer.ts';
import { SOUND_CUES } from './sound-cues.ts';
import { isSpeaking, speak, stopVoice } from './voice.ts';

/** Faster than this the visitor is skipping, and the effects would pile up. */
const SKIPPING_RATE = 9;
const NONE = -1;

/** The last line it has reached, and the one waiting for the voice to finish. */
let reached = NONE;
let waiting = NONE;
/** The line it said last, or is saying. */
let said = NONE;

function sayLine(index: number, offset = 0) {
  const line = LINES[index];
  if (!line) return;
  said = index;
  speak(line.voice, speakWaiting, offset);
}

function speakWaiting() {
  const index = waiting;
  const line = LINES[index];
  waiting = NONE;
  if (line && clock.position < line.to) sayLine(index);
}

function startLine(index: number) {
  reached = index;
  waiting = NONE;
  const line = LINES[index];
  if (!line || !runningMixer() || soundIsMuted() || clock.position >= line.to)
    return;
  if (isSpeaking()) waiting = index;
  else sayLine(index);
}

const latestLine = (time = clock.position) =>
  LINES.findLastIndex(({ from }) => time >= from);

/** Plays what the story passed since `from`. Going back is silent. */
export function advanceNarration(from: number) {
  if (clock.position < from) {
    reached = latestLine();
    waiting = NONE;
    return;
  }
  if (clock.rate < SKIPPING_RATE && runningMixer())
    for (const { time, play } of SOUND_CUES)
      if (from < time && clock.position >= time) play();
  while (reached < latestLine()) startLine(reached + 1);
}

/** Joins in at `time`: with the rest of the line there, unless it was heard already. */
export function joinNarration(time: number) {
  reached = latestLine(time);
  waiting = NONE;
  if (said === reached) return;
  stopVoice();
  const line = LINES[reached];
  if (!line || time >= line.to || !runningMixer() || soundIsMuted()) return;
  sayLine(reached, playingTime(line.from, time));
}

export function resetNarration() {
  reached = NONE;
  said = NONE;
}

export function speakGreeting() {
  speak(GREETING_VOICE, speakWaiting);
}
