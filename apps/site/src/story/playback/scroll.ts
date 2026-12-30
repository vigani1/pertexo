import { find } from '../elements.ts';
import { clamp } from '../interpolation.ts';
import { STORY_END } from '../timeline/moments.ts';
import { reducedMotion } from '../visitor.ts';

const track = find('#track', HTMLElement);

const scrollRange = () => Math.max(1, track.offsetHeight - innerHeight);

/** The moment of the story the page is scrolled to. */
export const scrolledTime = () =>
  scrollY > scrollRange() - 2
    ? STORY_END
    : clamp(scrollY / scrollRange()) * STORY_END;

export function scrollToTime(time: number, behavior: ScrollBehavior = 'auto') {
  scrollTo({
    top: (time / STORY_END) * scrollRange(),
    behavior: reducedMotion ? 'auto' : behavior,
  });
}
