import { projectPoint, camera } from '../camera/view.ts';
import { viewport } from '../camera/viewport.ts';
import { find } from '../elements.ts';
import { percent } from '../geometry.ts';
import { clamp, ease } from '../interpolation.ts';
import {
  clock,
  isBetween,
  isPrepainting,
  pulse,
  rise,
} from '../timeline/clock.ts';
import { AT } from '../timeline/moments.ts';
import { reducedMotion } from '../visitor.ts';
import { revealTime } from '../workflow/light-waves.ts';
import {
  type Step,
  STEP_NAMES,
  type StepName,
  steps,
} from '../workflow/workflow.ts';
import { boardPart } from './board-part.ts';

const EMAIL_START_X = steps.email.x;

const cards = STEP_NAMES.map((name) => {
  const part = boardPart(`step-${name}`);
  const edge = find('.edge', HTMLElement, part.element);
  return { name, step: steps[name] as Step, part, edge };
});

/** Some cards step back while something else needs the room. */
function presence(name: StepName) {
  if (name === 'stop' && clock.position > 30)
    return 0.75 * (1 - rise(30.3, 30.8));
  const covered = pulse(9.5, 10, 11.9, 12.5);
  if (name === 'pack') return 1 - covered * 0.68;
  if (name === 'stop' && viewport.portrait) return 1 - covered * 0.95;
  return 1;
}

/** A card the camera flies past fades before it fills the screen. */
function clearOfCamera({ x, y, width }: Step) {
  const [, , scale] = projectPoint([x + width / 2, y + 30]);
  return clamp((2.4 - scale / camera.zoom) / 0.35);
}

/** It swings up from lying flat. The assistant's step drops in instead. */
function pose(name: StepName, revealed: number) {
  if (name === 'update') {
    const falling =
      clock.position < AT.draftPlaced
        ? 1 - clamp((clock.position - AT.draftPlaced + 0.22) / 0.22) ** 2.4
        : 0;
    return { y: falling * -65 };
  }
  const swing = clamp((clock.position - revealed) / 0.55);
  if (swing >= 1) return {};
  const lying = Math.exp(-5.5 * swing) * Math.cos(swing * 7.5);
  return { z: lying * 26, tilt: lying * -88 };
}

/** The edge flashes as the card comes up, and lights from left to right as it runs. */
function lightEdge(
  { name, step, edge }: (typeof cards)[number],
  revealed: number,
) {
  const { runs } = step;
  const flash = Math.max(
    pulse(revealed, revealed + 0.12, revealed + 0.2, revealed + 0.75),
    name === 'order' ? pulse(13.84, 13.92, 14.1, 14.6) : 0,
  );
  const powered =
    name === 'stock' ||
    clock.position < AT.crashed ||
    clock.position > AT.powerBack;
  const working =
    runs && powered && clock.position >= runs[0]
      ? 1 - rise(runs[1] + 0.02, runs[1] + 0.4)
      : 0;
  const swept = runs ? ease(runs[0], runs[0] + 0.34, clock.position) : 0;
  edge.style.opacity = String(isPrepainting() ? 0 : Math.max(flash, working));
  edge.style.clipPath =
    flash > 0 || swept >= 1
      ? ''
      : `inset(-30px ${percent(100 - 100 * swept)} -30px -30px)`;
}

/** Each state is also painted once behind the cover, on one card. */
function markState({ name, step, part }: (typeof cards)[number]) {
  const early = isPrepainting();
  const { classList } = part.element;
  const isDone =
    step.runs !== undefined &&
    clock.position >= step.runs[1] &&
    clock.position < AT.ending;
  classList.toggle('done', isDone || (early && name === 'shipment'));
  classList.toggle(
    'bad',
    name === 'stock' && (early || isBetween(AT.firstTryFailed, 18.45)),
  );
  classList.toggle(
    'held',
    name === 'approval'
      ? early || isBetween(26.6, 30.3)
      : name === 'pack' && clock.position < 2.6,
  );
  classList.toggle(
    'proposed',
    name === 'update' && clock.position < AT.draftApplied,
  );
}

/** A card shakes when it is run into. */
const shake = (from: number, duration: number, speed: number, reach: number) =>
  isBetween(from, from + duration) && !reducedMotion
    ? Math.sin((clock.position - from) * speed) *
      (1 - (clock.position - from) * 2) *
      reach
    : 0;

function pushedAside(name: StepName) {
  if (name === 'email') return steps.email.x - EMAIL_START_X;
  if (name === 'stock')
    return (
      shake(AT.firstTryFailed, 0.5, 26, 5) +
      shake(AT.secondTryLanded, 0.5, 26, 5)
    );
  if (name === 'approval') return shake(AT.crashed, 0.5, 28, 9);
  return 0;
}

export function renderSteps() {
  const left = 1 - rise(45.3, 46);
  for (const card of cards) {
    const { name, step, part } = card;
    const revealed = revealTime(step);
    const shown =
      name === 'update'
        ? ease(7.36, 7.42, clock.position)
        : ease(revealed, revealed + 0.1, clock.position);
    part.show(
      shown * left * presence(name) * clearOfCamera(step),
      pose(name, revealed),
    );
    lightEdge(card, revealed);
    part.soften(step);
    markState(card);
    part.shift(pushedAside(name));
  }
}
