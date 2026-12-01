import { screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { renderLoadedApp } from '../../../support/render-app';
import { inboxApi, workspaceId } from './fixture';

it('explains that an empty notice-kind filter only covers matching notices', async () => {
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
    screen.getByText('Choose All notices to clear the notice kind filter.'),
  ).toBeVisible();
});
