import { http } from 'msw/http';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { coldStart } from '../../support/fixtures/run';
import { mockServer } from '../../support/mock-server';
import { renderLoadedApp } from '../../support/render-app';
import {
  draftResponse,
  emptyGraph,
  etag,
  etagB,
  graphWithNode,
  installQueries,
  problem,
  workflowApi,
  workflowId,
  workspaceId,
} from './fixtures';

const settingsPath = `/w/${workspaceId}/workflows/${workflowId}/settings`;

type SavedDraft = Readonly<{
  ifMatch: string | null;
  graph: { settings: Record<string, unknown>; nodes: unknown[] };
}>;

async function chooseDuration(label: string) {
  const event = userEvent.setup();
  const section = await screen.findByRole(
    'region',
    { name: 'Maximum run duration' },
    coldStart,
  );
  await event.click(
    await within(section).findByRole('combobox', {
      name: 'Maximum run duration',
    }),
  );
  await event.click(await screen.findByRole('option', { name: label }));
  return { event, section };
}

describe('workflow settings: run duration', () => {
  it('says a workflow with no setting has no time limit, then saves a new maximum into the draft with its ETag and says to publish', async () => {
    const saves: SavedDraft[] = [];
    let graph: unknown = emptyGraph;
    installQueries();
    mockServer.use(
      http.get(`${workflowApi}/draft`, () =>
        draftResponse(graph, saves.length === 0 ? etag : etagB),
      ),
      http.put(`${workflowApi}/draft`, async ({ request }) => {
        const body = (await request.json()) as {
          graph: SavedDraft['graph'];
        };
        saves.push({ ifMatch: request.headers.get('if-match'), ...body });
        graph = body.graph;
        return draftResponse(graph, etagB);
      }),
    );
    await renderLoadedApp(settingsPath);
    // backend-gaps-18: the page said 1 hour, while acceptance stores no
    // deadline at all.
    const unset = await screen.findByRole(
      'region',
      { name: 'Maximum run duration' },
      coldStart,
    );
    expect(
      await within(unset).findByRole('combobox', {
        name: 'Maximum run duration',
      }),
    ).toHaveTextContent(/no (?:time )?limit/iu);
    expect(unset).not.toHaveTextContent('1 hour');
    const { section } = await chooseDuration('30 minutes');
    expect(
      await screen.findByText('Runs may take up to 30 minutes in the draft'),
    ).toBeVisible();
    expect(saves).toHaveLength(1);
    expect(saves[0]?.ifMatch).toBe(etag);
    expect(saves[0]?.graph.settings).toEqual({ maxRunDurationMs: 1_800_000 });
    expect(
      await within(section).findByText(
        // backend-gaps-18: a graph with no setting has no deadline, not an hour.
        'The draft says 30 minutes. Live v1 has no time limit until you publish.',
      ),
    ).toBeVisible();
  });

  it('applies again to the latest draft only when asked after a conflict', async () => {
    const saves: SavedDraft[] = [];
    let current: { graph: unknown; etag: string } = {
      graph: emptyGraph,
      etag,
    };
    installQueries();
    mockServer.use(
      http.get(`${workflowApi}/draft`, () =>
        draftResponse(current.graph, current.etag),
      ),
      http.put(`${workflowApi}/draft`, async ({ request }) => {
        const body = (await request.json()) as {
          graph: SavedDraft['graph'];
        };
        saves.push({ ifMatch: request.headers.get('if-match'), ...body });
        if (saves.length === 1) {
          // Someone saved a new step meanwhile.
          current = { graph: graphWithNode('theirs'), etag: etagB };
          return problem(412, 'workflow.revision_conflict');
        }
        current = { graph: body.graph, etag: `"draft.${'d'.repeat(43)}"` };
        return draftResponse(current.graph, current.etag);
      }),
    );
    await renderLoadedApp(settingsPath);
    const { event, section } = await chooseDuration('15 minutes');
    expect(
      await within(section).findByText(
        /The draft changed while this was saving/u,
      ),
    ).toBeVisible();
    expect(saves).toHaveLength(1);
    await event.click(
      await within(section).findByRole('button', { name: 'Apply again' }),
    );
    expect(
      await screen.findByText('Runs may take up to 15 minutes in the draft'),
    ).toBeVisible();
    expect(saves[1]?.ifMatch).toBe(etagB);
    // Their new step is kept.
    expect(saves[1]?.graph.nodes).toHaveLength(1);
    expect(saves[1]?.graph.settings).toEqual({ maxRunDurationMs: 900_000 });
  });

  it('states the duration without offering changes to roles that can’t edit', async () => {
    installQueries([]);
    await renderLoadedApp(settingsPath);
    const section = await screen.findByRole(
      'region',
      { name: 'Maximum run duration' },
      coldStart,
    );
    expect(
      await within(section).findByText(/Runs have no time limit in the draft/u),
    ).toHaveTextContent(
      'Your role (Owner) can’t change how long runs may take. Builders and admins can.',
    );
    expect(within(section).queryByRole('combobox')).not.toBeInTheDocument();
  });
});
