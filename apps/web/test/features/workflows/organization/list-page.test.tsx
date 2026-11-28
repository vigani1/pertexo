import { coldStart } from '../../../support/fixtures/run';
import type { AccessibleWorkspace } from '@pertexo/contracts';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw/http';
import { describe, expect, it } from 'vitest';
import { mockServer } from '../../../support/mock-server';
import { renderLoadedApp } from '../../../support/render-app';
import { parseWorkflowListSearch } from '@/features/workflows/model/list-view';
import {
  api,
  discoveryHandlers,
  draftHandler,
  summary,
  workflowId,
  secondWorkflowId,
  workspaceId,
  userId,
} from '../list/fixtures';
import { workflowOrganizationKeys } from '@/features/workflows/data/organization/workflow-organization.queries';

const folderId = '11111111-1111-4111-8111-111111111111';
const tagId = '22222222-2222-4222-8222-222222222222';
const organization = {
  organizationRevision: 1,
  folderId,
  tags: [{ id: tagId, key: 'ops', revision: 1 }],
  isFavorite: true,
};
function install(
  read: (url: URL) => Record<string, unknown>,
  capabilities: Readonly<AccessibleWorkspace['capabilities']> = [
    'workflow:create',
    'workflow:update',
    'connection:read',
  ],
) {
  mockServer.use(
    ...discoveryHandlers(capabilities),
    draftHandler(),
    http.get(`${api}/workflow-folders`, () =>
      HttpResponse.json({
        items: [
          {
            id: folderId,
            name: 'Operations',
            parentId: null,
            revision: 1,
            depth: 1,
          },
        ],
      }),
    ),
    http.get(`${api}/workflow-tags`, () =>
      HttpResponse.json({ items: organization.tags, nextCursor: null }),
    ),
    http.get(`${api}/workflows`, ({ request }) =>
      HttpResponse.json(read(new URL(request.url))),
    ),
  );
}
function page(
  id = workflowId,
  name = 'Daily intake',
  nextCursor: string | null = null,
) {
  return { items: [{ workflow: summary(id, name), organization }], nextCursor };
}

describe('owned organization workflow list integration', () => {
  it('retires denied rows, tags and private favorites without opening a command dialog', async () => {
    install(() => page());
    const { queryClient } = await renderLoadedApp(
      `/w/${workspaceId}/workflows?folderId=${folderId}&tagId=${tagId}`,
    );
    await screen.findByRole('link', { name: 'Daily intake' }, coldStart);
    if (
      screen
        .getByRole('button', { name: /^Filters/u })
        .getAttribute('aria-expanded') !== 'true'
    )
      await userEvent.click(screen.getByRole('button', { name: /^Filters/u }));
    // The folder heading and its filter choice both name it.
    expect(await screen.findAllByText('Operations')).not.toHaveLength(0);
    mockServer.use(
      http.get(`${api}/workflows`, ({ request }) =>
        new URL(request.url).searchParams
          .get('include')
          ?.includes('organization') === true
          ? HttpResponse.json({}, { status: 403 })
          : HttpResponse.json({
              items: [summary(workflowId, 'Daily intake')],
              nextCursor: null,
            }),
      ),
    );
    await queryClient.invalidateQueries({
      queryKey: [
        ...workflowOrganizationKeys.scope(userId, workspaceId),
        'list',
      ],
    });
    await screen.findByText('Workflows didn’t load');
    expect(
      screen.queryByRole('link', { name: 'Daily intake' }),
    ).not.toBeInTheDocument();
    expect(screen.queryAllByText('Operations')).toHaveLength(0);
    expect(
      screen.queryByRole('button', {
        name: 'Remove favorite for Daily intake',
      }),
    ).not.toBeInTheDocument();
    if (
      screen
        .getByRole('button', { name: /^Filters/u })
        .getAttribute('aria-expanded') !== 'true'
    )
      await userEvent.click(screen.getByRole('button', { name: /^Filters/u }));
    expect(
      screen.getByRole('combobox', { name: 'Filter by tag' }),
    ).toBeDisabled();
  });

  it('keeps an authorized organization snapshot with stale disclosure after503', async () => {
    install(() => page());
    const { queryClient } = await renderLoadedApp(
      `/w/${workspaceId}/workflows`,
    );
    await screen.findByRole('link', { name: 'Daily intake' });
    mockServer.use(
      http.get(`${api}/workflows`, () =>
        HttpResponse.json({}, { status: 503 }),
      ),
    );
    await queryClient.invalidateQueries({
      queryKey: [
        ...workflowOrganizationKeys.scope(userId, workspaceId),
        'list',
      ],
    });
    expect(screen.getByRole('link', { name: 'Daily intake' })).toBeVisible();
    await userEvent.click(
      screen.getByRole('button', { name: 'Actions for Daily intake' }),
    );
    expect(
      await screen.findByRole('menuitem', { name: 'Remove favorite' }),
    ).toBeVisible();
    await screen.findByText(/couldn’t refresh/i);
  });
  it('binds all filters on the server and retains them through sort and view navigation', async () => {
    const reads: URL[] = [];
    install((url) => {
      reads.push(url);
      return page();
    });
    const { router } = await renderLoadedApp(
      `/w/${workspaceId}/workflows?query=Ops&folderId=root&tagId=${tagId}&favoritesOnly=true&view=all`,
    );
    await screen.findByRole('link', { name: 'Daily intake' }, coldStart);
    const organizedRead = reads.find(
      (url) =>
        url.searchParams.get('include')?.includes('organization') === true,
    );
    expect(organizedRead).toBeDefined();
    for (const [key, value] of Object.entries({
      query: 'Ops',
      folderId: 'root',
      tagId,
      favoritesOnly: 'true',
      view: 'all',
    }))
      expect(organizedRead?.searchParams.get(key)).toBe(value);
    if (
      screen
        .getByRole('button', { name: /^Filters/u })
        .getAttribute('aria-expanded') !== 'true'
    )
      await userEvent.click(screen.getByRole('button', { name: /^Filters/u }));
    await userEvent.click(screen.getByRole('button', { name: 'Archived' }));
    await waitFor(() => {
      expect(
        parseWorkflowListSearch(router.state.location.search),
      ).toMatchObject({
        view: 'archived',
        query: 'Ops',
        folderId: 'root',
        tagId,
        favoritesOnly: 'true',
      });
    });
    expect(
      screen.getByRole('searchbox', { name: 'Search workflows' }),
    ).toHaveValue('Ops');
  });
  it('keeps private favorites available without exposing organization editing to a read-only capability snapshot', async () => {
    install(() => page(), []);
    await renderLoadedApp(`/w/${workspaceId}/workflows`);
    await screen.findByRole('link', { name: 'Daily intake' });
    expect(
      screen.queryByRole('checkbox', { name: 'Select Daily intake' }),
    ).not.toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('button', { name: 'Actions for Daily intake' }),
    );
    expect(
      await screen.findByRole('menuitem', { name: 'Remove favorite' }),
    ).toBeVisible();
    expect(
      screen.queryByRole('menuitem', { name: 'Organize…' }),
    ).not.toBeInTheDocument();
  });

  it('selects only explicit loaded rows, keeps pagination and clears selection at a new filter scope', async () => {
    const reads: URL[] = [];
    install((url) => {
      reads.push(url);
      return url.searchParams.has('after')
        ? page(secondWorkflowId, 'Second workflow')
        : page(workflowId, 'Daily intake', 'signed.next');
    });
    await renderLoadedApp(`/w/${workspaceId}/workflows`);
    const event = userEvent.setup();
    await screen.findByRole('checkbox', { name: 'Select Daily intake' });
    expect(
      screen.queryByRole('button', { name: 'Organize selected…' }),
    ).not.toBeInTheDocument();
    await event.click(
      screen.getByRole('checkbox', { name: 'Select Daily intake' }),
    );
    expect(
      screen.getByRole('button', { name: 'Organize selected…' }),
    ).toBeEnabled();
    await event.click(screen.getByRole('button', { name: 'Load more' }));
    await screen.findByRole('checkbox', { name: 'Select Second workflow' });
    expect(
      screen.getByRole('checkbox', { name: 'Select Daily intake' }),
    ).toBeChecked();
    expect(
      screen.getByRole('checkbox', { name: 'Select Second workflow' }),
    ).not.toBeChecked();
    if (
      screen
        .getByRole('button', { name: /^Filters/u })
        .getAttribute('aria-expanded') !== 'true'
    )
      await event.click(screen.getByRole('button', { name: /^Filters/u }));
    await event.click(screen.getByRole('button', { name: 'My favorites' }));
    await waitFor(() => {
      expect(reads.at(-1)?.searchParams.get('favoritesOnly')).toBe('true');
    });
    await waitFor(() => {
      expect(
        screen.getByRole('checkbox', { name: 'Select Daily intake' }),
      ).not.toBeChecked();
    });
    expect(
      screen.queryByRole('button', { name: 'Organize selected…' }),
    ).not.toBeInTheDocument();
    expect(reads.at(-1)?.searchParams.has('after')).toBe(false);
  });
  it('searches literal names across unloaded pages and can clear filters from an empty result', async () => {
    const reads: URL[] = [];
    install((url) => {
      reads.push(url);
      return url.searchParams.has('query')
        ? { items: [], nextCursor: null }
        : page();
    });
    const { router } = await renderLoadedApp(`/w/${workspaceId}/workflows`);
    const event = userEvent.setup();
    await screen.findByRole('link', { name: 'Daily intake' }, coldStart);
    await event.type(
      screen.getByRole('searchbox', { name: 'Search workflows' }),
      ' Ops%_ ',
    );
    await screen.findByText('No workflows match these filters');
    expect(reads.at(-1)?.searchParams.get('query')).toBe('Ops%_');
    expect(router.state.location.search).toMatchObject({ query: ' Ops%_ ' });
    if (
      screen
        .getByRole('button', { name: /^Filters/u })
        .getAttribute('aria-expanded') !== 'true'
    )
      await event.click(screen.getByRole('button', { name: /^Filters/u }));
    await event.click(screen.getByRole('button', { name: 'Clear filters' }));
    await screen.findByRole('link', { name: 'Daily intake' }, coldStart);
    expect(
      screen.getByRole('searchbox', { name: 'Search workflows' }),
    ).toHaveValue('');
  });
  it('keeps missing organization unavailable rather than rendering summary data as empty metadata', async () => {
    install(() => ({
      items: [summary(workflowId, 'Unsafe legacy response')],
      nextCursor: null,
    }));
    await renderLoadedApp(`/w/${workspaceId}/workflows`);
    await screen.findByText('Workflows didn’t load');
    if (
      screen
        .getByRole('button', { name: /^Filters/u })
        .getAttribute('aria-expanded') !== 'true'
    )
      await userEvent.click(screen.getByRole('button', { name: /^Filters/u }));
    expect(
      screen.queryByText('Unsafe legacy response'),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Clear filters' })).toBeVisible();
  });
});
