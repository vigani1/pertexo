import { screen, waitFor, within } from '@testing-library/react';

import { formatCalendarDay } from '@/lib/format/time';

import userEvent from '@testing-library/user-event';

import { HttpResponse, http } from 'msw/http';

import { describe, expect, it } from 'vitest';

import {
  apiBase,
  coldStart,
  fixtureIds,
  fixtureRun,
  fixtureStatistics,
  identityHandlers,
  statisticsHandler,
} from '../../../support/fixtures/run';

import { mockServer } from '../../../support/mock-server';

import { renderLoadedApp } from '../../../support/render-app';

import {
  chooseOption,
  firstRunId,
  historyReads,
  latest,
  readerCapabilities,
  workflowId,
  workflowReads,
  workspaceId,
} from './list/fixture';

describe('workspace runs', () => {
  it('shows exact live counts in history options from one statistics read', async () => {
    const requests: URLSearchParams[] = [];
    const statistics: URLSearchParams[] = [];
    mockServer.use(
      ...identityHandlers(readerCapabilities),
      ...workflowReads(),
      statisticsHandler(
        () =>
          fixtureStatistics({
            current: { running: 101, waiting: 7, queued: 0 },
          }),
        statistics,
      ),
      ...historyReads(requests),
    );
    await renderLoadedApp(`/w/${workspaceId}/runs`);
    const header = within(
      (
        await screen.findByRole(
          'heading',
          { level: 1, name: 'Runs' },
          coldStart,
        )
      ).closest('header') ?? document.body,
    );
    expect(header.getByText(/newest first$/u)).toBeVisible();
    expect(header.queryByText('101')).not.toBeInTheDocument();
    const options = screen.getByText('History options');
    await userEvent.setup().click(options);
    const historyOptions = within(options.closest('details') ?? document.body);
    expect(await historyOptions.findByText('101')).toBeVisible();
    expect(historyOptions.getByText('7')).toBeVisible();
    expect(historyOptions.queryByText(/\d\+/u)).not.toBeInTheDocument();
    expect(statistics.map(String)).toEqual(['window=24h']);
    expect(requests.every((query) => query.get('status') === null)).toBe(true);
  });
  it('keeps filters in the URL and sends the chosen bounds', async () => {
    const requests: URLSearchParams[] = [];
    mockServer.use(
      ...identityHandlers(readerCapabilities),
      ...workflowReads(),
      ...historyReads(requests),
    );
    const { router } = await renderLoadedApp(`/w/${workspaceId}/runs`);
    const event = userEvent.setup();
    await screen.findByRole('heading', { level: 1, name: 'Runs' }, coldStart);

    await chooseOption('Status', 'Succeeded');
    await waitFor(() => {
      expect(latest(requests).get('status')).toBe('succeeded');
    });
    expect(router.state.location.search).toMatchObject({ status: 'succeeded' });

    await event.type(screen.getByLabelText('Workflow name'), 'Cust{Enter}');
    await waitFor(() => {
      expect(latest(requests).get('workflowNamePrefix')).toBe('Cust');
    });

    await event.click(screen.getByRole('button', { name: 'When: Pick dates' }));
    // One click selects a range of just that day.
    const today = await screen.findByRole('button', { current: 'date' });
    await event.click(today);
    expect(today).toHaveAttribute('aria-pressed', 'true');
    const now = new Date();
    const localFrom = new Date(now.getFullYear(), now.getMonth(), now.getDate())
      .toISOString()
      .replace('.000Z', '.000000Z');
    const localBefore = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1,
    )
      .toISOString()
      .replace('.000Z', '.000000Z');
    await waitFor(() => {
      expect(latest(requests).get('createdAtFrom')).toBe(localFrom);
      expect(latest(requests).get('createdAtBefore')).toBe(localBefore);
      expect(latest(requests).get('after')).toBeNull();
    });
    expect(router.state.location.search).toMatchObject({ range: 'custom' });
    const yesterday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - 1,
    );
    await event.keyboard('{ArrowLeft}');
    const calendar = within(
      screen.getByRole('dialog', { name: 'When runs started' }),
    );
    await event.click(
      calendar.getByRole('button', {
        name: new RegExp(formatCalendarDay(yesterday), 'u'),
      }),
    );
    await waitFor(() => {
      expect(latest(requests).get('createdAtFrom')).toBe(
        yesterday.toISOString().replace('.000Z', '.000000Z'),
      );
      expect(latest(requests).get('createdAtBefore')).toBe(localBefore);
    });

    await event.click(
      screen.getByRole('button', { name: 'Remove filter Status: Succeeded' }),
    );
    await waitFor(() => {
      expect(router.state.location.search).not.toHaveProperty('status');
    });
    router.history.back();
    await waitFor(() => {
      expect(router.state.location.search).toMatchObject({
        status: 'succeeded',
      });
    });
    await event.click(screen.getByRole('button', { name: 'Clear filters' }));
    await waitFor(() => {
      expect(router.state.location.search).toEqual({});
    });
  });
  it('jumps to one of the last seven days with one click and lets go with another', async () => {
    const requests: URLSearchParams[] = [];
    mockServer.use(
      ...identityHandlers(readerCapabilities),
      ...workflowReads(),
      ...historyReads(requests),
    );
    const { router } = await renderLoadedApp(`/w/${workspaceId}/runs`);
    const event = userEvent.setup();
    const strip = await screen.findByRole(
      'group',
      { name: 'Jump to a day' },
      coldStart,
    );
    const days = within(strip).getAllByRole('button');
    expect(days).toHaveLength(7);
    const today = within(strip).getByRole('button', { name: /^Today, / });
    await event.click(today);
    const now = new Date();
    const localFrom = new Date(now.getFullYear(), now.getMonth(), now.getDate())
      .toISOString()
      .replace('.000Z', '.000000Z');
    await waitFor(() => {
      expect(latest(requests).get('createdAtFrom')).toBe(localFrom);
    });
    expect(today).toHaveAttribute('aria-pressed', 'true');
    await event.click(today);
    await waitFor(() => {
      expect(router.state.location.search).toEqual({});
    });
    expect(today).toHaveAttribute('aria-pressed', 'false');
  });
  it('picks a workflow from the typeahead and narrows by trigger locally', async () => {
    const requests: URLSearchParams[] = [];
    mockServer.use(
      ...identityHandlers(readerCapabilities),
      ...workflowReads(),
      ...historyReads(requests),
    );
    const { router } = await renderLoadedApp(`/w/${workspaceId}/runs`);
    const event = userEvent.setup();
    await event.click(
      await screen.findByRole('button', { name: 'Load more' }, coldStart),
    );
    await screen.findByRole('button', { name: 'Copy run ID ffff…ffff' });

    await chooseOption('Trigger', 'Webhook');
    await waitFor(() => {
      expect(
        screen.queryByRole('button', { name: 'Copy run ID eeee…eeee' }),
      ).not.toBeInTheDocument();
    });
    expect(
      screen.getByRole('button', { name: 'Copy run ID ffff…ffff' }),
    ).toBeVisible();
    expect(requests.every((query) => query.get('trigger') === null)).toBe(true);

    await event.type(screen.getByLabelText('Workflow name'), 'Custo');
    await event.click(
      await screen.findByRole('option', { name: 'Customer onboarding' }),
    );
    await waitFor(() => {
      expect(latest(requests).get('workflowId')).toBe(workflowId);
    });
    expect(router.state.location.search).toMatchObject({
      workflowId,
      trigger: 'webhook',
    });
    expect(
      await screen.findByRole('button', {
        name: 'Remove filter Workflow: Customer onboarding',
      }),
    ).toBeVisible();
  });
  it('drops unknown or malformed URL keys instead of failing the page', async () => {
    const requests: URLSearchParams[] = [];
    mockServer.use(
      ...identityHandlers(readerCapabilities),
      ...workflowReads(),
      ...historyReads(requests),
    );
    await renderLoadedApp(
      `/w/${workspaceId}/runs?status=sideways&createdAtFrom=yesterday&workflowId=nope&unknown=1&trigger=webhook`,
    );
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Runs' }, coldStart),
    ).toBeVisible();
    await waitFor(() => {
      expect(requests.length).toBeGreaterThan(0);
    });
    const [query] = requests;
    expect(query?.get('status')).toBeNull();
    expect(query?.get('createdAtFrom')).toBeNull();
    expect(query?.get('workflowId')).toBeNull();
    expect(
      screen.getByRole('button', { name: 'Remove filter Trigger: Webhook' }),
    ).toBeVisible();
  });
  it('keeps long applied filters inspectable and keyboard removable', async () => {
    const longPrefix = 'W'.repeat(128);
    mockServer.use(
      ...identityHandlers(readerCapabilities),
      ...workflowReads(),
      http.get(`${apiBase}/runs`, () =>
        HttpResponse.json({ items: [], nextCursor: null }),
      ),
    );
    const { router } = await renderLoadedApp(
      `/w/${workspaceId}/runs?workflowNamePrefix=${longPrefix}&workflowId=${workflowId}`,
    );
    const chip = await screen.findByRole(
      'button',
      { name: `Remove filter Name: ${longPrefix}` },
      coldStart,
    );
    expect(chip).toHaveAttribute('title', `Name: ${longPrefix}`);
    chip.focus();
    await userEvent.setup().keyboard('{Enter}');
    await waitFor(() => {
      expect(router.state.location.search).not.toHaveProperty(
        'workflowNamePrefix',
      );
    });
    expect(router.state.location.search).toMatchObject({ workflowId });
    expect(
      await screen.findByRole('button', {
        name: 'Remove filter Workflow: Customer onboarding',
      }),
    ).toBeVisible();
    expect(
      screen.getByRole('heading', { name: 'No runs match these filters' }),
    ).toBeVisible();
  });
  it('keeps cached runs visible when a background refresh fails', async () => {
    let response: 'ok' | 'failed' = 'ok';
    mockServer.use(
      ...identityHandlers(readerCapabilities),
      ...workflowReads(),
      http.get(`${apiBase}/runs`, () =>
        response === 'ok'
          ? HttpResponse.json({
              items: [fixtureRun(firstRunId, 'succeeded')],
              nextCursor: null,
            })
          : HttpResponse.error(),
      ),
    );
    const { queryClient } = await renderLoadedApp(`/w/${workspaceId}/runs`);
    const row = await screen.findByRole(
      'button',
      { name: 'Copy run ID eeee…eeee' },
      coldStart,
    );
    response = 'failed';
    await queryClient.refetchQueries({
      queryKey: ['identity', fixtureIds.user, 'workspace', workspaceId, 'runs'],
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      /Couldn’t refresh. Showing results from/u,
    );
    expect(row).toBeVisible();
    response = 'ok';
    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => {
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
  });
});
