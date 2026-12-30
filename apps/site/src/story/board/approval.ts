import { viewport } from '../camera/viewport.ts';
import { find, setText, stage } from '../elements.ts';
import { percent, px } from '../geometry.ts';
import { mix } from '../interpolation.ts';
import {
  clock,
  isBetween,
  isPrepainting,
  pulse,
  rise,
} from '../timeline/clock.ts';
import { AT } from '../timeline/moments.ts';
import { reducedMotion } from '../visitor.ts';
import { BOARD_FLOAT, panelPlace } from '../workflow/placements.ts';
import { BoardLabel, boardPart } from './board-part.ts';

const panel = boardPart('approval');
const status = find('#asked', HTMLElement, panel.element);
const approve = find('#yes', HTMLElement, panel.element);
const approver = find('#who', HTMLElement, panel.element);
const day = new BoardLabel('day');
const sky = find('#day', HTMLElement, stage);

/** The days go by while it sleeps. */
export function renderPassingDays() {
  const asleep = pulse(27.6, 27.8, 29.7, 29.9);
  const passed = rise(27.75, 29.55);
  day.show(asleep, isBetween(27.5, 30));
  setText(
    day.element,
    `day ${String(Math.min(4, 1 + Math.floor(3.3 * passed)))}`,
  );
  const early = isPrepainting();
  sky.style.opacity = String(early ? 0.004 : reducedMotion ? 0 : asleep);
  sky.style.visibility = early || asleep > 0 ? 'visible' : 'hidden';
  sky.style.transform = `translateX(${percent(-75 * ((3 * passed) % 1))})`;
}

export function renderApproval() {
  const shown = rise(26.85, 27.3);
  panel.show(shown * (1 - rise(30.35, 30.7)), {
    y: (1 - shown) * 12,
    z: BOARD_FLOAT,
  });
  panel.soften(panelPlace('approval'));
  const isApproved = clock.position > AT.approved;
  setText(status, isApproved ? 'Approved by Sam' : 'Waiting');
  panel.element.classList.toggle('ok', isApproved);
  approve.classList.toggle('press', isBetween(29.8, 30));

  const arrived = rise(28.7, 29.65);
  approver.style.opacity = String(pulse(28.6, 28.9, 30.3, 30.6));
  approver.style.transform = `translate(${px(mix(viewport.portrait ? 40 : 150, 0, arrived))},${px(mix(110, 0, arrived))})`;
}
