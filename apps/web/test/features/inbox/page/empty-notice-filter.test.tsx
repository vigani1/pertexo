import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { renderLoadedApp } from '../../../support/render-app';
import { inboxApi, workspaceId } from './fixture';

it('lets people clear the notice kind directly from an empty result', async () => {
  inboxApi({ threads: [], revision: '0' });
  await renderLoadedApp(
    `/w/${workspaceId}/inbox?filter=all&noticeKind=workflow_failure`,
  );
  expect(
    await screen.findByRole('heading', {
      name: 'No notices match these filters',
    }),
  ).toBeVisible();
  expect(
    screen.getByText('Clear the notice type to see more notices in this view.'),
  ).toBeVisible();
  await userEvent
    .setup()
    .click(screen.getByRole('button', { name: 'Clear notice type' }));
  expect(
    await screen.findByRole('heading', { name: 'No notices to show' }),
  ).toBeVisible();
});
