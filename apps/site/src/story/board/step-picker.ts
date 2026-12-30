import { clamp, mix } from '../interpolation.ts';
import { clock, isPrepainting, pulse, rise } from '../timeline/clock.ts';
import {
  type ChoiceGroup,
  CHOICE_GROUPS,
  choicePlace,
  type StepChoice,
  STEP_CHOICES,
} from '../workflow/step-choices.ts';
import { type BoardPart, boardParts } from './board-part.ts';

/** How a group of choices comes, is looked through, and goes. */
interface Manner {
  /** When the first one comes and when it goes, and how far apart the rest follow. */
  readonly comes: number;
  readonly comesApart: number;
  readonly goes: number;
  readonly goesApart: number;
  readonly leaves: number;
  /** How far one comes forward as the orb looks at it. */
  readonly lifts: number;
  /** How far back it starts, and how far back it ends up. */
  readonly depth: readonly [start: number, end: number];
  /** The depth it takes to blur one by a pixel. */
  readonly blurDepth: number;
  /** Stacked choices rise one after the other; scattered ones fade with distance. */
  readonly stacked: boolean;
}

const MANNERS: Record<ChoiceGroup, Manner> = {
  trigger: {
    comes: 12.5,
    comesApart: 0.05,
    goes: 13.78,
    goesApart: 0.025,
    leaves: 0.36,
    lifts: 56,
    depth: [220, 300],
    blurDepth: 80,
    stacked: false,
  },
  logic: {
    comes: 30.74,
    comesApart: 0.07,
    goes: 32.04,
    goesApart: 0.03,
    leaves: 0.3,
    lifts: 70,
    depth: [60, 120],
    blurDepth: 70,
    stacked: true,
  },
};

const groups = CHOICE_GROUPS.map((group) => ({
  manner: MANNERS[group],
  choices: STEP_CHOICES[group],
  parts: boardParts(`choice-${group}`),
}));

function renderChoice(
  part: BoardPart,
  choice: StepChoice,
  manner: Manner,
  index: number,
) {
  const { stacked, depth, lifts } = manner;
  const [, , z] = choicePlace(choice);
  const comes = manner.comes + manner.comesApart * index;
  const goes = manner.goes + manner.goesApart * index;
  const waiting = (1 - clamp((clock.position - comes) / 0.38)) ** 3;
  const gone = rise(goes, goes + manner.leaves);
  const { considered } = choice;
  const near = considered
    ? pulse(
        considered[0],
        considered[0] + 0.12,
        considered[1] - 0.04,
        considered[1] + 0.1,
      )
    : 0;
  const strength = stacked ? 1 : mix(clamp(1 + z / 420), 1, near);
  part.show(
    clock.position < comes || gone >= 1
      ? 0
      : clamp((clock.position - comes) / 0.2) * (1 - gone) * strength,
    {
      y: (stacked ? waiting * (70 + 62 * index) : 0) - 6 * near,
      z: z + lifts * near - waiting * depth[0] - gone * depth[1],
    },
  );
  if (stacked) part.shift(waiting * -30 - 18 * near);
  const away = Math.min(3, Math.abs(z) / manner.blurDepth);
  part.blur(
    part.isVisible
      ? Math.min(3, Math.round((1 - near) * away * 2 + gone * 3) / 2)
      : 0,
    0.09,
  );
  part.element.classList.toggle('on', near > 0.4);
}

/**
 * What it might have picked: each lifts and lights as it is considered. Then the
 * choice is made and the rest drop back.
 */
export function renderStepPicker() {
  for (const { manner, choices, parts } of groups)
    parts.forEach((part, index) => {
      const choice = choices[index];
      if (isPrepainting()) {
        part.show(0);
        part.soften({ x: 0, y: 0, width: 1, height: 1 });
      } else if (choice) renderChoice(part, choice, manner, index);
    });
}
