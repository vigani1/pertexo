import { setBoardHtml } from '../board/board-elements.js';
import { runawayArtwork } from '../board/board-markup.js';
import { AGENT_ORB_POSITION } from '../board/workflow-layout.js';
import { viewport } from '../camera/viewport.js';
import { clock, pulse, storyEase } from '../clock.js';
import { clamp, ease, mix, mixVector } from '../interpolation.js';
import { SHARDS } from './runaway-artwork.js';
import {
  BOLT,
  DRAW,
  FALL,
  FIRE_TOY,
  FREEZE_MESSAGE,
  HOLSTER,
  LOOK,
  PEEK,
  REFUSED,
  REV,
  STAMP,
  TIPTOE,
} from './runaway-timing.js';

const escapeRoute = () =>
  viewport.portrait
    ? {
        dir: 1,
        from: [1700, 226],
        creep: [1722, 226],
        bend: [1850, 318],
        to: [1908, 266],
        gun: [1680, 36],
      }
    : {
        dir: -1,
        from: [1668, 140],
        creep: [1572, 126],
        bend: [1330, 160],
        to: [1384, -116],
        gun: [1712, -126],
      };
const { runner, arm, gun, shot, artwork } = runawayArtwork;
const put = (e, x, y, s = 1, a = 0, sy = s) =>
  e.setAttribute(
    'transform',
    `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${a.toFixed(2)}) scale(${s.toFixed(3)} ${sy.toFixed(3)})`,
  );
const curve = (a, b, c, u) =>
  [0, 1].map(
    (k) => (1 - u) ** 2 * a[k] + 2 * u * (1 - u) * b[k] + u * u * c[k],
  );
const spring = (a, k = 7, f = 15) =>
  clock.position < a
    ? 0
    : 1 -
      Math.exp(-(clock.position - a) * k) * Math.cos((clock.position - a) * f);
function whereRunner(e) {
  const u = clamp((clock.position - BOLT) / (FREEZE_MESSAGE - BOLT));
  if (clock.position < BOLT)
    return mixVector(e.from, e.creep, ease(TIPTOE, LOOK, clock.position));
  return curve(e.creep, e.bend, e.to, u ** 1.35);
}
function showRunawayElement(e, o, x, y, z) {
  const v = o > 0.01 ? o : 0;
  if (e.storyOpacity !== v) {
    e.storyOpacity = v;
    e.style.visibility = v ? 'visible' : 'hidden';
    e.style.opacity = v;
  }
  if (v)
    e.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,${z}px)`;
}
function animateRunawayMessage(early) {
  if (early) {
    for (const e of [runner, arm, gun, shot])
      if (e.storyOpacity !== 0.012) {
        e.storyOpacity = 0.012;
        e.style.visibility = 'visible';
        e.style.opacity = 0.012;
        e.style.transform = '';
      }
    setBoardHtml(artwork.word, 'Needs approval');
    return;
  }
  if (clock.position < PEEK || clock.position > 44) {
    for (const e of [runner, arm, gun, shot]) showRunawayElement(e, 0);
    return;
  }
  const e = escapeRoute(),
    D = e.dir,
    ice = clock.position >= FREEZE_MESSAGE,
    [x, y] = whereRunner(e),
    drop = Math.max(0, clock.position - FALL),
    up = spring(PEEK, 8, 14),
    run = clock.position >= REV;
  // where it is: rising from behind the tool, creeping, winding up on the spot, then away
  const wind = pulse(REV, REV + 0.18, BOLT, BOLT + 0.12),
    creep =
      clock.position > TIPTOE && clock.position < LOOK
        ? Math.abs(
            Math.sin(
              ((clock.position - TIPTOE) / (LOOK - TIPTOE)) * Math.PI * 3,
            ),
          )
        : 0,
    bob =
      run && !ice ? Math.sin((clock.position - FREEZE_MESSAGE) * 38) * 2.6 : 0;
  const scale = viewport.portrait ? 0.86 : 1,
    hang = ice
      ? Math.sin((clock.position - FREEZE_MESSAGE) * 17) *
        Math.exp(-(clock.position - FREEZE_MESSAGE) * 5) *
        7
      : 0;
  showRunawayElement(
    runner,
    clamp((clock.position - PEEK) / 0.06) *
      (1 - storyEase(FALL + 0.22, FALL + 0.42)),
    x - D * wind * 20,
    y + (1 - up) * 46 - creep * 7 + bob + drop * drop * 1500,
    clock.position < TIPTOE + 0.1 ? 12 : 70,
  );
  put(
    artwork.all,
    0,
    0,
    scale,
    (run && !ice ? D * (9 - 20 * wind) : 0) +
      (ice ? D * 9 + hang + drop * 70 * -D : 0) +
      (creep ? D * -4 : 0),
  );
  // legs: small careful steps first, then a wheel of them
  const phase = ice
      ? 0
      : run
        ? (clock.position - FREEZE_MESSAGE) * 46
        : clock.position > TIPTOE && clock.position < LOOK
          ? ((clock.position - TIPTOE) / (LOOK - TIPTOE)) * Math.PI * 3
          : Math.PI * 0.5,
    wide = run ? 21 : clock.position > TIPTOE && clock.position < LOOK ? 9 : 0,
    high = run ? 11 : 8;
  artwork.legs.forEach((copies, i) =>
    copies.forEach(([leg, shoe], j) => {
      const q = phase + i * Math.PI - j * 0.55 * (run && !ice ? 1 : 0),
        hx = (i ? 13 : -13) * (run ? 0.55 : 1),
        fx = hx + D * Math.cos(q) * wide,
        fy =
          27 +
          25 -
          (run ? 4 : 0) +
          (run
            ? Math.sin(q) * high
            : -Math.max(0, Math.sin(q)) * (wide ? high : 0)),
        kx = (hx + fx) / 2 + D * 7,
        ky = (24 + fy) / 2 - 1;
      const o = j ? (run && !ice ? 0.34 / j : 0) : 1;
      leg.style.opacity = shoe.style.opacity = o;
      if (!o) return;
      leg.setAttribute(
        'd',
        `M${hx} 25L${kx.toFixed(1)} ${ky.toFixed(1)}L${fx.toFixed(1)} ${fy.toFixed(1)}`,
      );
      const s = (a, b) => `${(fx + D * a).toFixed(1)} ${(fy + b).toFixed(1)}`;
      shoe.setAttribute(
        'd',
        `M${s(-6, -4)}L${s(3, -4)}Q${s(15, -3)} ${s(15, 5)}L${s(-6, 5)}Z`,
      );
    }),
  );
  // eyes: up first, back at the orb, then only where it is going
  const back = pulse(LOOK, LOOK + 0.07, REV - 0.06, REV),
    blink = pulse(39.62, 39.65, 39.67, 39.7),
    gaze = ice
      ? 0
      : clock.position < TIPTOE
        ? Math.sin((clock.position - PEEK) * 20)
        : back
          ? -D * Math.sign(Math.sin((clock.position - LOOK) * 21) + 0.35) * back
          : D;
  artwork.eyes.forEach((g, i) => {
    put(
      g,
      D * 34 + (i ? 10 : -10),
      -29 - back * 3,
      ice ? 1.22 : 1 + 0.1 * back,
      0,
      (ice ? 1.22 : 1 + 0.1 * back) * (1 - 0.9 * blink),
    );
    put(g.lastChild, gaze * 3.6, ice ? 0 : 1, ice ? 0.55 : 1);
  });
  artwork.sweat.forEach((s, i) => {
    const u = ((clock.position - BOLT) * 3 + i / 3) % 1,
      on = run && !ice && clock.position > BOLT;
    s.style.opacity = on ? 1 - u : 0;
    if (on)
      put(
        s,
        D * (18 - u * 66) - D * i * 9,
        -38 - Math.sin(u * 2.6) * 20 + i * 4,
        0.9,
        D * 50,
      );
  });
  // frozen in one go, then stamped
  const set = ice
    ? 1 -
      Math.exp(-(clock.position - FREEZE_MESSAGE) * 26) *
        Math.cos((clock.position - FREEZE_MESSAGE) * 34) *
        0.45
    : 0;
  artwork.ice.style.opacity = ice ? 1 : 0;
  if (ice) put(artwork.ice, 0, 0, set);
  const come = clamp((clock.position - STAMP) / 0.13),
    land =
      clock.position > STAMP + 0.13
        ? Math.sin((clock.position - STAMP - 0.13) * 30) *
          Math.exp(-(clock.position - STAMP - 0.13) * 9)
        : 0,
    flip =
      clock.position < REFUSED
        ? 1
        : Math.abs(
            Math.cos(clamp((clock.position - REFUSED) / 0.16) * Math.PI),
          ),
    s = scale * (1.1 - land * 0.12);
  artwork.stamp.style.opacity = clock.position < STAMP ? 0 : clamp(come * 3);
  put(
    artwork.stamp,
    0,
    -62 * scale - (1 - come ** 2) * 90 + land * 3,
    s,
    -4 * D + land * 5 + drop * 50 * -D,
    s * flip,
  );
  setBoardHtml(
    artwork.word,
    clock.position < REFUSED + 0.08 ? 'Needs approval' : 'Refused by Sam',
  );
  // a hand comes out from behind the orb on a long rubber arm, follows the noise, fires once, twirls the gun and is gone. The orb itself never turns round.
  const [gx, gy] = e.gun,
    S = viewport.portrait ? 0.92 : 1.22,
    flipY = D,
    spin = ease(HOLSTER, HOLSTER + 0.3, clock.position),
    back2 = storyEase(HOLSTER + 0.28, HOLSTER + 0.54) ** 1.4,
    out = Math.max(0, spring(DRAW, 10, 16) * (1 - back2)),
    k = clamp(out, 0, 1.25),
    kick =
      clock.position > FIRE_TOY
        ? Math.exp(-(clock.position - FIRE_TOY) * 8.5) *
          Math.sin(
            (Math.min(1, (clock.position - FIRE_TOY) * 28) * Math.PI) / 2,
          )
        : 0;
  const turnBy = (a, x, y) => [
      Math.cos(a) * x - Math.sin(a) * y,
      Math.sin(a) * x + Math.cos(a) * y,
    ],
    place = (a, x, y) => turnBy(a, x * S, y * S * -flipY);
  let aim = Math.atan2(y - gy, x - gx) - Math.PI;
  for (let i = 0; i < 3; i++) {
    const o = place(aim, 0, -33);
    aim = Math.atan2(y - gy - o[1], x - gx - o[0]) - Math.PI;
  } // the barrel, not the grip, points at it
  const tilt =
      aim +
      flipY *
        (-kick * 0.42 +
          (1 - clamp((clock.position - DRAW) / 0.3)) * 1.5 +
          back2 * 0.9),
    push = turnBy(aim, kick * 30, 0),
    px = mix(AGENT_ORB_POSITION[0], gx, k) + push[0],
    py = mix(AGENT_ORB_POSITION[1], gy, k) + push[1],
    size = S * Math.min(1.06, out ** 0.7);
  const held = clock.position > DRAW && clock.position < HOLSTER + 0.54;
  showRunawayElement(gun, held ? 1 : 0, px, py, 66);
  showRunawayElement(arm, held ? 1 : 0, 0, 0, 62);
  if (held) {
    artwork.turn.setAttribute(
      'transform',
      `rotate(${((tilt * 180) / Math.PI).toFixed(2)}) scale(${size.toFixed(3)} ${(size * -flipY).toFixed(3)})`,
    );
    artwork.toy.setAttribute(
      'transform',
      `rotate(${(spin * 720).toFixed(1)} -12 -7)`,
    );
    artwork.pull.setAttribute(
      'transform',
      `translate(${(5 * pulse(FIRE_TOY - 0.1, FIRE_TOY, FIRE_TOY + 0.12, FIRE_TOY + 0.25)).toFixed(2)} 0)`,
    );
    const c = turnBy(tilt, 49 * size, 38 * size * -flipY),
      W = [px + c[0], py + c[1]],
      o = [AGENT_ORB_POSITION[0] + D * 8, AGENT_ORB_POSITION[1] - 8],
      n = turnBy(tilt, 0.72, 0.7 * -flipY),
      reach = Math.hypot(W[0] - o[0], W[1] - o[1]) * 0.62,
      sway =
        Math.sin((clock.position - DRAW) * 19) *
          Math.exp(-(clock.position - DRAW) * 4) *
          16 +
        kick * 22;
    const bow = `M${o[0].toFixed(1)} ${o[1].toFixed(1)}C${(o[0] + D * reach * 0.2 + sway).toFixed(1)} ${(o[1] - reach * 0.75).toFixed(1)} ${(W[0] + n[0] * reach).toFixed(1)} ${(W[1] + n[1] * reach + sway).toFixed(1)} ${W[0].toFixed(1)} ${W[1].toFixed(1)}`;
    artwork.arm.forEach((q) => q.setAttribute('d', bow));
  }
  artwork.flash.style.opacity =
    clock.position > FIRE_TOY && clock.position < FIRE_TOY + 0.09 ? 1 : 0;
  // the shot, and what flies off when it lands
  const live =
    clock.position > FIRE_TOY && clock.position < FREEZE_MESSAGE + 0.5;
  showRunawayElement(shot, live ? 1 : 0, 0, 0, 80);
  if (live) {
    const m = place(aim, -112, -33),
      mx = gx + m[0],
      my = gy + m[1],
      len = Math.hypot(x - mx, y - my),
      n = [(x - mx) / len, (y - my) / len],
      h0 = 0,
      q = clamp((clock.position - FIRE_TOY) / (FREEZE_MESSAGE - FIRE_TOY)),
      a = mix(h0, len, clamp(q * 1.5 - 0.5)),
      b = mix(h0, len, q),
      r = 1 - storyEase(FREEZE_MESSAGE, FREEZE_MESSAGE + 0.1);
    artwork.ray.forEach((l) => {
      l.setAttribute(
        'd',
        `M${mx + n[0] * a} ${my + n[1] * a}L${mx + n[0] * b} ${my + n[1] * b}`,
      );
      l.style.opacity = r;
    });
    const v = 1 - (1 - clamp((clock.position - FREEZE_MESSAGE) / 0.45)) ** 3;
    artwork.bits.forEach((c, i) => {
      const [dx, dy] = SHARDS[i];
      c.style.opacity = ice ? 1 - v ** 2 : 0;
      put(
        c,
        x + dx * (60 + v * 78),
        y + dy * (34 + v * 56) + v * v * 18,
        1 - 0.5 * v,
        i * 50 + v * 210,
      );
    });
  }
}

export { animateRunawayMessage };
