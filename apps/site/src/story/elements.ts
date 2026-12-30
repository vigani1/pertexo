/** The one element that matches. The page and this code ship together, so a missing one is a mistake. */
export function find<Found extends Element>(
  selector: string,
  type: abstract new () => Found,
  within: ParentNode = document,
) {
  const element = within.querySelector(selector);
  if (!(element instanceof type))
    throw new Error(`The story has no ${type.name} at ${selector}.`);
  return element;
}

export const findAll = <Found extends Element>(
  selector: string,
  type: abstract new () => Found,
  within: ParentNode = document,
) =>
  [...within.querySelectorAll(selector)].filter(
    (element): element is Found => element instanceof type,
  );

export const stage = find('#stage', HTMLElement);

export function setText(element: Element, text: string) {
  if (element.textContent !== text) element.textContent = text;
}
