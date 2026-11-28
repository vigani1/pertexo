import { useState } from 'react';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { expect, it, vi } from 'vitest';
import {
  accessibleWorkspaceSchema,
  workflowSummarySchema,
} from '@pertexo/contracts';
import { RunInputDialog } from '@/features/workflow-publish/components/run-submission/input-dialog';
import { createApiClient } from '@/lib/api/client';
import { mockServer } from '../../support/mock-server';
import { renderInRouter } from '../../support/render-in-router';
import { testFetch } from '../../support/render-app';
import {
  api,
  discoveryHandlers,
  workspaceWith,
  summary,
  userId,
  workspaceId,
  workflowId,
  versionId,
  problem,
} from '../workflows/list/fixtures';

const caseId = '34343434-3434-4343-8343-343434343434';
const path = `${api}/workflows/${workflowId}/input-cases`;
const metadata = {
  id: caseId,
  workspaceId,
  workflowId,
  workflowVersionId: versionId,
  versionChecksum: `wf:sha256:${'a'.repeat(64)}`,
  name: 'Denial fixture',
  revision: 1,
  representationTag: `"wic1.${caseId.replaceAll('-', '')}.1"`,
  createdAt: '2026-10-01T12:00:00.000Z',
  updatedAt: '2026-10-01T12:00:00.000Z',
};

function open() {
  mockServer.use(
    ...discoveryHandlers(['workflow:update', 'run:start']),
    http.get(path, () => HttpResponse.json({ items: [metadata] })),
    http.get(`${path}/${caseId}`, () =>
      HttpResponse.json(
        {
          case: { ...metadata, input: { private: 'denied synthetic payload' } },
        },
        { headers: { ETag: metadata.representationTag } },
      ),
    ),
  );
  const apiClient = createApiClient({
    fetch: testFetch,
    readCsrfToken: () => 'csrf-token-for-component-tests-12345678901234567890',
  });
  const start = vi.fn().mockResolvedValue(false);
  function Harness() {
    const [opened, setOpened] = useState(true);
    return (
      <RunInputDialog
        caseScope={{
          apiClient,
          userId,
          workspace: accessibleWorkspaceSchema.parse(
            workspaceWith(['workflow:update', 'run:start']),
          ),
          workflow: workflowSummarySchema.parse(
            summary(workflowId, 'Denial workflow', {
              publishedVersionId: versionId,
            }),
          ),
        }}
        command={{
          pending: false,
          error: undefined,
          retryAvailable: false,
          onStartNew: start,
          onRetry: vi.fn().mockResolvedValue(false),
        }}
        state={{ open: opened, onOpenChange: setOpened }}
      />
    );
  }
  renderInRouter(<Harness />);
  return { event: userEvent.setup(), start };
}

async function expectHiddenAndDismissible(
  event: ReturnType<typeof userEvent.setup>,
) {
  await screen.findByText('Access to input cases is no longer available.');
  expect(screen.queryByLabelText('Run input (JSON)')).not.toBeInTheDocument();
  expect(screen.queryByLabelText('Case input (JSON)')).not.toBeInTheDocument();
  expect(
    screen.queryByRole('button', { name: 'Retry exact case change' }),
  ).not.toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: 'Start published version' }),
  ).toBeDisabled();
  const cancel = screen.getByRole('button', { name: 'Cancel' });
  await waitFor(() => {
    expect(cancel).toBeEnabled();
  });
  await event.click(cancel);
  await waitFor(() => {
    expect(
      screen.queryByRole('dialog', { name: 'Run with input' }),
    ).not.toBeInTheDocument();
  });
}

it.each([403, 404])(
  'retires a denied %i case read without trapping the parent dialog',
  async (status) => {
    const { event, start } = open();
    await event.click(
      await screen.findByRole('button', { name: 'Load Denial fixture' }),
    );
    await waitFor(() => {
      expect(screen.getByLabelText('Run input (JSON)')).toHaveValue(
        JSON.stringify({ private: 'denied synthetic payload' }, null, 2),
      );
    });
    mockServer.use(
      http.get(`${path}/${caseId}`, () =>
        problem(
          status,
          status === 403 ? 'auth.forbidden' : 'resource.not_found',
        ),
      ),
    );
    await event.click(
      screen.getByRole('button', { name: 'Edit Denial fixture' }),
    );
    await expectHiddenAndDismissible(event);
    expect(start).not.toHaveBeenCalled();
  },
);

it.each([403, 404])(
  'keeps readable input and permits dismissal after an action returns %i',
  async (status) => {
    const { event, start } = open();
    await event.click(
      await screen.findByRole('button', { name: 'Load Denial fixture' }),
    );
    await event.click(
      screen.getByRole('button', { name: 'Edit Denial fixture' }),
    );
    await screen.findByLabelText('Case input (JSON)');
    mockServer.use(
      http.put(`${path}/${caseId}`, () =>
        problem(
          status,
          status === 403 ? 'auth.forbidden' : 'resource.not_found',
        ),
      ),
    );
    await event.click(screen.getByRole('button', { name: 'Save input case' }));
    await screen.findByText(
      status === 403 ? /Your role doesn’t allow/u : /didn’t work/u,
    );
    expect(screen.getByLabelText('Case input (JSON)')).toHaveValue(
      JSON.stringify({ private: 'denied synthetic payload' }, null, 2),
    );
    await event.click(screen.getByRole('button', { name: 'Cancel case edit' }));
    expect(screen.getByLabelText('Run input (JSON)')).toHaveValue(
      JSON.stringify({ private: 'denied synthetic payload' }, null, 2),
    );
    await event.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(
      screen.queryByRole('dialog', { name: 'Run with input' }),
    ).not.toBeInTheDocument();
    expect(start).not.toHaveBeenCalled();
  },
);

it('preserves editable case input after an unknown change and lets the server refuse a fresh confirmation', async () => {
  const { event, start } = open();
  const writes = vi.fn(() => HttpResponse.error());
  mockServer.use(http.put(`${path}/${caseId}`, writes));
  await event.click(
    await screen.findByRole('button', { name: 'Load Denial fixture' }),
  );
  await event.click(
    screen.getByRole('button', { name: 'Edit Denial fixture' }),
  );
  await screen.findByLabelText('Case input (JSON)');
  await event.click(screen.getByRole('button', { name: 'Save input case' }));
  await screen.findByText(/couldn’t confirm/u);
  mockServer.use(
    http.put(`${path}/${caseId}`, () => problem(403, 'auth.forbidden')),
  );
  await event.click(screen.getByRole('button', { name: 'Save input case' }));
  await screen.findByText(/Your role doesn’t allow/u);
  expect(screen.getByLabelText('Case input (JSON)')).toBeEnabled();
  await event.click(screen.getByRole('button', { name: 'Cancel case edit' }));
  expect(screen.getByRole('button', { name: 'Cancel' })).toBeEnabled();
  expect(writes).toHaveBeenCalledOnce();
  expect(start).not.toHaveBeenCalled();
});

it('saves a case through its endpoint without separate session or discovery checks', async () => {
  const { event, start } = open();
  await event.click(
    await screen.findByRole('button', { name: 'Load Denial fixture' }),
  );
  await event.click(
    screen.getByRole('button', { name: 'Edit Denial fixture' }),
  );
  await screen.findByLabelText('Case input (JSON)');
  let authorityReads = 0;
  const writes: unknown[] = [];
  mockServer.use(
    http.get('http://pertexo.test/v1/users/me', () => {
      authorityReads++;
      return HttpResponse.error();
    }),
    http.get('http://pertexo.test/v1/workspaces', () => {
      authorityReads++;
      return HttpResponse.error();
    }),
    http.put(`${path}/${caseId}`, async ({ request }) => {
      writes.push(await request.json());
      return HttpResponse.json({ caseId, revision: 2, replayed: false });
    }),
  );
  await event.click(screen.getByRole('button', { name: 'Save input case' }));
  await screen.findByText('Input case saved');
  expect(writes).toHaveLength(1);
  expect(authorityReads).toBe(0);
  expect(start).not.toHaveBeenCalled();
});
