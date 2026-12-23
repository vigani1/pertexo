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

it.each([
  {
    state: 'with a change',
    live: emptyGraph,
    name: /^Draft\s*becomes v2\s*1 unpublished change/u,
  },
  {
    state: 'with nothing to publish',
    live: graphWithNode('draft'),
    name: /^Draft\s*Nothing to publish/u,
  },
])('says what a draft $state would become', async ({ live, name }) => {
  installQueries();
  mockServer.use(
    http.get(`${workflowApi}/draft`, () =>
      draftResponse(graphWithNode('draft'), etag),
    ),
    http.get(`${workflowApi}/versions`, () =>
      HttpResponse.json({
        items: [version(versionId, 1, live)],
        nextCursor: null,
      }),
    ),
  );
  await renderLoadedApp(versionsPath);
  expect(await screen.findByRole('link', { name }, coldStart)).toBeVisible();
});
