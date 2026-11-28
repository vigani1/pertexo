import { coldStart } from '../../support/fixtures/run';
import { HttpResponse, http } from 'msw/http';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { mockServer } from '../../support/mock-server';
import { renderLoadedApp } from '../../support/render-app';
import { workspaceWith } from '../workflows/list/fixtures';
import {
  api,
  summary,
  draftResponse,
  emptyGraph,
  etag,
  etagB,
  etagC,
  graphWithNode,
  installQueries,
  olderVersionId,
  problem,
  stepNode,
  version,
  versionId,
  workflowApi,
  workflowId,
  workspaceId,
} from './fixtures';

const versionsPath = `/w/${workspaceId}/workflows/${workflowId}/versions`;

function restoreHandler(
  respond: (precondition: string) => ReturnType<typeof draftResponse>,
) {
  return http.post(
    `${workflowApi}/versions/${versionId}/restore`,
    ({ request }) => respond(request.headers.get('if-match') ?? ''),
  );
}

async function openRestore() {
  const event = userEvent.setup();
  await event.click(
    await screen.findByRole('button', { name: 'Restore to draft' }),
  );
  const dialog = await screen.findByRole('dialog', {
    name: 'Restore v1 to the draft?',
  });
  expect(dialog).toHaveTextContent(
    'Your draft will be replaced by v1. Published versions don’t change.',
  );
  await event.click(
    within(dialog).getByRole('button', { name: 'Restore to draft' }),
  );
  return event;
}

describe('workflow versions tab', () => {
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

  it.each(['active', 'suspended'] as const)(
    'reviews a retained archived version for export in a %s workspace',
    async (status) => {
      installQueries([]);
      mockServer.use(
        http.get('http://pertexo.test/v1/workspaces', () =>
          HttpResponse.json({
            items: [{ ...workspaceWith([]), status }],
            nextCursor: null,
          }),
        ),
        http.get(workflowApi, () =>
          HttpResponse.json({
            workflow: { ...summary, lifecycleStatus: 'archived' },
          }),
        ),
        http.get(`${api}/workflows`, () =>
          HttpResponse.json({ items: [], nextCursor: null }),
        ),
      );
      await renderLoadedApp(versionsPath);
      const event = userEvent.setup();
      await event.click(
        await screen.findByRole('button', { name: 'More for v1' }, coldStart),
      );
      await event.click(
        await screen.findByRole('menuitem', { name: /Export/u }),
      );
      const dialog = await screen.findByRole('dialog', { name: /Export/u });
      expect(
        await within(dialog).findByLabelText('Complete saved source graph'),
      ).toBeVisible();
      expect(
        within(dialog).getByText(/v1 exactly as it was published/u),
      ).toBeVisible();
      await event.click(within(dialog).getByRole('checkbox'));
      expect(
        within(dialog).getByRole('button', { name: 'Download workflow JSON' }),
      ).toBeEnabled();
      expect(
        screen.queryByRole('button', { name: 'Restore to draft' }),
      ).not.toBeInTheDocument();
    },
  );

  it('threads versions newest first, marks the live one and previews what changed', async () => {
    installQueries();
    mockServer.use(
      http.get(`${workflowApi}/versions`, () =>
        HttpResponse.json({
          items: [
            version(olderVersionId, 1, {
              ...emptyGraph,
              nodes: [
                stepNode('hook', 'core.webhook'),
                stepNode('old', 'core.set', 'Tidy fields'),
              ],
            }),
            version(versionId, 2, {
              ...emptyGraph,
              nodes: [
                stepNode('hook', 'core.webhook'),
                stepNode('call', 'http.request', 'Call API'),
              ],
            }),
          ],
          nextCursor: null,
        }),
      ),
    );
    await renderLoadedApp(versionsPath);
    const event = userEvent.setup();
    const list = await screen.findByRole('navigation', { name: 'Versions' });
    const [newest, oldest] = within(list).getAllByRole('button');
    expect(newest).toHaveTextContent(/^v2 live.*Ada Lovelace$/u);
    expect(oldest).toHaveTextContent(/^v1(?! live).*Ada Lovelace$/u);
    const detail = screen.getByRole('article', { name: 'v2' });
    expect(detail).toHaveTextContent(/Live.*by Ada Lovelace · 2 steps/u);
    expect(
      within(detail).getByRole('heading', { name: 'What changed from v1' }),
    ).toBeVisible();

    await event.click(
      within(detail).getByRole('button', { name: 'More for v2' }),
    );
    await event.click(await screen.findByRole('menuitem', { name: 'Preview' }));
    const preview = await screen.findByRole('dialog', { name: 'v2' });
    expect(within(preview).getAllByText('Call API')).toHaveLength(2);
    expect(within(preview).getByText('added')).toBeVisible();
    expect(within(preview).queryByText('changed')).not.toBeInTheDocument();
    expect(within(preview).getByText('removed')).toBeVisible();
    expect(within(preview).getByText('Tidy fields')).toBeVisible();
    expect(within(preview).getByText('Trigger')).toBeVisible();
    expect(within(preview).queryByText('Trigger · Webhook')).toBeNull();
  });
  it('compares any two versions by the steps added, removed or changed', async () => {
    const third = '77777777-7777-4777-8777-777777777777';
    const call = stepNode('call', 'http.request', 'Call API');
    installQueries();
    mockServer.use(
      http.get(`${workflowApi}/versions`, () =>
        HttpResponse.json({
          items: [
            version(olderVersionId, 1, {
              ...emptyGraph,
              nodes: [
                stepNode('hook', 'core.webhook'),
                stepNode('old', 'core.set', 'Tidy fields'),
              ],
            }),
            version(versionId, 2, {
              ...emptyGraph,
              nodes: [stepNode('hook', 'core.webhook'), call],
            }),
            version(third, 3, {
              ...emptyGraph,
              nodes: [
                stepNode('hook', 'core.webhook'),
                { ...call, config: { url: 'https://example.test' } },
                stepNode('notify', 'slack.send_message', 'Tell the team'),
              ],
            }),
          ],
          nextCursor: null,
        }),
      ),
    );
    await renderLoadedApp(versionsPath);
    const event = userEvent.setup();
    await event.click(await screen.findByRole('button', { name: /^v3/u }));
    await event.click(
      screen.getByRole('button', { name: 'Compare with live' }),
    );
    const sheet = await screen.findByRole('dialog', {
      name: 'Compare versions',
    });
    const changes = within(sheet).getByRole('heading', {
      name: 'Changes from v2 to v3',
    }).parentElement;
    if (changes === null) throw new Error('Expected the change summary');
    expect(within(changes).getByText('Tell the team')).toBeVisible();
    expect(within(changes).getByText('changed')).toBeVisible();
    expect(within(changes).getByText('Call API')).toBeVisible();
    // A changed step says what changed about it.
    expect(within(changes).getByText('setup')).toBeVisible();
    expect(within(changes).queryByText('removed')).not.toBeInTheDocument();

    await event.click(within(sheet).getByRole('combobox', { name: 'From' }));
    await event.click(await screen.findByRole('option', { name: /^v1 ·/u }));
    const wider = await within(sheet).findByRole('heading', {
      name: 'Changes from v1 to v3',
    });
    expect(wider.parentElement).toHaveTextContent('removed');
    expect(wider.parentElement).toHaveTextContent('Tidy fields');
    expect(wider.parentElement).not.toHaveTextContent('changed');

    await event.click(within(sheet).getByRole('combobox', { name: 'To' }));
    await event.click(await screen.findByRole('option', { name: /^v1 ·/u }));
    expect(
      await within(sheet).findByText(
        'Pick two different versions to see what changed.',
      ),
    ).toBeVisible();
  });
  it('warns about the recovery copy and links the preserved unpublished draft after restore', async () => {
    installQueries();
    const copyId = '88888888-8888-4888-8888-888888888888';
    mockServer.use(
      restoreHandler(() => draftResponse(emptyGraph, etagB, copyId)),
    );
    await renderLoadedApp(versionsPath);
    const event = userEvent.setup();
    await event.click(
      await screen.findByRole('button', { name: 'Restore to draft' }),
    );
    const dialog = await screen.findByRole('dialog', {
      name: 'Restore v1 to the draft?',
    });
    expect(dialog).toHaveTextContent(
      'Unpublished changes will be saved as a separate disabled copy in the same folder.',
    );
    await event.click(
      within(dialog).getByRole('button', { name: 'Restore to draft' }),
    );
    expect(
      await screen.findByText('Your unpublished changes were saved as a copy:'),
    ).toBeVisible();
    expect(screen.getByRole('link', { name: 'Open copy' })).toHaveAttribute(
      'href',
      `/w/${workspaceId}/workflows/${copyId}`,
    );
  });
  it('restores a version with a freshly read draft ETag', async () => {
    installQueries();
    mockServer.use(
      http.get(`${workflowApi}/draft`, () => draftResponse(emptyGraph, etag)),
      restoreHandler((precondition) => {
        expect(precondition).toBe(etag);
        return draftResponse(emptyGraph, etagB, null);
      }),
    );
    await renderLoadedApp(versionsPath);
    await openRestore();
    // One published version has nothing to compare against.
    expect(
      screen.queryByRole('button', { name: /^Compare/u }),
    ).not.toBeInTheDocument();
    expect(await screen.findByText('Draft restored from v1')).toBeVisible();
    await waitFor(() => {
      expect(
        screen.queryByRole('dialog', { name: 'Restore v1 to the draft?' }),
      ).not.toBeInTheDocument();
    });
  });

  it('recovers the same copy link after a committed restore loses its response', async () => {
    installQueries();
    const copyId = '88888888-8888-4888-8888-888888888888';
    let committed = false;
    const keys: (string | null)[] = [];
    mockServer.use(
      http.get(`${workflowApi}/draft`, () =>
        draftResponse(
          committed ? emptyGraph : graphWithNode('unfinished'),
          committed ? etagB : etag,
        ),
      ),
      http.post(
        `${workflowApi}/versions/${versionId}/restore`,
        ({ request }) => {
          keys.push(request.headers.get('idempotency-key'));
          expect(request.headers.get('if-match')).toBe(etag);
          if (!committed) {
            committed = true;
            return HttpResponse.error();
          }
          return draftResponse(emptyGraph, etagB, copyId);
        },
      ),
    );
    await renderLoadedApp(versionsPath);
    await openRestore();
    expect(
      await screen.findByText('Your unpublished changes were saved as a copy:'),
    ).toBeVisible();
    expect(screen.getByRole('link', { name: 'Open copy' })).toHaveAttribute(
      'href',
      `/w/${workspaceId}/workflows/${copyId}`,
    );
    expect(keys).toHaveLength(2);
    expect(keys[0]).toMatch(/^[0-9a-f-]{36}$/u);
    expect(keys[1]).toBe(keys[0]);
  });

  it('does not overwrite an intervening draft after a lost restore acknowledgement', async () => {
    installQueries();
    const intervening = graphWithNode('another-tab');
    let currentGraph: unknown = graphWithNode('original');
    let currentEtag = etag;
    let restoreCalls = 0;
    mockServer.use(
      http.get(`${workflowApi}/draft`, () =>
        draftResponse(currentGraph, currentEtag),
      ),
      http.post(
        `${workflowApi}/versions/${versionId}/restore`,
        ({ request }) => {
          restoreCalls += 1;
          expect(request.headers.get('if-match')).toBe(etag);
          currentGraph = intervening;
          currentEtag = etagC;
          return restoreCalls === 1
            ? HttpResponse.error()
            : problem(412, 'workflow.revision_conflict');
        },
      ),
    );
    await renderLoadedApp(versionsPath);
    const event = await openRestore();
    expect(
      await screen.findByText(/draft changed while this restore was pending/u),
    ).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Replace newer draft' }),
    ).toBeVisible();
    await event.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(restoreCalls).toBe(2);
    expect(currentGraph).toEqual(intervening);
  });

  it('recovers from 412 only through an explicit replacement confirmation', async () => {
    installQueries();
    let currentGraph: unknown = graphWithNode('original');
    let currentEtag = etag;
    const preconditions: string[] = [];
    mockServer.use(
      http.get(`${workflowApi}/draft`, () =>
        draftResponse(currentGraph, currentEtag),
      ),
      restoreHandler((precondition) => {
        preconditions.push(precondition);
        if (preconditions.length === 1) {
          currentGraph = graphWithNode('concurrent');
          currentEtag = etagB;
          return problem(412, 'workflow.revision_conflict');
        }
        expect(precondition).toBe(etagB);
        currentGraph = emptyGraph;
        currentEtag = etagC;
        return draftResponse(currentGraph, currentEtag, null);
      }),
    );
    await renderLoadedApp(versionsPath);
    const event = await openRestore();
    expect(
      await screen.findByRole('button', { name: 'Replace newer draft' }),
    ).toBeVisible();
    expect(preconditions).toEqual([etag]);
    await event.click(
      screen.getByRole('button', { name: 'Replace newer draft' }),
    );
    await waitFor(() => {
      expect(preconditions).toEqual([etag, etagB]);
    });
    expect(await screen.findByText('Draft restored from v1')).toBeVisible();
    expect(currentGraph).toEqual(emptyGraph);
  });

  it('offers previews but not restore to people who can’t change the draft', async () => {
    installQueries([]);
    await renderLoadedApp(versionsPath);
    await userEvent.click(
      await screen.findByRole('button', { name: /^More for v/u }),
    );
    expect(
      await screen.findByRole('menuitem', { name: 'Preview' }),
    ).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Restore to draft' }),
    ).not.toBeInTheDocument();
  });
});
