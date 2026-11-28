import { screen } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import { expect, it } from 'vitest';
import {
  editorHandlers,
  editorPath,
  workflowApi,
  userId,
} from '../../../support/fixtures/workflow-editor';
import { mockServer } from '../../../support/mock-server';
import { renderLoadedApp } from '../../../support/render-app';

it('shows the last editor for the draft revision displayed in Build', async () => {
  mockServer.use(
    http.get(`${workflowApi}/draft/attribution`, () =>
      HttpResponse.json({
        revision: 1,
        updatedAt: '2026-09-14T10:00:00.000Z',
        updatedBy: { id: userId, displayName: 'Dena' },
      }),
    ),
    ...editorHandlers(() => undefined),
  );
  await renderLoadedApp(editorPath);
  expect(await screen.findByTitle('Saved by Dena')).toBeVisible();
});
