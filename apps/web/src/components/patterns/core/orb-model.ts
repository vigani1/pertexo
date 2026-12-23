import { readTokenColor, type Rgb } from '@/lib/canvas-scene';

export type CoreOrbState = 'live' | 'idle' | 'waiting' | 'failed' | 'succeeded';

type Motion = Readonly<{
  speed: number;
  amplitude: number;
  loosen: boolean;
  glow: number;
}>;

const MOTION: Record<CoreOrbState, Motion> = {
  live: { speed: 1, amplitude: 1, loosen: false, glow: 1 },
  idle: { speed: 0.6, amplitude: 0.4, loosen: false, glow: 1.15 },
  waiting: { speed: 0.45, amplitude: 0.55, loosen: false, glow: 1.3 },
  failed: { speed: 0.35, amplitude: 0.7, loosen: true, glow: 1.55 },
  succeeded: { speed: 0.5, amplitude: 0.45, loosen: false, glow: 1.25 },
};

const PALETTE_TOKENS: Record<CoreOrbState, readonly [string, string, string]> =
  {
    live: ['--core-live', '--core-glint', '--core-accent'],
    idle: ['--core-live', '--core-glint', '--core-accent'],
    waiting: ['--core-waiting', '--core-glint', '--core-accent'],
    failed: ['--core-failed', '--core-failed-glint', '--core-accent'],
    succeeded: ['--core-succeeded', '--core-glint', '--core-live'],
  };

const FALLBACK_RGB: Rgb = [0, 229, 255];
const MAX_PARTICLES = 2400;
const MAX_PARTICLE_SIZE = 3.2;
const SMALL_CORE_SIZE = 140;
export const CAMERA_DISTANCE = 2.5;
export const EDGE_FADE_START = 0.85;
export const ASSEMBLY_SECONDS = 1.5;
export const HALO_INNER_RADIUS = 0.2;

export const PARTICLE_TUNING = {
  rotationY: 0.1,
  rotationX: 0.05,
  waveAcross: 2,
  waveAcrossRateX: 1.5,
  waveAcrossRateY: 1.2,
  waveAcrossWeight: 0.15,
  waveDepth: 3,
  waveDepthRate: 2,
  waveDepthWeight: 0.1,
  waveRadial: 4,
  waveRadialWeight: 0.05,
  breatheBase: 0.95,
  breatheRate: 0.5,
  breatheWeight: 0.05,
  looseSeed: 0.8,
  looseRate: 1.3,
  loosePhase: 40,
  looseWeight: 0.45,
  perspectiveDepth: 0.9,
  twinkleFloor: 0.06,
  twinkleBase: 0.35,
  twinkleWeight: 0.55,
  twinkleRate: 2,
  twinklePhase: 10,
  shadedAlpha: 0.35,
  depthWeight: 0.65,
  scatteredAlpha: 0.25,
  assemblyWeight: 0.75,
  beadSeedScale: 1.2,
} as const;

export const SPRITE_STOPS = {
  light: [
    [0, 1],
    [0.22, 0.85],
    [0.44, 0.14],
    [0.75, 0.025],
    [1, 0],
  ],
  ink: [
    [0, 1],
    [0.34, 0.95],
    [0.52, 0.42],
    [0.74, 0.08],
    [1, 0],
  ],
  halo: [
    [0, 0.2],
    [0.6, 0.08],
    [1, 0],
  ],
} as const;

export type OrbAppearance = Readonly<{
  motion: Motion;
  palette: readonly [Rgb, Rgb, Rgb];
  ink: boolean;
}>;

export type OrbLayout = Readonly<{
  width: number;
  height: number;
  pixelRatio: number;
  half: number;
  radius: number;
  baseSize: number;
  count: number;
  dense: boolean;
}>;

export type OrbParticle = Readonly<{
  x: number;
  y: number;
  z: number;
  seed: number;
  swatch: number;
  scatterX: number;
  scatterY: number;
}>;

export interface OrbPainter {
  resize(layout: OrbLayout): void;
  setParticles(particles: readonly OrbParticle[]): void;
  setAppearance(appearance: OrbAppearance): void;
  render(time: number, energy: number, assembly: number, spread: number): void;
}

export function readOrbAppearance(state: CoreOrbState): OrbAppearance {
  const [primary, glint, accent] = PALETTE_TOKENS[state];
  return {
    motion: MOTION[state],
    palette: [
      readTokenColor(primary, FALLBACK_RGB),
      readTokenColor(glint, FALLBACK_RGB),
      readTokenColor(accent, FALLBACK_RGB),
    ],
    ink:
      getComputedStyle(document.documentElement)
        .getPropertyValue('--canvas-composite')
        .trim() === 'source-over',
  };
}

export function orbLayout(
  width: number,
  height: number,
  pixelRatio: number,
): OrbLayout {
  const size = Math.min(width, height);
  const half = size / 2;
  const radius = half * 0.72;
  return {
    width,
    height,
    pixelRatio,
    half,
    radius,
    baseSize: Math.min(MAX_PARTICLE_SIZE, Math.max(1.1, radius / 34)),
    count: particleCountFor(size),
    dense: size > SMALL_CORE_SIZE,
  };
}

export function orbInkGrain({ ink }: OrbAppearance, { dense }: OrbLayout) {
  // Dense shells need finer beads. Small Cores need stronger beads to read.
  if (!ink) return { scale: 1, strength: 1 };
  return dense ? { scale: 0.6, strength: 1 } : { scale: 1, strength: 1.35 };
}

export function createOrbParticles(count: number): OrbParticle[] {
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  // Keep the assembly offsets with the seeds, so starting the animation only
  // changes how far they spread and never needs a new GPU upload.
  const points = Array.from({ length: count }, (_, index) => {
    const y = 1 - (2 * (index + 0.5)) / count;
    const ring = Math.sqrt(1 - y * y);
    const theta = goldenAngle * index;
    const pick = Math.random();
    return {
      x: Math.cos(theta) * ring,
      y,
      z: Math.sin(theta) * ring,
      seed: Math.random(),
      swatch: particleSwatch(pick),
    };
  });
  return points.map((point) => {
    const angle = Math.random() * Math.PI * 2;
    const radius = 0.35 + Math.random() * 0.9;
    return {
      ...point,
      scatterX: Math.cos(angle) * radius,
      scatterY: Math.sin(angle) * radius,
    };
  });
}

function particleCountFor(cssSize: number): number {
  if (cssSize <= 48) return 150;
  if (cssSize <= SMALL_CORE_SIZE) return 520;
  return Math.min(MAX_PARTICLES, Math.round(1400 * (cssSize / 180) ** 1.6));
}

function particleSwatch(pick: number): number {
  if (pick < 0.68) return 0;
  return pick < 0.88 ? 1 : 2;
}
