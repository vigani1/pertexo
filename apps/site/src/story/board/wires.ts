import { find } from '../elements.ts';
import { clock, rise } from '../timeline/clock.ts';
import { AT } from '../timeline/moments.ts';
import { branchLeft, carriedAlong, drawnShare } from '../workflow/wires.ts';
import { WIRE_NAMES, wireRoute, wires } from '../workflow/workflow.ts';
import { board } from './board-part.ts';

const lines = WIRE_NAMES.map((name) => {
  const group = find(`[data-wire="${name}"]`, SVGGElement, board);
  return {
    name,
    plain: find('.wire', SVGPathElement, group),
    lit: find('.flow', SVGPathElement, group),
  };
});

/** The wires for a browser without WebGL. With it, the graphics card draws them. */
export function renderWires() {
  for (const { name, plain, lit } of lines) {
    const drawn = drawnShare(wires[name]);
    const carried = carriedAlong(name);
    const route = wireRoute(wires[name]);
    for (const line of [plain, lit])
      if (line.getAttribute('d') !== route) line.setAttribute('d', route);
    plain.style.strokeDashoffset = String(1 - drawn);
    plain.style.opacity = String(
      drawn > 0 ? (1 - rise(45.5, 46.1)) * branchLeft(name) : 0,
    );
    lit.style.strokeDashoffset = String(1 - carried);
    lit.style.opacity = String(
      carried > 0 && clock.position < AT.ending ? 1 - rise(45.7, 46.3) : 0,
    );
  }
}
