import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion';
import { useEffect, useRef, useState } from 'react';
import { useAppearance } from '@/lib/appearance/use-choice';
import { cn } from '@/lib/class-names';
import { useCanvasRenderer } from '@/lib/hooks/use-canvas-renderer';
import type { CoreOrbState } from './orb-model';
import { OrbRenderer, type OrbSurface } from './orb-renderer';

export type { CoreOrbState };

/** The energy of a Core with nothing running: a slow, calm drift. */
export const CORE_IDLE_ENERGY = 0.3;

/**
 * The Core: Pertexo's living orb. Decorative only; callers pair it with a
 * visible status sentence. It always drifts; `energy` (0.2–1.6) follows live
 * work, so an idle Core turns slowly and a busy one quickens and brightens.
 * `assemble` gathers scattered particles into the sphere once on mount.
 */
export function CoreOrb({
  state = 'live',
  energy = 1,
  assemble = false,
  className,
}: Readonly<{
  state?: CoreOrbState;
  energy?: number;
  assemble?: boolean;
  className?: string;
}>) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fallbackRef = useRef<HTMLCanvasElement>(null);
  const [surface, setSurface] = useState<OrbSurface>('primary');
  const { theme } = useAppearance();
  const deviceStill = usePrefersReducedMotion();
  const { renderer: sceneRef, refresh } = useCanvasRenderer({
    canvasRef,
    recreateOnThemeChange: false,
    createRenderer: (canvas) => {
      const fallback = fallbackRef.current;
      if (!fallback) throw new Error('Core fallback canvas is missing.');
      const scene = new OrbRenderer(state, canvas, fallback, setSurface);
      scene.setEnergy(energy);
      return scene;
    },
  });

  useEffect(() => {
    sceneRef.current?.setAppearance(state);
    refresh();
  }, [sceneRef, refresh, state, theme]);

  useEffect(() => {
    sceneRef.current?.setEnergy(energy);
    refresh();
  }, [sceneRef, refresh, energy]);

  useEffect(() => {
    if (assemble && !deviceStill)
      sceneRef.current?.assemble(performance.now() / 1000);
  }, [sceneRef, assemble, deviceStill]);

  return (
    <span className={cn('pointer-events-none relative block', className)}>
      <canvas
        ref={canvasRef}
        data-slot={surface === 'primary' ? 'core-orb' : undefined}
        data-state={state}
        aria-hidden="true"
        className={cn(
          'absolute inset-0 size-full',
          surface === 'fallback' && 'invisible',
        )}
      />
      <canvas
        ref={fallbackRef}
        data-slot={surface === 'fallback' ? 'core-orb' : undefined}
        data-state={state}
        aria-hidden="true"
        hidden={surface === 'primary'}
        className="absolute inset-0 size-full"
      />
    </span>
  );
}
