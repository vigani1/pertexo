import { HttpResponse, http } from 'msw';
import { screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { coldStart } from '../../support/fixtures/run';
import { mockServer } from '../../support/mock-server';
import { renderLoadedApp } from '../../support/render-app';
import {
  draftResponse,
  emptyGraph,
  etag,
  graphWithNode,
  installQueries,
  version,
  versionId,
  workflowApi,
  workflowId,
  workspaceId,
} from './fixtures';

const versionsPath = `/w/${workspaceId}/workflows/${workflowId}/versions`;

it('shows the draft’s unpublished changes against the live graph', async () => {
  installQueries();
  mockServer.use(
    http.get(`${workflowApi}/draft`, () =>
      draftResponse(graphWithNode('draft'), etag),
    ),
    http.get(`${workflowApi}/versions`, () =>
      HttpResponse.json({
        items: [version(versionId, 1, emptyGraph)],
        nextCursor: null,
      }),
    ),
  );
  await renderLoadedApp(versionsPath);
  expect(
    await screen.findByRole(
      'link',
      { name: /1 unpublished change/u },
      coldStart,
    ),
  ).toBeVisible();
});
