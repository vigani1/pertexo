import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { mockServer } from '../../../support/mock-server';
import { renderLoadedApp } from '../../../support/render-app';
import {
  discoveryHandlers,
  summary,
  thirdWorkflowId,
  versionId,
  workspaceId,
} from './fixtures';
import { listHandler } from './page/fixture';

it('lists every loaded workflow at once and switches directly to drafts', async () => {
  mockServer.use(
    ...discoveryHandlers(),
    listHandler(() => ({
      items: [
        ...Array.from({ length: 6 }, (_, index) =>
          summary(
            `10000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
            `Published workflow ${String(index + 1)}`,
            { publishedVersionId: versionId, activationStatus: 'active' },
          ),
        ),
        summary(thirdWorkflowId, 'Draft for review'),
      ],
      nextCursor: null,
    })),
  );
  await renderLoadedApp(`/w/${workspaceId}/workflows`);
  const list = await screen.findByRole('list', { name: 'Workflows' });
  expect(within(list).getAllByRole('listitem')).toHaveLength(7);
  expect(screen.queryByRole('button', { name: /^Show /u })).toBeNull();
  const actor = userEvent.setup();
  await actor.click(screen.getByRole('button', { name: /^Drafts$/u }));
  expect(
    (await screen.findAllByRole('listitem')).filter(
      (row) => row.closest('ul[aria-label="Workflows"]') !== null,
    ),
  ).toHaveLength(1);
  expect(
    within(screen.getByRole('list', { name: 'Workflows' })).getByRole('link', {
      name: 'Draft for review',
    }),
  ).toBeVisible();
});
