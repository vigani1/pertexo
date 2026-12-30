import { viewport } from '../camera/viewport.js';

// Up close at the start and the end: it hangs just below the bar, and its lower
// part sinks into the dark behind the words.
const BAR = 76;
const coverRadius = () =>
    viewport.portrait
      ? Math.min(viewport.width * 0.46, viewport.height * 0.27)
      : Math.min(viewport.height * 0.46, viewport.width * 0.36),
  coverCenter = () => [viewport.width * 0.5, BAR + coverRadius() * 1.04];
const SPLIT = 32.45,
  REJOIN = 34.8; // it becomes two hundred, and one again

export { REJOIN, SPLIT, coverCenter, coverRadius };
