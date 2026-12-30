import { viewport } from '../camera/viewport.ts';
import { find, findAll, setText } from '../elements.ts';
import { shortAt } from '../geometry.ts';
import { clamp } from '../interpolation.ts';
import { clock, isBetween, pulse, rise } from '../timeline/clock.ts';
import { Drawing, pose, setOpacity } from './drawing.ts';
import { RUNAWAY } from './moments.ts';
import { escapeRoute, messagePlace, spring } from './route.ts';

export const message = new Drawing('runner');
const body = message.shape('.all');
/** Each leg, with the copies that trail it when it runs. */
const legs = message.shapes('.leg').map((leg) =>
  findAll(':scope > g', SVGGElement, leg).map((copy) => ({
    leg: find('path', SVGPathElement, copy),
    shoe: find('.shoe', SVGPathElement, copy),
  })),
);
const eyes = message.shapes('.eyes > g').map((eye) => ({
  eye,
  pupil: find('circle', SVGCircleElement, eye),
}));
const drops = message.shapes('.sweat path');
const ice = message.shape('.ice');
const stamp = message.shape('.stamp');
const verdict = find('text', SVGTextElement, stamp);

/** What it is up to, and the numbers its parts share. */
function mood() {
  const { direction } = escapeRoute();
  const isFrozen = clock.position >= RUNAWAY.frozen;
  const isRunning = clock.position >= RUNAWAY.revsUp && !isFrozen;
  const isCreeping = isBetween(RUNAWAY.tiptoes, RUNAWAY.looksBack);
  return {
    direction,
    isFrozen,
    isRunning,
    isCreeping,
    /** How far it is through its three careful steps, as an angle. */
    creep: isCreeping
      ? ((clock.position - RUNAWAY.tiptoes) /
          (RUNAWAY.looksBack - RUNAWAY.tiptoes)) *
        Math.PI *
        3
      : 0,
    sinceFrozen: clock.position - RUNAWAY.frozen,
    falling: Math.max(0, clock.position - RUNAWAY.falls),
    scale: viewport.portrait ? 0.86 : 1,
  };
}
type Mood = ReturnType<typeof mood>;

/** It rises from behind the tool, creeps, winds up on the spot, then is away. */
function moveBody(now: Mood) {
  const { direction, isFrozen, isRunning, isCreeping, falling } = now;
  const [x, y] = messagePlace(escapeRoute());
  const { revsUp, bolts, peeks, tiptoes, falls } = RUNAWAY;
  const windUp = pulse(revsUp, revsUp + 0.18, bolts, bolts + 0.12);
  const step = isCreeping ? Math.abs(Math.sin(now.creep)) : 0;
  const bob = isRunning ? Math.sin(now.sinceFrozen * 38) * 2.6 : 0;
  message.fade(
    visible(
      clamp((clock.position - peeks) / 0.06) *
        (1 - rise(falls + 0.22, falls + 0.42)),
    ),
  );
  message.place(
    x - direction * windUp * 20,
    y +
      (1 - spring(peeks, 8, 14)) * 46 -
      step * 7 +
      bob +
      falling * falling * 1500,
    clock.position < tiptoes + 0.1 ? 12 : 70,
  );

  const swing = isFrozen
    ? Math.sin(now.sinceFrozen * 17) * Math.exp(-now.sinceFrozen * 5) * 7
    : 0;
  const lean = isRunning
    ? direction * (9 - 20 * windUp)
    : isFrozen
      ? direction * 9 + swing - direction * falling * 70
      : step > 0
        ? direction * -4
        : 0;
  pose(body, { scale: now.scale, angle: lean });
}

const visible = (opacity: number) => (opacity > 0.01 ? opacity : 0);

/** Small careful steps first, then a wheel of legs. */
function moveLegs(now: Mood) {
  const { direction, isFrozen, isRunning, isCreeping } = now;
  const hasSetOff = isRunning || isFrozen;
  const phase = isFrozen
    ? 0
    : isRunning
      ? now.sinceFrozen * 46
      : isCreeping
        ? now.creep
        : Math.PI * 0.5;
  const stride = hasSetOff ? 21 : isCreeping ? 9 : 0;
  const lift = isCreeping ? 8 : 0;
  legs.forEach((copies, side) => {
    copies.forEach(({ leg, shoe }, copy) => {
      const isTrail = copy > 0;
      const opacity = isTrail ? (isRunning ? 0.34 / copy : 0) : 1;
      setOpacity(leg, opacity);
      setOpacity(shoe, opacity);
      if (opacity === 0) return;
      const turn = phase + side * Math.PI - (isRunning ? copy * 0.55 : 0);
      const hip = (side === 0 ? -13 : 13) * (hasSetOff ? 0.55 : 1);
      const footX = hip + direction * Math.cos(turn) * stride;
      const footY = hasSetOff
        ? 48 + Math.sin(turn) * 11
        : 52 - Math.max(0, Math.sin(turn)) * lift;
      const kneeX = (hip + footX) / 2 + direction * 7;
      const kneeY = (24 + footY) / 2 - 1;
      leg.setAttribute(
        'd',
        `M${String(hip)} 25L${shortAt(kneeX, kneeY)}L${shortAt(footX, footY)}`,
      );
      const sole = (x: number, y: number) =>
        shortAt(footX + direction * x, footY + y);
      shoe.setAttribute(
        'd',
        `M${sole(-6, -4)}L${sole(3, -4)}Q${sole(15, -3)} ${sole(15, 5)}L${sole(-6, 5)}Z`,
      );
    });
  });
}

/** Up first, back at the orb, then only where it is going. */
function moveEyes({ direction, isFrozen }: Mood) {
  const { looksBack, revsUp, peeks, tiptoes } = RUNAWAY;
  const back = pulse(looksBack, looksBack + 0.07, revsUp - 0.06, revsUp);
  const blink = pulse(39.62, 39.65, 39.67, 39.7);
  const glance = Math.sign(Math.sin((clock.position - looksBack) * 21) + 0.35);
  const gaze = isFrozen
    ? 0
    : clock.position < tiptoes
      ? Math.sin((clock.position - peeks) * 20)
      : back > 0
        ? -direction * glance * back
        : direction;
  const scale = isFrozen ? 1.22 : 1 + 0.1 * back;
  eyes.forEach(({ eye, pupil }, side) => {
    pose(eye, {
      x: direction * 34 + (side === 0 ? -10 : 10),
      y: -29 - back * 3,
      scale,
      scaleY: scale * (1 - 0.9 * blink),
    });
    pose(pupil, {
      x: gaze * 3.6,
      y: isFrozen ? 0 : 1,
      scale: isFrozen ? 0.55 : 1,
    });
  });
}

function shedSweat({ direction, isRunning }: Mood) {
  const isSweating = isRunning && clock.position > RUNAWAY.bolts;
  drops.forEach((drop, index) => {
    const share = ((clock.position - RUNAWAY.bolts) * 3 + index / 3) % 1;
    setOpacity(drop, isSweating ? 1 - share : 0);
    if (isSweating)
      pose(drop, {
        x: direction * (18 - share * 66 - index * 9),
        y: -38 - Math.sin(share * 2.6) * 20 + index * 4,
        angle: direction * 50,
        scale: 0.9,
      });
  });
}

/** Frozen in one go. */
function freeze({ isFrozen, sinceFrozen }: Mood) {
  setOpacity(ice, isFrozen ? 1 : 0);
  if (isFrozen)
    pose(ice, {
      scale:
        1 - Math.exp(-sinceFrozen * 26) * Math.cos(sinceFrozen * 34) * 0.45,
    });
}

/** Then stamped, and the stamp turns over once Sam has decided. */
function stampIt({ direction, falling, scale }: Mood) {
  const { stamped, refused } = RUNAWAY;
  const landing = clamp((clock.position - stamped) / 0.13);
  const since = clock.position - stamped - 0.13;
  const jolt = since > 0 ? Math.sin(since * 30) * Math.exp(-since * 9) : 0;
  const turning =
    clock.position < refused
      ? 1
      : Math.abs(Math.cos(clamp((clock.position - refused) / 0.16) * Math.PI));
  const size = scale * (1.1 - jolt * 0.12);
  setOpacity(stamp, clock.position < stamped ? 0 : clamp(landing * 3));
  pose(stamp, {
    y: -62 * scale - (1 - landing ** 2) * 90 + jolt * 3,
    angle: -4 * direction + jolt * 5 - direction * falling * 50,
    scale: size,
    scaleY: size * turning,
  });
  setText(
    verdict,
    clock.position < refused + 0.08 ? 'Needs approval' : 'Refused by Sam',
  );
}

export function renderMessage() {
  const now = mood();
  moveBody(now);
  moveLegs(now);
  moveEyes(now);
  shedSweat(now);
  freeze(now);
  stampIt(now);
}
