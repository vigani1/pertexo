import { LIGHT_WAVES } from '../board/light-waves.js';
import { focalPlane } from '../camera/focus.js';
import { camera, projectPoint } from '../camera/view.js';
import { viewport } from '../camera/viewport.js';
import { clock, pointer, pulse, reducedMotion, storyEase } from '../clock.js';
import {
  TAU,
  clamp,
  ease,
  interpolateKeys,
  mix,
  mixVector,
} from '../interpolation.js';
import { REJOIN, SPLIT } from './orb-layout.js';
import { LIGHT_BURSTS, ORB_IMPACTS, SEARCHLIGHT_KEYS } from './orb-lighting.js';
import { sampleOrbPath } from './orb-path.js';

const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255); // the app's own --core colours; it has none for an uncertain call, so that one takes --warning
const ORB_PALETTES = {
  live: ['#00e5ff', '#c3f5ff', '#d0bcff'],
  fail: ['#ff7a70', '#ffb4ab', '#d0bcff'],
  wait: ['#b9a2ff', '#c3f5ff', '#d0bcff'],
  good: ['#b2bcbf', '#c3f5ff', '#00e5ff'],
  warn: ['#f3c677', '#ffe6b8', '#d0bcff'],
};
for (const k in ORB_PALETTES) ORB_PALETTES[k] = ORB_PALETTES[k].map(hex);
const PALETTE_SHINE = {
  live: 1.15,
  fail: 1.55,
  wait: 1.35,
  good: 1.35,
  warn: 1.5,
};
const ORB_FORMS = [
  [0, 0],
  [17.25, 2, 17.65],
  [19.35, 0, 19.7],
  [26.75, 1, 27.3],
  [30.15, 0, 30.5],
  [50.4, 5, 51.1],
  [52.85, 0, 53.5],
];
const PALETTE_CHANGES = [
  [0, 'live'],
  [17.15, 'fail', 17.3],
  [18.45, 'live', 18.7],
  [26.8, 'wait', 27.3],
  [30.15, 'live', 30.5],
  [45.4, 'good', 46],
  [48.1, 'live', 48.7],
  [50.3, 'warn', 50.9],
  [52.8, 'live', 53.5],
];
function orbNow() {
  const { x, y, r } = sampleOrbPath();
  const orb = {
    x,
    y,
    r,
    energy: 1,
    gap: 0.16,
    param: 1,
    glow: 0,
    apart: 0,
    haze: clamp(focalPlane.current.orb),
    dust:
      (1 - pulse(21.6, 21.8, 25.8, 26.2) * 0.85) * clamp(clock.position / 0.6),
  };
  if (clock.position < 0.4 || clock.position > 54.6)
    orb.r *= 1 + 0.012 * Math.sin(clock.elapsed * 1.1);
  let f = 0;
  ORB_FORMS.forEach((s, j) => {
    if (clock.position >= s[0]) f = j;
  });
  const now = ORB_FORMS[f],
    prev = ORB_FORMS[Math.max(0, f - 1)];
  orb.from = prev[1];
  orb.to = now[1];
  orb.k = f ? clamp((clock.position - now[0]) / (now[2] - now[0])) : 1;
  let c = 0;
  PALETTE_CHANGES.forEach((s, j) => {
    if (clock.position >= s[0]) c = j;
  });
  const cu = c
    ? ease(PALETTE_CHANGES[c][0], PALETTE_CHANGES[c][2], clock.position)
    : 1;
  orb.c = ORB_PALETTES[PALETTE_CHANGES[Math.max(0, c - 1)][1]].map((v, j) =>
    mixVector(v, ORB_PALETTES[PALETTE_CHANGES[c][1]][j], cu),
  );
  if (orb.to === 2 || orb.from === 2)
    orb.param =
      clock.position < 17.3
        ? 0
        : clock.position < 18.5
          ? mix(0, 0.333, storyEase(17.25, 17.6))
          : mix(0.333, 0.667, ease(18.5, 19.2, clock.position)); // the first try used up, then the second
  if (orb.to === 5 || orb.from === 5) {
    orb.param = 1.15 * Math.min(1, orb.k * 1.2);
    if (orb.from === 5) orb.param = 1.15;
    orb.apart =
      orb.param * (orb.to === 5 ? ease(0, 1, orb.k) : 1 - ease(0, 1, orb.k));
  }
  // its light: out when the server goes, a flicker, then awake
  const wake =
    storyEase(24.4, 24.54) *
    (0.45 +
      0.25 * Math.sin(clock.position * 90) * (1 - storyEase(24.5, 24.7)) +
      0.3 * storyEase(24.55, 24.8));
  orb.roll = -7.1 * storyEase(21.65, 22.9);
  orb.light =
    clock.position < 21.4
      ? 1
      : clock.position < 24.4
        ? 1 -
          (pulse(21.44, 21.48, 21.52, 21.56) * 0.7 + storyEase(21.6, 21.76)) *
            0.86
        : clock.position < 25.8
          ? Math.max(0.14, wake)
          : mix(wake, 1, storyEase(25.8, 26));
  const hit = clock.position - 17.15;
  if (hit > 0 && hit < 0.5 && !reducedMotion)
    orb.x += Math.sin(hit * 42) * (1 - hit * 2) * 3 * camera.view.z;
  const push = pulse(16.2, 16.6, 17.1, 17.15);
  if (push && !reducedMotion)
    orb.x += Math.sin(clock.elapsed * 46) * 1.1 * push * camera.view.z; // straining against a step that won't answer
  let s0 = 0;
  PALETTE_CHANGES.forEach((s, j) => {
    if (clock.position >= s[0]) s0 = j;
  });
  const now_ = PALETTE_CHANGES[s0][1],
    was = PALETTE_CHANGES[Math.max(0, s0 - 1)][1];
  orb.shine = mix(PALETTE_SHINE[was], PALETTE_SHINE[now_], cu);
  orb.loose = mix(+(was === 'fail'), +(now_ === 'fail'), cu) * 0.8;
  // it sees stars from the bump until it wakes
  orb.daze = [
    storyEase(21.43, 21.8),
    clock.elapsed * 3.3,
    clamp((clock.position - 24.5) / 0.34),
    0.17 + 0.13 * Math.sin(clock.elapsed * 2.3),
  ];
  if (clock.position < 21.4 || clock.position > 24.9) orb.daze[0] = 0;
  if (orb.daze[0] && !reducedMotion)
    orb.x +=
      Math.sin(clock.elapsed * 5.2) *
      0.06 *
      orb.r *
      (1 - storyEase(24.3, 24.5));
  orb.glow =
    (clock.position < 0.5 || clock.position > 53.8 ? 0.17 : 0.24) * orb.light;
  // it dozes: a slow breath, a little less light, while the sun goes round
  const nap = pulse(27.95, 28.4, 29.86, 29.98);
  orb.sun = TAU * 3 * storyEase(28.05, 29.65);
  if (nap && !reducedMotion) {
    const b = Math.sin(clock.elapsed * 2.1);
    orb.r *= 1 + 0.03 * b * nap;
    orb.y += (5 + 2 * b) * nap * camera.view.z;
    orb.light *= 1 - 0.3 * nap;
    orb.roll += 0.55 * nap;
  }
  // it breathes in, and is two hundred
  orb.many =
    clock.position > SPLIT && clock.position < REJOIN
      ? clock.position - SPLIT
      : 0;
  if (clock.position > 32.2 && clock.position <= SPLIT)
    orb.r *= 1 + 0.28 * storyEase(32.2, SPLIT);
  if (orb.many) {
    const back = storyEase(34.2, 34.78);
    orb.r *= Math.max(
      1.28 * (1 - storyEase(SPLIT, SPLIT + 0.1)),
      back * (1 + 0.22 * Math.sin(back * Math.PI)),
    );
    orb.glow *= Math.max(1 - storyEase(SPLIT, SPLIT + 0.2), back);
  }
  const g = ORB_IMPACTS.find(
      (e) => clock.position >= e[0] && clock.position < e[0] + 0.2,
    ),
    s =
      g && !reducedMotion
        ? Math.sin(((clock.position - g[0]) / 0.2) * Math.PI) *
          (1 - (clock.position - g[0]) / 0.2) *
          g[2]
        : 0;
  orb.squash = g ? [g[1] * s, -g[1] * s] : [0, 0];
  const aimed =
    clock.position > 24.42 && clock.position < 26.1
      ? projectPoint(
          interpolateKeys(SEARCHLIGHT_KEYS, 'x', clock.position),
          interpolateKeys(SEARCHLIGHT_KEYS, 'y', clock.position),
        )
      : null;
  orb.aim = aimed;
  orb.beam = aimed
    ? [
        aimed[0],
        aimed[1],
        92 * aimed[2],
        pulse(24.45, 24.56, 25.8, 26.05) *
          (clock.position < 24.7
            ? 0.55 + 0.45 * Math.sin(clock.position * 90)
            : 1),
      ]
    : [0, 0, 1, 0];
  const seen = aimed ?? [orb.x, orb.y];
  orb.hole = [
    seen[0],
    seen[1],
    (Math.max(viewport.width, viewport.height) / 430) *
      Math.exp(Math.max(0, clock.position - 25.82) ** 1.3 * 6),
    clock.position > 24.4 && clock.position < 26.4
      ? storyEase(24.42, 24.55) * (1 - storyEase(26.2, 26.4))
      : 0,
  ];
  const v = LIGHT_WAVES.find(
    (e) => clock.position >= e[0] && clock.position < e[0] + e[3],
  );
  orb.wave = v
    ? [
        v[1],
        v[2],
        (v[4] * (clock.position - v[0])) / v[3],
        (1 - ((clock.position - v[0]) / v[3]) ** 3) * v[5],
      ]
    : [0, 0, 0, 0];
  const far = clock.position < 1 || clock.position > 53.2 ? 0 : 0.6;
  orb.shade = [
    orb.x + orb.r * (0.55 + 1.1 * Math.sin(orb.sun)),
    orb.y + orb.r * 1.05,
    orb.r * 2,
    orb.many && orb.r < 8 ? 0 : far,
  ];
  const lit = LIGHT_BURSTS.find(
      (e) => clock.position >= e[0] && clock.position < e[0] + 0.75,
    ),
    left = lit ? 1 - (clock.position - lit[0]) / 0.75 : 0,
    from = lit && lit[1]();
  orb.burst = lit
    ? [
        from[0],
        from[1],
        lit[2] * (0.7 + 0.5 * (1 - left ** 3)) * from[2],
        left ** 2.2,
      ]
    : [0, 0, 0, 0];
  orb.x +=
    pointer.smoothed[0] *
    (clock.position < 1 || clock.position > 53.8 ? 10 : 0);
  orb.y -=
    pointer.smoothed[1] * (clock.position < 1 || clock.position > 53.8 ? 6 : 0);
  orb.touch = [0, 0, 0, 0]; // cover.js: only up close
  return orb;
}

export { orbNow };
