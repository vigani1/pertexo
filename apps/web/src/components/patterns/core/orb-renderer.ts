import type { CanvasRenderer } from '@/lib/hooks/use-canvas-renderer';
import {
  ASSEMBLY_SECONDS,
  createOrbParticles,
  orbLayout,
  readOrbAppearance,
  type CoreOrbState,
  type OrbAppearance,
  type OrbPainter,
  type OrbParticle,
} from './orb-model';
import { CoreOrbScene } from './orb-scene';
import { createWebGlOrb } from './orb-webgl';

export type OrbSurface = 'primary' | 'fallback';

/** Keeps the same particles and frame when the drawing surface changes. */
export class OrbRenderer implements CanvasRenderer {
  readonly #gl: WebGL2RenderingContext | null;
  #webGl?: ReturnType<typeof createWebGlOrb>;
  #canvas2D?: CoreOrbScene;
  #painter: OrbPainter | undefined;
  #layout = orbLayout(0, 0, 1);
  #particles: readonly OrbParticle[] = [];
  #appearance: OrbAppearance;
  #lastFrame?: number;
  #energy = 1;
  #assemblyStart: number | undefined;
  #assemblyHalf = 0;

  constructor(
    state: CoreOrbState,
    private readonly primary: HTMLCanvasElement,
    private readonly fallback: HTMLCanvasElement,
    private readonly show: (surface: OrbSurface) => void,
  ) {
    this.#appearance = readOrbAppearance(state);
    // Browsers can expose software WebGL, which brings the work back to the CPU.
    this.#gl = primary.getContext('webgl2', {
      antialias: false,
      failIfMajorPerformanceCaveat: true,
      preserveDrawingBuffer: true,
    });
    if (!this.#gl) {
      this.#useCanvas2D();
      return;
    }
    primary.addEventListener('webglcontextlost', this.#onLost);
    primary.addEventListener('webglcontextrestored', this.#onRestored);
    this.#onRestored();
  }

  setAppearance(state: CoreOrbState): void {
    this.#appearance = readOrbAppearance(state);
    this.#painter?.setAppearance(this.#appearance);
  }

  setEnergy(energy: number): void {
    this.#energy = Math.min(1.6, Math.max(0.2, energy));
  }

  assemble(timeSeconds: number): void {
    this.#assemblyStart = timeSeconds;
    this.#assemblyHalf = this.#layout.half;
  }

  resize(width: number, height: number, pixelRatio: number): void {
    if (
      width === this.#layout.width &&
      height === this.#layout.height &&
      pixelRatio === this.#layout.pixelRatio
    )
      return;
    this.#layout = orbLayout(width, height, pixelRatio);
    this.#painter?.resize(this.#layout);
    if (
      width > 0 &&
      height > 0 &&
      this.#particles.length !== this.#layout.count
    ) {
      this.#particles = createOrbParticles(this.#layout.count);
      this.#painter?.setParticles(this.#particles);
    }
  }

  render(timeSeconds: number): void {
    this.#lastFrame = timeSeconds;
    const assembly = this.#assemblyProgress(timeSeconds);
    this.#painter?.render(
      timeSeconds,
      this.#energy,
      assembly,
      this.#assemblyHalf * (1 - assembly),
    );
  }

  dispose(): void {
    this.primary.removeEventListener('webglcontextlost', this.#onLost);
    this.primary.removeEventListener('webglcontextrestored', this.#onRestored);
    this.#webGl?.dispose();
  }

  #onLost = (event: Event): void => {
    // Allow browser restoration. A WebGL canvas cannot supply a 2D context.
    event.preventDefault();
    this.#webGl = undefined;
    this.#useCanvas2D();
  };

  #onRestored = (): void => {
    if (!this.#gl) return;
    this.#webGl = createWebGlOrb(this.primary, this.#gl);
    if (this.#webGl) this.#activate(this.#webGl, 'primary');
    else this.#useCanvas2D();
  };

  #useCanvas2D(): void {
    const surface = this.#gl ? 'fallback' : 'primary';
    if (!this.#canvas2D) {
      const context = (this.#gl ? this.fallback : this.primary).getContext(
        '2d',
      );
      if (context) this.#canvas2D = new CoreOrbScene(context);
    }
    this.#activate(this.#canvas2D, surface);
  }

  #activate(painter: OrbPainter | undefined, surface: OrbSurface): void {
    this.#painter = painter;
    if (painter) {
      if (this.#layout.half > 0) {
        painter.resize(this.#layout);
        painter.setParticles(this.#particles);
      }
      painter.setAppearance(this.#appearance);
      if (this.#lastFrame !== undefined) this.render(this.#lastFrame);
    }
    this.show(surface);
  }

  #assemblyProgress(timeSeconds: number): number {
    if (this.#assemblyStart === undefined) return 1;
    const progress = (timeSeconds - this.#assemblyStart) / ASSEMBLY_SECONDS;
    if (progress >= 1) {
      this.#assemblyStart = undefined;
      return 1;
    }
    return 1 - (1 - Math.max(0, progress)) ** 3;
  }
}
