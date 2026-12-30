import {
  openMixer,
  resumeSound,
  setMuted,
  soundIsMuted,
} from '../audio/mixer.ts';
import { startPad } from '../audio/score.ts';
import { loadVoices, stopVoice } from '../audio/voice.ts';
import { find, stage } from '../elements.ts';

const button = find('#audio', HTMLButtonElement, stage);

/** Makes sound possible. Browsers allow it only from a click. */
export async function openSound() {
  openMixer();
  startPad();
  const voices = loadVoices();
  await resumeSound();
  await voices;
}

export function setSound(isOn: boolean) {
  setMuted(!isOn);
  if (!isOn) stopVoice();
  button.classList.toggle('on', isOn);
  button.setAttribute('aria-pressed', String(isOn));
  button.setAttribute(
    'aria-label',
    isOn ? 'Turn the sound off' : 'Turn the sound on',
  );
}

export function toggleSound() {
  const isOn = soundIsMuted();
  if (isOn) void openSound();
  setSound(isOn);
}
