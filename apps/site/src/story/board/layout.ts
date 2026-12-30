import { viewport } from '../camera/viewport.ts';
import { px } from '../geometry.ts';
import {
  LABEL_NAMES,
  labelPlace,
  PANEL_NAMES,
  panelPlace,
} from '../workflow/placements.ts';
import {
  CHOICE_GROUPS,
  choicePlace,
  STEP_CHOICES,
} from '../workflow/step-choices.ts';
import { boardParts } from './board-part.ts';

const panels = PANEL_NAMES.map((name) => ({ name, parts: boardParts(name) }));
const labels = LABEL_NAMES.map((name) => ({ name, parts: boardParts(name) }));
const choices = CHOICE_GROUPS.map((group) => ({
  places: STEP_CHOICES[group],
  parts: boardParts(`choice-${group}`),
}));

function put({ style }: HTMLElement, x: number, y: number) {
  style.left = px(x);
  style.top = px(y);
}

let laidOutFor: 'phone' | 'desktop' | undefined;

/** Places what sits elsewhere on a phone, whenever the stage changes shape. */
export function layoutBoard() {
  const shape = viewport.portrait ? 'phone' : 'desktop';
  if (laidOutFor === shape) return;
  laidOutFor = shape;
  for (const { name, parts } of panels)
    for (const { element } of parts) {
      const { x, y, width } = panelPlace(name);
      put(element, x, y);
      element.style.width = px(width);
    }
  for (const { name, parts } of labels)
    for (const { element } of parts) put(element, ...labelPlace(name));
  for (const { places, parts } of choices)
    parts.forEach(({ element }, index) => {
      const choice = places[index];
      if (!choice) return;
      const [x, y] = choicePlace(choice);
      put(element, x, y);
    });
}
