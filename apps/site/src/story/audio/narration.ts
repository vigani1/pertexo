import { clock } from '../timeline/clock.ts';
import { GREETING_VOICE, LINES } from '../timeline/script.ts';
import { runningMixer, soundIsMuted } from './mixer.ts';
import { SOUND_CUES } from './sound-cues.ts';
import { isSpeaking, speak } from './voice.ts';

/** Faster than this the visitor is skipping, and the effects would pile up. */
const SKIPPING_RATE = 9;
const NONE = -1;

/** The last line it has reached, and the one waiting for the voice to finish. */
let reached = NONE;
let waiting = NONE;

function speakWaiting() {
  const line = LINES[waiting];
  waiting = NONE;
  if (line && clock.position < line.to) speak(line.voice, speakWaiting);
}

function startLine(index: number) {
  reached = index;
  waiting = NONE;
  const line = LINES[index];
  if (!line || !runningMixer() || soundIsMuted() || clock.position >= line.to)
    return;
  if (isSpeaking()) waiting = index;
  else speak(line.voice, speakWaiting);
}

const latestLine = () =>
  LINES.findLastIndex(({ from }) => clock.position >= from);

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

export function resetNarration() {
  reached = NONE;
}

export function speakGreeting() {
  speak(GREETING_VOICE, speakWaiting);
}
