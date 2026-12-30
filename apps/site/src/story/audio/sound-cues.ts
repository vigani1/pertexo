import { RUNAWAY_CUES } from '../runaway/sounds.ts';
import { BUILDING_CUES } from './building-cues.ts';
import type { SoundCue } from './cue.ts';
import { RUNNING_CUES } from './running-cues.ts';

/** Every sound of the story apart from the voice and the music. */
export const SOUND_CUES: readonly SoundCue[] = [
  ...BUILDING_CUES,
  ...RUNNING_CUES,
  ...RUNAWAY_CUES,
];
