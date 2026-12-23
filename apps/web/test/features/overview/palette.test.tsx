import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw/http';
import { describe, expect, it } from 'vitest';
import { coldStart, identityHandlers } from '../../support/fixtures/run';
import { mockServer } from '../../support/mock-server';
import { renderLoadedApp } from '../../support/render-app';
import {
  readerCapabilities,
  runHandlers,
  workflow,
  workspaceId,
  workspaceSearch,
} from './page/fixture';

describe('workspace search', () => {
  it('suggests no archived workflow until someone searches for it', async () => {
    const archived = workflow({
      id: '77777777-7777-4777-8777-777777777777',
      name: 'Retired export',
      lifecycleStatus: 'archived',
    });
    mockServer.use(
      ...identityHandlers(readerCapabilities),
      http.get(
        `http://pertexo.test/v1/workspaces/${workspaceId}/workflows`,
        () =>
          HttpResponse.json({
            items: [archived, workflow()],
            nextCursor: null,
          }),
      ),
      ...runHandlers(),
    );
    await renderLoadedApp(`/w/${workspaceId}`);
    const event = userEvent.setup();
    await event.click(await workspaceSearch());
    const palette = within(
      await screen.findByRole('dialog', { name: 'Search Pertexo' }),
    );
    expect(
      await palette.findByRole('option', { name: workflow().name }),
    ).toBeVisible();
    expect(
      palette.queryByRole('option', { name: /Retired export/u }),
    ).toBeNull();
    await event.type(
      palette.getByRole('combobox', {
        name: 'Search pages, workflows and actions',
      }),
      'retired',
    );
    expect(
      await palette.findByRole(
        'option',
        { name: /Retired export/u },
        { timeout: 3_000 },
      ),
    ).toHaveTextContent('Archived');
  });
  it('offers home and search from an address that leads nowhere', async () => {
    mockServer.use(...identityHandlers(readerCapabilities), ...runHandlers());
    await renderLoadedApp(`/w/${workspaceId}/nothing-here`);
    const main = within(await screen.findByRole('main', undefined, coldStart));
    expect(
      await main.findByRole('heading', { name: 'This page doesn’t exist' }),
    ).toBeVisible();
    expect(main.getByRole('link', { name: 'Go home' })).toHaveAttribute(
      'href',
      `/w/${workspaceId}`,
    );
    await userEvent
      .setup()
      .click(main.getByRole('button', { name: /Search/u }));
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
