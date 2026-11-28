import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { expect, it } from 'vitest';
import { formatCalendarDay } from '@/lib/format/time';
import {
  apiBase,
  coldStart,
  identityHandlers,
} from '../../../support/fixtures/run';
import { mockServer } from '../../../support/mock-server';
import { renderLoadedApp } from '../../../support/render-app';
import {
  historyReads,
  readerCapabilities,
  workflowReads,
  workspaceId,
} from './list/fixture';

it('shows the same server counts in the day strip and calendar before loading more runs', async () => {
  const requests: URLSearchParams[] = [];
  mockServer.use(
    ...identityHandlers(readerCapabilities),
    ...workflowReads(),
    ...historyReads(),
    http.get(`${apiBase}/run-days`, ({ request }) => {
      const query = new URL(request.url).searchParams;
      requests.push(query);
      const today = new Date();
      const day = `${String(today.getFullYear())}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
      return HttpResponse.json({
        items: [{ day, runs: 48, failed: 2, finished: 47 }],
      });
    }),
  );
  await renderLoadedApp(`/w/${workspaceId}/runs`);

  const strip = await screen.findByRole(
    'group',
    { name: 'Jump to a day' },
    coldStart,
  );
  const day = await within(strip).findByRole('button', {
    name: /Today.*48 runs.*2 failed/u,
  });
  expect(day).toHaveTextContent('48');
  await userEvent
    .setup()
    .click(screen.getByRole('button', { name: 'When: Pick dates' }));
  const calendar = await screen.findByRole('grid');
  expect(screen.getByRole('button', { name: 'Yesterday' })).toBeVisible();
  expect(
    within(calendar).getByRole('button', { name: /48 runs.*2 failed/u }),
  ).toBeVisible();
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (yesterday.getDate() > new Date().getDate()) {
    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: 'Previous month' }));
  }
  const emptyDay = within(calendar).getByRole('button', {
    name: `${formatCalendarDay(yesterday)}, 0 runs`,
  });
  expect(emptyDay.textContent.trim()).toBe(String(yesterday.getDate()));
  expect(requests).toHaveLength(1);
  expect(requests[0]?.get('timeZone')).toBe(
    Intl.DateTimeFormat().resolvedOptions().timeZone,
  );
});
