import { blurOf } from '../camera/focus.ts';
import { find, findAll } from '../elements.ts';
import { px, type Rect } from '../geometry.ts';
import { clock, isPrepainting } from '../timeline/clock.ts';

export const board = find('#board', HTMLElement);

/** How a part stands out from the place it has on the board. */
interface Pose {
  readonly y?: number;
  readonly z?: number;
  readonly scale?: number;
  /** In degrees, around its horizontal axis. */
  readonly tilt?: number;
}

/** Shown so faintly while the cover is up that nobody can see it get painted. */
const UNSEEN = 0.012;
const UNSEEN_LABEL = 0.004;

/**
 * Behind the cover every part also gets blurred, each by another amount and by a
 * new one at each step, so the first change of focus doesn't stutter.
 */
export const blurRehearsal = { step: 0 };
let rehearsing = 0;

const rehearsedBlur = (turn: number) =>
  Math.round((0.4 + 15 * ((turn * 10 + blurRehearsal.step) / 90) ** 1.6) * 2) /
  2;

/** A part of the board. It only touches the page when something about it changes. */
export class BoardPart {
  readonly element: HTMLElement;
  #opacity: number | undefined;
  #transform: string | undefined;
  #blur: number | undefined;
  #shift: string | undefined;
  #turn: number | undefined;

  constructor(element: HTMLElement) {
    this.element = element;
  }

  get isVisible() {
    return (this.#opacity ?? 0) > 0.01;
  }

  show(opacity: number, { y = 0, z = 0, scale = 1, tilt = 0 }: Pose = {}) {
    this.fade(opacity > 0.01 ? opacity : isPrepainting() ? UNSEEN : 0);
    const moved = y !== 0 || z !== 0 || tilt !== 0 || scale !== 1;
    const lean = tilt === 0 ? '' : ` rotateX(${String(tilt)}deg)`;
    this.transform(
      moved
        ? `translate3d(0,${px(y)},${px(z)}) scale(${String(scale)})${lean}`
        : '',
    );
  }

  fade(opacity: number) {
    if (this.#opacity === opacity) return;
    this.#opacity = opacity;
    this.element.style.visibility = opacity > 0 ? 'visible' : 'hidden';
    this.element.style.opacity = String(opacity);
  }

  transform(transform: string) {
    if (this.#transform === transform) return;
    this.#transform = transform;
    this.element.style.transform = transform;
  }

  /** Moves it aside without touching its pose. */
  shift(x: number, y = 0) {
    const shift = x === 0 && y === 0 ? '' : `${px(x)} ${px(y)}`;
    if (this.#shift === shift) return;
    this.#shift = shift;
    this.element.style.translate = shift;
  }

  /** Puts it out of focus as far as the camera has its place out of focus. */
  soften(rect: Rect) {
    if (isPrepainting()) {
      this.#turn ??= rehearsing++;
      this.blur(rehearsedBlur(this.#turn));
    } else this.blur(this.isVisible ? Math.round(blurOf(rect) * 1.5) / 2 : 0);
  }

  blur(radius: number, dimming = 0.07) {
    if (this.#blur === radius) return;
    this.#blur = radius;
    this.element.style.filter =
      radius === 0
        ? ''
        : `blur(${px(radius)}) brightness(${String(1 - radius * dimming)})`;
  }
}

/** A small label. It is painted only around the time it is needed. */
export class BoardLabel {
  readonly element: HTMLElement;

  constructor(name: string) {
    this.element = findPart(name);
  }

  show(opacity: number, needed: boolean) {
    const { style } = this.element;
    const early = isPrepainting();
    style.opacity = String(early ? UNSEEN_LABEL : opacity);
    style.visibility = early || needed ? 'visible' : 'hidden';
  }
}

function findPart(name: string) {
  return find(`[data-part="${name}"]`, HTMLElement, board);
}

export const boardPart = (name: string) => new BoardPart(findPart(name));

export const boardParts = (name: string) =>
  findAll(`[data-part="${name}"]`, HTMLElement, board).map(
    (element) => new BoardPart(element),
  );

/** Shows one of the wordings a label was written with. */
export function showVariant(element: Element, name: string) {
  for (const variant of findAll('[data-variant]', HTMLElement, element))
    variant.hidden = variant.dataset.variant !== name;
}

/** The start of a text, as far as it has been typed. */
export const typed = (text: string, from: number, duration: number) =>
  text.slice(
    0,
    isPrepainting()
      ? 99
      : Math.round(
          text.length *
            Math.min(1, Math.max(0, (clock.position - from) / duration)),
        ),
  );
