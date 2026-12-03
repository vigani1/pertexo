import { screen, within } from '@testing-library/react';

import userEvent from '@testing-library/user-event';

import { HttpResponse, http } from 'msw/http';

import { describe, expect, it } from 'vitest';

import {
  coldStart,
  fixtureRun,
  fixtureStatistics,
  identityHandlers,
} from '../../support/fixtures/run';

import { mockServer } from '../../support/mock-server';

import { renderLoadedApp } from '../../support/render-app';

import {
  failedRunId,
  readerCapabilities,
  recentRunId,
  runHandlers,
  workflow,
  workflowHandlers,
  workflowId,
  workspaceId,
} from './page/fixture';

describe('workspace home', () => {
  it('makes bounded, capability-scoped reads and links to runs and workflows', async () => {
    const workflowQueries: string[] = [];
    const runQueries: URLSearchParams[] = [];
    const statisticsQueries: URLSearchParams[] = [];
    mockServer.use(
      ...identityHandlers(readerCapabilities),
      workflowHandlers([workflow()], workflowQueries),
      ...runHandlers({ statisticsSeen: statisticsQueries }, runQueries),
    );

    await renderLoadedApp(`/w/${workspaceId}`, { strict: true });

    expect(
      await screen.findByRole(
        'heading',
        { level: 1, name: /^Good (morning|afternoon|evening)/u },
        coldStart,
      ),
    ).toBeVisible();
    const attention = await screen.findByRole(
      'region',
      { name: 'Needs you' },
      coldStart,
    );
    expect(
      await within(attention).findByText('Daily intake failed'),
    ).toBeVisible();
    expect(
      within(attention).getByRole('link', { name: 'Open run' }),
    ).toHaveAttribute('href', `/w/${workspaceId}/runs/${failedRunId}`);
    const recent = screen.getByRole('region', { name: 'Recently changed' });
    expect(
      within(recent).getByRole('link', { name: 'Daily intake' }),
    ).toHaveAttribute('href', `/w/${workspaceId}/workflows/${workflowId}`);
    expect(within(recent).getByText('Live')).toBeVisible();
    expect(
      await screen.findByRole('img', {
        name: /Timeline of 2 runs across 1 workflow over the last hour/u,
      }),
    ).toBeInTheDocument();
    await userEvent
      .setup()
      .click(screen.getByText(/List the 2 runs on this timeline/u));
    expect(
      screen
        .getAllByRole('link')
        .map((link) => link.getAttribute('href'))
        .filter((href) => href?.includes('/runs/')),
    ).toEqual(
      expect.arrayContaining([
        `/w/${workspaceId}/runs/${recentRunId}`,
        `/w/${workspaceId}/runs/${failedRunId}`,
      ]),
    );

    expect(workflowQueries).toEqual(
      expect.arrayContaining([
        '?limit=5&include=listSummary&order=updated_desc',
        '?limit=25&include=listSummary&order=updated_desc',
      ]),
    );
    const statuses = runQueries.map((query) => query.get('status'));
    // Counts come from statistics; status pages only fetch the Loom's
    // still-active runs from before its window.
    for (const status of ['running', 'waiting', 'queued'])
      expect(
        runQueries
          .filter((query) => query.get('status') === status)
          .every((query) => query.get('createdAtBefore') !== null),
      ).toBe(true);
    expect(statisticsQueries.map(String)).toEqual(
      expect.arrayContaining(['window=24h', 'window=1h&breakdown=workflow']),
    );
    for (const status of ['failed', 'timed_out', 'outcome_unknown']) {
      expect(statuses).toContain(status);
      const query = runQueries.find((query) => query.get('status') === status);
      expect(query?.get('createdAtFrom')).toBe('2026-09-14T10:00:00.000000Z');
      expect(query?.get('createdAtBefore')).toBe('2026-09-15T10:00:00.000000Z');
    }
    expect(
      runQueries.some(
        (query) =>
          query.get('status') === null && query.get('createdAtFrom') !== null,
      ),
    ).toBe(true);
    expect(runQueries.some((query) => query.get('limit') === '1')).toBe(true);
  });
  it('uses the header counts when later detail reads see another failure', async () => {
    const runPages = new Map([
      [
        'timed_out',
        [
          fixtureRun(recentRunId, 'timed_out', {
            workflowName: 'Daily intake',
          }),
        ],
      ],
      [
        'failed',
        [fixtureRun(failedRunId, 'failed', { workflowName: 'Daily intake' })],
      ],
    ]);
    mockServer.use(
      ...identityHandlers(readerCapabilities),
      workflowHandlers(),
      http.get(
        `http://pertexo.test/v1/workspaces/${workspaceId}/runs`,
        ({ request }) => {
          const status = new URL(request.url).searchParams.get('status');
          return HttpResponse.json({
            items: runPages.get(status ?? '') ?? [],
            nextCursor: null,
          });
        },
      ),
      ...runHandlers({
        statistics: (query) =>
          fixtureStatistics({
            window: query.get('window') ?? '24h',
            byStatus: { timed_out: 1 },
          }),
      }),
    );

    await renderLoadedApp(`/w/${workspaceId}`);
    expect(
      await screen.findByText('failed in 24 h', { exact: true }, coldStart),
    ).toHaveTextContent('0 failed in 24 h');
    const attention = await screen.findByRole(
      'region',
      { name: 'Needs you' },
      coldStart,
    );
    expect(
      await within(attention).findByText('Daily intake timed out'),
    ).toBeVisible();
    expect(
      within(attention).getByRole('link', { name: 'Open run' }),
    ).toHaveAttribute('href', `/w/${workspaceId}/runs/${recentRunId}`);
  });
  it('shows exact counts from one statistics snapshot in the header and spine', async () => {
    const runQueries: URLSearchParams[] = [];
    const asOf = '2026-09-15T10:00:42.000000Z';
    mockServer.use(
      ...identityHandlers([...readerCapabilities, 'workflow:create']),
      workflowHandlers(),
      ...runHandlers(
        {
          statistics: () => ({
            ...fixtureStatistics({
              current: { running: 142, waiting: 3, queued: 250 },
              byStatus: { failed: 118, succeeded: 900 },
            }),
            asOf,
          }),
        },
        runQueries,
      ),
    );

    await renderLoadedApp(`/w/${workspaceId}`);
    const main = await screen.findByRole('main', undefined, coldStart);
    expect(
      await within(main).findByText('as of', { exact: false }),
    ).toBeVisible();
    for (const [count, label] of [
      ['142', 'running'],
      ['3', 'waiting'],
      ['250', 'queued'],
      ['118', 'failed in 24 h'],
    ])
      expect(
        within(main)
          .getAllByText(count ?? '', { selector: 'b' })
          .some(
            (figure) =>
              figure.parentElement?.textContent ===
              `${count ?? ''} ${label ?? ''}`,
          ),
      ).toBe(true);
    expect(within(main).getByText('as of', { exact: false })).toBeVisible();
    expect(
      within(main).getByText(/:\d\d:42$/u, { selector: 'time' }),
    ).toHaveAttribute('datetime', asOf);
    expect(within(main).queryByText(/\d\+/u)).not.toBeInTheDocument();
    expect(
      await screen.findByRole('link', { name: 'Runs, 142 running' }),
    ).toBeVisible();
    expect(
      runQueries.some(
        (query) =>
          query.get('status') === 'running' &&
          query.get('createdAtBefore') === null,
      ),
    ).toBe(false);
  });
  it('labels the Loom with exact window and lane totals, over 7 days too', async () => {
    const statisticsQueries: URLSearchParams[] = [];
    const runQueries: URLSearchParams[] = [];
    mockServer.use(
      ...identityHandlers(readerCapabilities),
      workflowHandlers(),
      ...runHandlers(
        {
          statisticsSeen: statisticsQueries,
          statistics: (query) => {
            const week = query.get('window') === '7d';
            return fixtureStatistics({
              window: query.get('window') ?? '24h',
              byStatus: { succeeded: week ? 40 : 11, failed: 1 },
              workflows: [
                {
                  workflowId,
                  workflowName: 'Daily intake',
                  total: week ? 41 : 12,
                },
              ],
            });
          },
        },
        runQueries,
      ),
    );

    await renderLoadedApp(`/w/${workspaceId}`);
    expect(
      await screen.findByText(
        '12 runs in the last hour.',
        undefined,
        coldStart,
      ),
    ).toBeVisible();
    const event = userEvent.setup();
    await event.click(screen.getByText(/List the 2 runs on this timeline/u));
    const lane = screen.getByRole('region', { name: 'Daily intake' });
    expect(within(lane).getByText('12 runs in the last hour')).toBeVisible();

    await event.click(screen.getByRole('button', { name: '7 days' }));
    expect(
      await screen.findByText('41 runs in the last 7 days.'),
    ).toBeVisible();
    expect(statisticsQueries.map(String)).toContain(
      'window=7d&breakdown=workflow',
    );
    const weekStart = runQueries
      .filter(
        (query) =>
          query.get('status') === null && query.get('createdAtFrom') !== null,
      )
      .map((query) => Date.parse(query.get('createdAtFrom') ?? ''))
      .sort((left, right) => left - right)[0];
    expect(Date.now() - (weekStart ?? 0)).toBeGreaterThan(6.9 * 86_400_000);
  });
  it('opens a new workflow from the header and search from workspace navigation', async () => {
    mockServer.use(
      ...identityHandlers([...readerCapabilities, 'workflow:create']),
      workflowHandlers(),
      ...runHandlers(),
    );

    await renderLoadedApp(`/w/${workspaceId}`);
    const main = await screen.findByRole('main', undefined, coldStart);
    expect(
      await within(main).findByRole('link', { name: 'New workflow' }),
    ).toHaveAttribute('href', `/w/${workspaceId}/workflows?create=true`);
    await userEvent.setup().click(await workspaceSearch());
    expect(
      await screen.findByRole('dialog', { name: 'Search Pertexo' }),
    ).toBeVisible();
  });
  it('finds any workflow by name from the palette, not only recent ones', async () => {
    const older = workflow({
      id: '77777777-7777-4777-8777-777777777777',
      name: 'Reconcile customers 0517',
    });
    mockServer.use(
      ...identityHandlers(readerCapabilities),
      http.get(
        `http://pertexo.test/v1/workspaces/${workspaceId}/workflows`,
        ({ request }) => {
          // The first page holds recent workflows; a name query searches all.
          const query = new URL(request.url).searchParams.get('query');
          if (query === null)
            return HttpResponse.json({ items: [workflow()], nextCursor: null });
          return HttpResponse.json({
            items: query.toLowerCase() === 'customers 0517' ? [older] : [],
            nextCursor: null,
          });
        },
      ),
      ...runHandlers(),
    );
    await renderLoadedApp(`/w/${workspaceId}`);
    const event = userEvent.setup();
    await event.click(await workspaceSearch());
    const palette = await screen.findByRole('dialog', {
      name: 'Search Pertexo',
    });
    await event.type(
      within(palette).getByRole('combobox', {
        name: 'Search pages, workflows and actions',
      }),
      'customers 0517',
    );
    expect(
      await within(palette).findByRole(
        'option',
        { name: 'Reconcile customers 0517' },
        { timeout: 3_000 },
      ),
    ).toBeVisible();
  });
});

async function workspaceSearch() {
  await screen.findByRole('main', undefined, coldStart);
  const search = screen
    .getAllByRole('navigation', { name: 'Workspace' })
    .map((nav) => within(nav).queryByRole('button', { name: /^Search$/u }))
    .find((button) => button !== null);
  if (search === undefined)
    throw new Error('Expected Search in the workspace navigation');
  return search;
}
