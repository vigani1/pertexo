import { resizeCanvas, rgba, type Rgb } from '@/lib/canvas-scene';
import {
  CAMERA_DISTANCE,
  EDGE_FADE_START,
  HALO_INNER_RADIUS,
  PARTICLE_TUNING as tuning,
  SPRITE_STOPS,
  orbInkGrain,
  type OrbAppearance,
  type OrbLayout,
  type OrbPainter,
  type OrbParticle,
} from './orb-model';

const spriteCache = new Map<string, HTMLCanvasElement>();

/** Canvas 2D fallback for the orb's projected Fibonacci sphere. */
export class CoreOrbScene implements OrbPainter {
  #particles: readonly OrbParticle[] = [];
  #sprites: readonly HTMLCanvasElement[] = [];
  #layout?: OrbLayout;
  #appearance?: OrbAppearance;

  constructor(private readonly context: CanvasRenderingContext2D) {}

  resize(layout: OrbLayout): void {
    this.#layout = layout;
    resizeCanvas(
      this.context.canvas,
      layout.width,
      layout.height,
      layout.pixelRatio,
    );
  }

  setParticles(particles: readonly OrbParticle[]): void {
    this.#particles = particles;
  }

  setAppearance(appearance: OrbAppearance): void {
    this.#appearance = appearance;
    this.#sprites = appearance.palette.map((rgb) =>
      particleSprite(rgb, appearance.ink),
    );
  }

  render(
    timeSeconds: number,
    energy: number,
    assembly: number,
    spread: number,
  ): void {
    const layout = this.#layout;
    const appearance = this.#appearance;
    if (!layout || !appearance || layout.half <= 0) return;
    const { width, height, pixelRatio, half, radius, baseSize } = layout;
    const { ink, motion, palette } = appearance;
    const { scale: beadScale, strength } = orbInkGrain(appearance, layout);

    const context = this.context;
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    context.clearRect(0, 0, width, height);
    context.globalCompositeOperation = ink ? 'source-over' : 'lighter';
    const centreX = width / 2;
    const centreY = height / 2;
    const time = timeSeconds * motion.speed;
    const amplitude = motion.amplitude * energy;
    const cosY = Math.cos(time * tuning.rotationY);
    const sinY = Math.sin(time * tuning.rotationY);
    const cosX = Math.cos(time * tuning.rotationX);
    const sinX = Math.sin(time * tuning.rotationX);
    const breathe =
      tuning.breatheBase +
      Math.sin(time * tuning.breatheRate) * tuning.breatheWeight * amplitude;
    if (ink) {
      const glow = context.createRadialGradient(
        centreX,
        centreY,
        radius * HALO_INNER_RADIUS,
        centreX,
        centreY,
        half,
      );
      for (const [offset, alpha] of SPRITE_STOPS.halo)
        glow.addColorStop(offset, rgba(palette[1], alpha * assembly));
      context.fillStyle = glow;
      context.fillRect(0, 0, width, height);
    }

    for (const { x, y, z, seed, swatch, scatterX, scatterY } of this
      .#particles) {
      const wave =
        Math.sin(x * tuning.waveAcross + time * tuning.waveAcrossRateX) *
          Math.cos(y * tuning.waveAcross + time * tuning.waveAcrossRateY) *
          tuning.waveAcrossWeight +
        Math.sin(z * tuning.waveDepth - time * tuning.waveDepthRate) *
          tuning.waveDepthWeight +
        Math.sin(Math.hypot(x, y) * tuning.waveRadial + time) *
          tuning.waveRadialWeight;
      let scale = (1 + wave * amplitude) * breathe;
      if (motion.loosen && seed > tuning.looseSeed)
        scale +=
          (Math.sin(time * tuning.looseRate + seed * tuning.loosePhase) * 0.5 +
            0.5) *
          tuning.looseWeight;
      const rotatedX = x * scale * cosY + z * scale * sinY;
      const rotatedZ = -x * scale * sinY + z * scale * cosY;
      const projectedY = y * scale * cosX - rotatedZ * sinX;
      const depth = y * scale * sinX + rotatedZ * cosX;
      const perspective =
        CAMERA_DISTANCE / (CAMERA_DISTANCE - depth * tuning.perspectiveDepth);
      const offsetX = rotatedX * radius * perspective + scatterX * spread;
      const offsetY = projectedY * radius * perspective + scatterY * spread;
      let alpha = Math.max(
        tuning.twinkleFloor,
        tuning.twinkleBase +
          tuning.twinkleWeight *
            Math.sin(time * tuning.twinkleRate + seed * tuning.twinklePhase),
      );
      alpha *=
        (tuning.shadedAlpha + tuning.depthWeight * ((depth + 1) / 2)) *
        motion.glow;
      alpha *= tuning.scatteredAlpha + tuning.assemblyWeight * assembly;
      const reach = Math.hypot(offsetX, offsetY) / half;
      if (reach > EDGE_FADE_START)
        alpha *= Math.max(0, (1 - reach) / (1 - EDGE_FADE_START));
      if (alpha <= 0) continue;
      const size =
        baseSize * beadScale * (1 + seed * tuning.beadSeedScale) * perspective;
      const sprite = this.#sprites[swatch];
      if (sprite === undefined) continue;
      context.globalAlpha = Math.min(1, alpha * strength);
      context.drawImage(
        sprite,
        centreX + offsetX - size,
        centreY + offsetY - size,
        size * 2,
        size * 2,
      );
    }

    context.globalAlpha = 1;
    context.globalCompositeOperation = 'source-over';
  }
}

function particleSprite(rgb: Rgb, ink: boolean): HTMLCanvasElement {
  const key = `${rgb.join(',')}${ink ? ':ink' : ''}`;
  const cached = spriteCache.get(key);
  if (cached !== undefined) return cached;
  const sprite = document.createElement('canvas');
  sprite.width = 64;
  sprite.height = 64;
  const context = sprite.getContext('2d');
  if (context !== null) {
    const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (const [offset, alpha] of SPRITE_STOPS[ink ? 'ink' : 'light'])
      gradient.addColorStop(offset, rgba(rgb, alpha));
    context.fillStyle = gradient;
    context.fillRect(0, 0, 64, 64);
  }
  spriteCache.set(key, sprite);
  return sprite;
}
