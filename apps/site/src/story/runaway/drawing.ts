import { find, findAll } from '../elements.ts';
import { px, short } from '../geometry.ts';
import { BoardPart, board } from '../board/board-part.ts';

/** A drawing that lies over the board and moves freely above it. */
export class Drawing extends BoardPart {
  constructor(name: string) {
    super(find(`[data-part="${name}"]`, HTMLElement, board));
  }

  shape(selector: string) {
    return find(selector, SVGGraphicsElement, this.element);
  }

  shapes(selector: string) {
    return findAll(selector, SVGGraphicsElement, this.element);
  }

  place(x: number, y: number, z: number) {
    this.transform(`translate3d(${px2(x)},${px2(y)},${px(z)})`);
  }
}

const px2 = (length: number) => `${short(length, 2)}px`;

interface Pose {
  readonly x?: number;
  readonly y?: number;
  readonly angle?: number;
  readonly scale?: number;
  /** When it isn't as tall as it is wide. */
  readonly scaleY?: number;
}

export function pose(
  shape: Element,
  { x = 0, y = 0, angle = 0, scale = 1, scaleY = scale }: Pose,
) {
  shape.setAttribute(
    'transform',
    `translate(${short(x, 2)} ${short(y, 2)}) rotate(${short(angle, 2)}) scale(${short(scale, 3)} ${short(scaleY, 3)})`,
  );
}

export function setOpacity(shape: SVGElement, opacity: number) {
  shape.style.opacity = String(opacity);
}
