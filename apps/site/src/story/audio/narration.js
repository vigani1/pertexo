import { clock } from '../clock.js';
import lines from '../lines.json';
import { SOUND_CUES } from './sound-cues.js';
import { soundIsRunning, soundState, speak } from './sound.js';

let heard = -1,
  queued = -1;
function playQueuedVoice() {
  if (queued >= 0) {
    const q = lines[queued];
    queued = -1;
    if (clock.position < q.to) speak('say' + q.voice, playQueuedVoice);
  }
}
function advanceNarration(from) {
  if (clock.position < from) {
    let i = -1;
    lines.forEach((s, j) => {
      if (clock.position >= s.from) i = j;
    });
    heard = i;
    queued = -1;
    return;
  }
  if (clock.rate < 9 && soundIsRunning())
    for (const cue of SOUND_CUES)
      if (from < cue.time && clock.position >= cue.time) cue.play();
  lines.forEach((s, i) => {
    if (clock.position >= s.from && heard < i) {
      heard = i;
      queued = -1;
      if (
        !soundIsRunning() ||
        soundState.muted ||
        s.voice < 0 ||
        clock.position >= s.to
      )
        return;
      if (soundState.source) queued = i;
      else speak('say' + s.voice, playQueuedVoice);
    }
  });
}
function resetNarration() {
  heard = -1;
}
function speakOpening() {
  speak('say0', playQueuedVoice);
}

export { advanceNarration, resetNarration, speakOpening };
