import { expect, type Locator, type Page } from '@playwright/test';

export async function openWorkflowAction(page: Page, name: string) {
  await openWorkflowMenu(page);
  await page.getByRole('menuitem', { name, exact: true }).click();
}

export async function openWorkflowMenu(page: Page) {
  await page
    .getByRole('button', { name: 'More workflow actions', exact: true })
    .click();
}

export async function openStepPalette(page: Page) {
  const palette = page.getByRole('complementary', { name: 'Add a step' });
  if (await palette.getByRole('searchbox').isVisible()) return;
  await page
    .getByRole('button', {
      name:
        (page.viewportSize()?.width ?? 1280) < 1024 ? 'Add step' : 'Show steps',
      exact: true,
    })
    .click();
}

export async function addStep(page: Page, name: RegExp) {
  await openStepPalette(page);
  return page
    .getByRole('complementary', { name: 'Add a step' })
    .getByRole('button', { name });
}

export function blocksUnload(page: Page): Promise<boolean> {
  return page.evaluate(() => {
    const event = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(event);
    return event.defaultPrevented;
  });
}

/**
 * Focuses a step's card, as a keyboard user reaches it. React Flow keeps a
 * card hidden until it has measured it, and a hidden card can't take focus:
 * focusing it then does nothing, and a key pressed next goes to the page.
 */
export async function focusStep(page: Page, nodeId: string) {
  const step = page.getByTestId(`rf__node-${nodeId}`);
  await expect(step).toBeVisible();
  await step.focus();
  await expect(step).toBeFocused();
}

/** Open the assistant from the workflow menu on phones and the toolbar elsewhere. */
export async function openAssistant(page: Page): Promise<void> {
  if ((page.viewportSize()?.width ?? 1280) < 640) {
    await openWorkflowAction(page, 'Ask the assistant');
    return;
  }
  await page
    .getByRole('button', { name: 'Ask the assistant', exact: true })
    .click();
}

/** The control that names the draft's issues: a menu item on phones, a button elsewhere. */
export async function issuesControl(
  page: Page,
  name: string | RegExp,
): Promise<Locator> {
  if ((page.viewportSize()?.width ?? 1280) >= 640)
    return page.locator('header').getByRole('button', { name });
  await openWorkflowMenu(page);
  return page.getByRole('menuitem', { name });
}

/** Gives an input a fixed JSON value, choosing JSON when its step declares no type. */
export async function fillJsonValue(input: Locator, json: string) {
  const type = input.getByRole('combobox', { name: 'Type', exact: true });
  if (await type.isVisible()) {
    await type.click();
    await input
      .page()
      .getByRole('option', { name: 'JSON', exact: true })
      .click();
  }
  await input.getByLabel('JSON value', { exact: true }).fill(json);
}
