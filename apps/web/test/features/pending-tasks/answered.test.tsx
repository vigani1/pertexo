import { screen } from '@testing-library/react';
import { HttpResponse, http } from 'msw/http';
import { expect, it } from 'vitest';
import {
  identityHandlers,
  ownerWorkspace,
  workspaceId,
} from '../../support/fixtures/team';
import { mockServer } from '../../support/mock-server';
import { renderLoadedApp } from '../../support/render-app';
import { base, detail, taskId } from './fixtures';

it('stops naming the deadline once an approval is answered', async () => {
  const task = {
    ...detail(),
    status: 'approved',
    canRespond: false,
    completedAt: '2026-10-02T09:00:00.000Z',
    completedByName: 'Nora Lind',
    blockedReason: 'resolved',
    output: {
      decision: 'approved',
      comment: null,
      decidedBy: '55555555-5555-4555-8555-555555555555',
      decidedAt: '2026-10-02T09:00:00.000Z',
    },
  };
  mockServer.use(
    ...identityHandlers(ownerWorkspace),
    http.get(base, () =>
      HttpResponse.json({ items: [], nextCursor: null, pendingCount: 0 }),
    ),
    http.get(`${base}/${taskId}`, () => HttpResponse.json({ task })),
  );
  await renderLoadedApp(`/w/${workspaceId}/requests/${taskId}`);
  expect(
    await screen.findByRole('heading', {
      name: 'Nora Lind approved this request',
    }),
  ).toBeVisible();
  expect(screen.queryByText(/due|expires/iu)).not.toBeInTheDocument();
});
