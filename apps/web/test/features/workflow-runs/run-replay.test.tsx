import {
  workflowRunStatisticsResponseSchema,
  type AccessibleWorkspace,
} from '@pertexo/contracts';
import { HttpResponse, http } from 'msw/http';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { mockServer } from '../../support/mock-server';
import { renderLoadedApp } from '../../support/render-app';
import { attentionRunsQueryOptions } from '@/features/workflow-runs/workflow-runs-queries.public';
import {
  apiBase,
  fixtureIds,
  fixtureRun,
  fixtureStatistics,
  statisticsHandler,
  identityHandlers,
  sseEvents,
  coldStart,
} from '../../support/fixtures/run';

const {
  user: userId,
  workspace: workspaceId,
  version: workflowVersionId,
  firstRun: sourceRunId,
  replayRun: replayRunId,
} = fixtureIds;
const operator: AccessibleWorkspace['capabilities'] = [
  'workspace:read',
  'run:read',
  'run:replay',
];

function run(id: string) {
  return fixtureRun(id, 'failed', {
    workflowName: null,
    triggerType: id === replayRunId ? 'replay' : 'manual',
  });
}

/** Command responses carry the plain run summary, without its name. */
function acceptedRun(id: string) {
  return Object.fromEntries(
    Object.entries(run(id)).filter(([key]) => key !== 'workflowName'),
  );
}

function installRunHandlers(
  capabilities: Readonly<AccessibleWorkspace['capabilities']> = operator,
  input: unknown = { kind: 'none' },
) {
  mockServer.use(
    ...identityHandlers(capabilities),
    http.get(`${apiBase}/runs/:runId/input`, () =>
      HttpResponse.json({ input }),
    ),
    http.get(`${apiBase}/runs/:runId`, ({ params }) =>
      HttpResponse.json({ run: run(String(params.runId)), nodes: [] }),
    ),
    http.get(
      `${apiBase}/runs/:runId/events`,
      () =>
        new HttpResponse(sseEvents([{ type: 'run.failed' }]), {
          headers: { 'content-type': 'text/event-stream' },
        }),
    ),
    http.get(`${apiBase}/runs`, () =>
      HttpResponse.json({ items: [], nextCursor: null }),
    ),
  );
}

async function openReplay() {
  const event = userEvent.setup();
  await event.click(
    await screen.findByRole('button', { name: 'Replay' }, coldStart),
  );
  return screen.findByRole('dialog', { name: 'Replay this run' });
}

describe('run replay', () => {
  it('ties replay validation to the input and focuses it', async () => {
    installRunHandlers();
    await renderLoadedApp(`/w/${workspaceId}/runs/${sourceRunId}`);
    const dialog = await openReplay();
    const input = within(dialog).getByLabelText('Replay input (JSON)');
    fireEvent.change(input, { target: { value: '{' } });
    await userEvent
      .setup()
      .click(within(dialog).getByRole('button', { name: 'Replay run' }));
    expect(input).toHaveFocus();
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription(/isn’t valid JSON/u);
    fireEvent.change(input, { target: { value: '{}' } });
    expect(input).toHaveAttribute('aria-invalid', 'false');
  });

  it('opens with the input the run used, and says when it is no longer kept', async () => {
    installRunHandlers(operator, {
      kind: 'inline',
      value: { orderId: 'A-17', rush: true },
    });
    await renderLoadedApp(`/w/${workspaceId}/runs/${sourceRunId}`);
    const dialog = await openReplay();
    await waitFor(() => {
      expect(within(dialog).getByLabelText('Replay input (JSON)')).toHaveValue(
        JSON.stringify({ orderId: 'A-17', rush: true }, null, 2),
      );
    });
    expect(dialog).toHaveAccessibleDescription(/with this run’s input/u);
  });

  it('asks for input when the run’s own is past its 30 days', async () => {
    installRunHandlers(operator, { kind: 'expired' });
    await renderLoadedApp(`/w/${workspaceId}/runs/${sourceRunId}`);
    const dialog = await openReplay();
    await waitFor(() => {
      expect(dialog).toHaveAccessibleDescription(/no longer kept/u);
    });
    expect(within(dialog).getByLabelText('Replay input (JSON)')).toHaveValue(
      '{}',
    );
  });

  it('retries an unconfirmed replay with the same request and opens the new run', async () => {
    const keys: string[] = [];
    const bodies: unknown[] = [];
    installRunHandlers();
    mockServer.use(
      http.post(
        `${apiBase}/runs/${sourceRunId}/replay`,
        async ({ request }) => {
          keys.push(request.headers.get('idempotency-key') ?? '');
          bodies.push(await request.json());
          if (keys.length === 1) return HttpResponse.error();
          return HttpResponse.json(
            { run: acceptedRun(replayRunId), replayed: true },
            { status: 202 },
          );
        },
      ),
    );

    const { router } = await renderLoadedApp(
      `/w/${workspaceId}/runs/${sourceRunId}`,
      {
        strict: true,
      },
    );
    const dialog = await openReplay();
    const event = userEvent.setup();
    const input = within(dialog).getByLabelText('Replay input (JSON)');
    fireEvent.change(input, { target: { value: '{"b":2,"a":1}' } });
    await event.click(
      within(dialog).getByRole('button', { name: 'Replay run' }),
    );
    expect(
      await within(dialog).findByText(
        /We couldn’t confirm whether the replay started/u,
      ),
    ).toBeVisible();

    fireEvent.change(input, { target: { value: '{"a":1, "b":2}' } });
    await event.click(
      within(dialog).getByRole('button', { name: 'Retry same replay' }),
    );
    await waitFor(() => {
      expect(router.state.location.pathname).toBe(
        `/w/${workspaceId}/runs/${replayRunId}`,
      );
    });
    expect(await screen.findByText('Replay started')).toBeVisible();
    expect(keys).toHaveLength(2);
    expect(keys[0]).toBeTruthy();
    expect(keys[1]).toBe(keys[0]);
    expect(bodies[1]).toEqual(bodies[0]);
    expect(bodies[0]).toEqual({ workflowVersionId, input: { a: 1, b: 2 } });
  });

  it('refreshes cached Home runs as soon as a replay is accepted', async () => {
    let attentionReads = 0;
    const statistics = fixtureStatistics({ byStatus: { failed: 1 } });
    installRunHandlers();
    mockServer.use(
      statisticsHandler((query) =>
        query.get('window') === '24h'
          ? statistics
          : fixtureStatistics({ window: query.get('window') ?? '1h' }),
      ),
      http.post(`${apiBase}/runs/${sourceRunId}/replay`, () =>
        HttpResponse.json(
          { run: acceptedRun(replayRunId), replayed: false },
          { status: 202 },
        ),
      ),
      http.get(`${apiBase}/runs`, ({ request }) => {
        const status = new URL(request.url).searchParams.get('status');
        if (status === 'failed') attentionReads += 1;
        return HttpResponse.json({
          items: status === 'failed' ? [run(replayRunId)] : [],
          nextCursor: null,
        });
      }),
    );

    const { apiClient, queryClient, router } = await renderLoadedApp(
      `/w/${workspaceId}/runs/${sourceRunId}`,
    );
    const sample = { more: false, runs: [] };
    const attentionKey = attentionRunsQueryOptions(
      apiClient,
      userId,
      workspaceId,
      workflowRunStatisticsResponseSchema.parse(statistics),
    ).queryKey;
    queryClient.setQueryData(attentionKey, {
      asOf: Date.now(),
      failed: sample,
      timedOut: sample,
      outcomeUnknown: sample,
    });
    const dialog = await openReplay();
    await userEvent
      .setup()
      .click(within(dialog).getByRole('button', { name: 'Replay run' }));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe(
        `/w/${workspaceId}/runs/${replayRunId}`,
      );
    });
    await router.navigate({ to: '/w/$workspaceId', params: { workspaceId } });
    const attention = await screen.findByRole('region', {
      name: 'Needs you',
    });
    expect(
      await within(attention).findByRole('link', { name: 'Open run' }),
    ).toHaveAttribute('href', `/w/${workspaceId}/runs/${replayRunId}`);
    expect(attentionReads).toBe(1);
  });

  it('does not offer replay without its own capability', async () => {
    installRunHandlers(['workspace:read', 'run:read']);
    await renderLoadedApp(`/w/${workspaceId}/runs/${sourceRunId}`);
    expect(
      await screen.findByRole(
        'heading',
        { level: 1, name: 'Failed after 2s' },
        coldStart,
      ),
    ).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Replay' }),
    ).not.toBeInTheDocument();
  });
});

it('shows a captured Form response as read-only and links new input to the published form', async () => {
  const captured = {
    values: { message: 'Original response' },
    submittedBy: userId,
    submittedAt: '2026-10-15T10:00:00.000Z',
  };
  installRunHandlers(operator, { kind: 'inline', value: captured });
  mockServer.use(
    http.get(`${apiBase}/runs/:runId`, ({ params }) =>
      HttpResponse.json({
        run: { ...run(String(params.runId)), triggerType: 'form' },
        nodes: [],
      }),
    ),
  );
  await renderLoadedApp(`/w/${workspaceId}/runs/${sourceRunId}`);
  const dialog = await openReplay();
  const input = within(dialog).getByLabelText('Replay input (JSON)');
  await waitFor(() => {
    expect(input).toHaveValue(JSON.stringify(captured, null, 2));
  });
  expect(input).toHaveAttribute('readonly');
  expect(
    within(dialog).getByRole('link', { name: 'Open workflow form' }),
  ).toHaveAttribute('href', `/w/${workspaceId}/forms/${fixtureIds.workflow}`);
});
it('blocks replay of an expired Form response rather than letting someone invent its submitter', async () => {
  installRunHandlers(operator, { kind: 'expired' });
  mockServer.use(
    http.get(`${apiBase}/runs/:runId`, ({ params }) =>
      HttpResponse.json({
        run: { ...run(String(params.runId)), triggerType: 'form' },
        nodes: [],
      }),
    ),
  );
  await renderLoadedApp(`/w/${workspaceId}/runs/${sourceRunId}`);
  const dialog = await openReplay();
  expect(
    within(dialog).getByRole('button', { name: 'Replay run' }),
  ).toBeDisabled();
  expect(
    within(dialog).getByRole('link', { name: 'Open workflow form' }),
  ).toBeVisible();
});

it('describes a concurrency refusal without claiming a replay conflict', async () => {
  installRunHandlers();
  mockServer.use(
    http.post(`${apiBase}/runs/${sourceRunId}/replay`, () =>
      HttpResponse.json(
        {
          type: 'about:blank',
          title: 'Workflow already running',
          status: 409,
          code: 'workflow.already_running',
          requestId: 'test',
        },
        {
          status: 409,
          headers: { 'content-type': 'application/problem+json' },
        },
      ),
    ),
  );
  await renderLoadedApp(`/w/${workspaceId}/runs/${sourceRunId}`);
  const dialog = await openReplay();
  await userEvent
    .setup()
    .click(within(dialog).getByRole('button', { name: 'Replay run' }));
  expect(
    await within(dialog).findByText(
      'This workflow is already running. Try again shortly.',
    ),
  ).toBeVisible();
  expect(
    within(dialog).queryByText('This replay clashes with an earlier one.', {
      exact: false,
    }),
  ).toBeNull();
});
