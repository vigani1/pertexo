/** A sound that belongs to a moment of the story. */
export interface SoundCue {
  readonly time: number;
  readonly play: () => void;
}

export const cue = (time: number, play: () => void): SoundCue => ({
  time,
  play,
});

/** One cue for each of several moments. */
export const cues = (
  times: readonly number[],
  play: (index: number) => void,
): SoundCue[] =>
  times.map((time, index) =>
    cue(time, () => {
      play(index);
    }),
  );

/** Moments an equal time apart. */
export const every = (from: number, gap: number, count: number) =>
  Array.from({ length: count }, (_, index) => from + index * gap);

/** Goes round and round a list. */
export const around = (values: readonly [number, ...number[]], index: number) =>
  values[index % values.length] ?? values[0];
