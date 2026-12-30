import { viewport } from '../camera/viewport.ts';
import type { BoardPoint, Span } from '../geometry.ts';
import type { IconName } from '../markup/icons.ts';

/** A step it might have picked instead, in the step picker's own words. */
export interface StepChoice {
  readonly name: string;
  readonly icon: IconName;
  readonly about: string;
  readonly desktop: BoardPoint;
  readonly phone: BoardPoint;
  /** When the orb looks at it. It passes over the rest. */
  readonly considered?: Span;
}

export const CHOICE_WIDTH = 248;

export type ChoiceGroup = 'trigger' | 'logic';

export const STEP_CHOICES: Record<ChoiceGroup, readonly StepChoice[]> = {
  /** What could start the workflow. They float all around. */
  trigger: [
    {
      name: 'Schedule',
      icon: 'calendar-clock',
      about: 'Start on a repeating timetable',
      desktop: [300, -176, -90],
      phone: [-6, -176, -20],
      considered: [12.82, 13.3],
    },
    {
      name: 'Form',
      icon: 'list-checks',
      about: 'Start when someone submits a form',
      desktop: [-96, -150, 30],
      phone: [-104, -268, -60],
      considered: [13.3, 13.72],
    },
    {
      name: 'Database Row',
      icon: 'database',
      about: 'Start a run for each new or updated PostgreSQL row',
      desktop: [-330, -60, -260],
      phone: [96, -352, -240],
    },
    {
      name: 'HTTP Polling',
      icon: 'globe',
      about: 'Start a run for each new item in a JSON feed',
      desktop: [-250, 120, -130],
      phone: [-120, 106, -90],
    },
    {
      name: 'Manual start',
      icon: 'hand',
      about: 'Start when someone runs it by hand',
      desktop: [120, 146, 40],
      phone: [60, 204, -40],
    },
    {
      name: 'When a workflow fails',
      icon: 'octagon-x',
      about: 'Receive a safe summary after another workflow fails',
      desktop: [430, 96, -220],
      phone: [-80, 310, -240],
    },
  ],
  /** What could come after the approval. They stack up above the board. */
  logic: [
    {
      name: 'Condition',
      icon: 'git-branch',
      about: 'Send the run down the true or false branch',
      desktop: [1012, -90, 16],
      phone: [1010, -90, 16],
      considered: [30.88, 31.28],
    },
    {
      name: 'Switch',
      icon: 'split',
      about: 'Route the run to one of several cases',
      desktop: [1030, -156, -54],
      phone: [1020, -156, -54],
      considered: [31.28, 31.62],
    },
    {
      name: 'Parallel',
      icon: 'git-fork',
      about: 'Run several branches at the same time',
      desktop: [1048, -222, -124],
      phone: [1030, -222, -124],
      considered: [31.62, 32],
    },
  ],
};

export const CHOICE_GROUPS = Object.keys(STEP_CHOICES) as ChoiceGroup[];

export const choicePlace = ({ desktop, phone }: StepChoice) =>
  viewport.portrait ? phone : desktop;
