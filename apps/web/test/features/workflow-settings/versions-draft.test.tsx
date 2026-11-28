import { screen } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import { expect, it } from 'vitest';
import { mockServer } from '../../support/mock-server';
import { renderLoadedApp } from '../../support/render-app';
import {
  installQueries,
  olderVersionId,
  workflowApi,
  workflowId,
  workspaceId,
} from './fixtures';

const versionsPath = `/w/${workspaceId}/workflows/${workflowId}/versions`;

it.each([
  [{ id: olderVersionId, displayName: 'Dena' }, 'Dena'],
  [null, 'A former member'],
] as const)(
  'shows the latest draft editor before any version is published',
  async (updatedBy, expected) => {
    installQueries();
    mockServer.use(
      http.get(`${workflowApi}/versions`, () =>
        HttpResponse.json({ items: [], nextCursor: null }),
      ),
      http.get(`${workflowApi}/draft/attribution`, () =>
        HttpResponse.json({
          revision: 3,
          updatedAt: '2026-09-14T10:01:00.000Z',
          updatedBy,
        }),
      ),
    );
    await renderLoadedApp(versionsPath);
    const draft = await screen.findByRole('link', {
      name: new RegExp(`Draft.*by ${expected}`, 'u'),
    });
    expect(draft).toBeVisible();
    expect(screen.getByText('Nothing published yet')).toBeVisible();
  },
);
