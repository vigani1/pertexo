import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion';

const SCAN_DELAY_MS = 160;
const SCAN_DURATION_MS = 840;

/**
 * One light passing over the canvas while the draft is checked. Decorative:
 * the issues chip says "Checking…" in words, and reduced motion hides it.
 */
export function ValidationSweep({ active }: Readonly<{ active: boolean }>) {
  const light = useRef<HTMLDivElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  useEffect(() => {
    const sweep = light.current;
    if (!active || reducedMotion || typeof sweep?.animate !== 'function')
      return;
    const start = window.setTimeout(() => {
      if (sweep.getAnimations().length > 0) return;
      sweep.animate(
        [
          { transform: 'translateX(-100%)', opacity: 0 },
          { opacity: 1, offset: 0.18 },
          { opacity: 1, offset: 0.78 },
          { transform: 'translateX(8rem)', opacity: 0 },
        ],
        { duration: SCAN_DURATION_MS, easing: 'ease-in-out' },
      );
    }, SCAN_DELAY_MS);
    return () => {
      window.clearTimeout(start);
    };
  }, [active, reducedMotion]);
  return (
    // A full-width layer whose light sits in its last 8rem, moved only with
    // transform, so the sweep never counts as a layout shift.
    <div
      ref={light}
      aria-hidden="true"
      className="validation-thread-paint pointer-events-none absolute inset-0 z-[4] opacity-0 motion-reduce:hidden"
    />
  );
}
