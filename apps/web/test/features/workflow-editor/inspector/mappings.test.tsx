import type { WorkflowGraphContract } from '@pertexo/contracts';

import { fireEvent, screen, waitFor, within } from '@testing-library/react';

import userEvent from '@testing-library/user-event';

import { describe, expect, it } from 'vitest';

import {
  findCanvas,
  pressSave,
  openWorkflowMenu,
} from '../../../support/fixtures/editor-actions';
import { graphWithMappingNodes } from '../../../support/fixtures/editor-graph';
import {
  editorHandlers,
  editorPath,
  manualDefinition,
  mappingDefinition,
} from '../../../support/fixtures/workflow-editor';

import { mockServer } from '../../../support/mock-server';

import { renderLoadedApp } from '../../../support/render-app';

describe('workflow editor live input mappings', { timeout: 30_000 }, () => {
  it('opens a step with nothing to set up on its inputs', async () => {
    mockServer.use(
      ...editorHandlers(() => undefined, {
        graph: graphWithMappingNodes(),
        definitions: [
          manualDefinition,
          {
            ...mappingDefinition,
            configSchema: { type: 'object', properties: {} },
          },
        ],
      }),
    );
    await renderLoadedApp(editorPath);
    const event = userEvent.setup();
    fireEvent.click((await findCanvas()).getByText('Target'));
    expect(await screen.findByRole('tab', { name: 'Inputs' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await event.click(screen.getByRole('tab', { name: 'Setup' }));
    expect(await screen.findByText(/Nothing to set up here/u)).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Edit as JSON' })).toBeNull();
    await event.click(screen.getByRole('button', { name: 'Go to Inputs' }));
    expect(screen.getByRole('tab', { name: 'Inputs' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });
  it('applies typed input mappings live and saves them through the draft pipeline', async () => {
    let savedGraph: WorkflowGraphContract | undefined;
    mockServer.use(
      ...editorHandlers(
        (_request, body) => {
          savedGraph = body.graph;
        },
        {
          graph: graphWithMappingNodes(),
          definitions: [manualDefinition, mappingDefinition],
        },
      ),
    );
    await renderLoadedApp(editorPath, { strict: true });
    const event = userEvent.setup();
    fireEvent.click((await findCanvas()).getByText('Target'));
    await event.click(screen.getByRole('tab', { name: 'Inputs' }));
    const inputs = screen.getByRole('region', { name: 'Inputs' });
    expect(within(inputs).getByText(/No input mappings/u)).toBeVisible();

    await event.click(
      within(inputs).getByRole('button', { name: 'Add input' }),
    );
    let rows = within(inputs).getAllByRole('listitem');
    await event.type(
      within(rows[0] ?? inputs).getByLabelText('Field'),
      'customer',
    );
    await event.click(
      within(rows[0] ?? inputs).getByRole('button', { name: 'Step output' }),
    );
    const outputPath = within(rows[0] ?? inputs).getByLabelText('Output path');
    await event.clear(outputPath);
    await event.type(outputPath, '$.customer');

    await event.click(
      within(inputs).getByRole('button', { name: 'Add input' }),
    );
    rows = within(inputs).getAllByRole('listitem');
    await event.type(
      within(rows[1] ?? inputs).getByLabelText('Field'),
      'requestedBy',
    );
    await event.click(
      within(rows[1] ?? inputs).getByRole('button', { name: 'Run input' }),
    );
    const runPath = within(rows[1] ?? inputs).getByLabelText('Run input path');
    await event.clear(runPath);
    await event.type(runPath, '$.actor.name');

    await event.click(
      within(inputs).getByRole('button', { name: 'Add input' }),
    );
    rows = within(inputs).getAllByRole('listitem');
    await event.type(
      within(rows[2] ?? inputs).getByLabelText('Field'),
      'active',
    );
    await event.click(
      within(rows[2] ?? inputs).getByRole('switch', { name: 'Value' }),
    );

    expect(screen.getByText('Unsaved')).toBeVisible();
    pressSave();
    await waitFor(() => {
      expect(savedGraph?.nodes[1]?.inputMappings).toEqual({
        customer: { kind: 'node_output', nodeId: 'manual', path: '$.customer' },
        requestedBy: { kind: 'run_input', path: '$.actor.name' },
        active: { kind: 'literal', value: true },
      });
    });
    expect(await screen.findByText(/^Saved/u)).toBeVisible();

    async function replayHistory(action: 'Undo' | 'Redo') {
      for (;;) {
        const menu = await openWorkflowMenu(event);
        const item = menu.getByRole('menuitem', {
          name: new RegExp(`^${action}`, 'u'),
        });
        if (item.getAttribute('aria-disabled') === 'true') {
          await event.keyboard('{Escape}');
          return;
        }
        await event.click(item);
      }
    }
    await replayHistory('Undo');
    expect(
      within(screen.getByRole('region', { name: 'Inputs' })).getByText(
        /No input mappings/u,
      ),
    ).toBeVisible();
    await replayHistory('Redo');
    expect(
      within(screen.getByRole('region', { name: 'Inputs' })).getAllByRole(
        'listitem',
      ),
    ).toHaveLength(3);
  });
  it('keeps an unfinished input as scratch and guards switching steps', async () => {
    let savedGraph: WorkflowGraphContract | undefined;
    mockServer.use(
      ...editorHandlers(
        (_request, body) => {
          savedGraph = body.graph;
        },
        {
          graph: graphWithMappingNodes(),
          definitions: [manualDefinition, mappingDefinition],
        },
      ),
    );
    await renderLoadedApp(editorPath);
    const event = userEvent.setup();
    const canvas = await findCanvas();
    fireEvent.click(canvas.getByText('Target'));
    await event.click(screen.getByRole('tab', { name: 'Inputs' }));
    const inputs = screen.getByRole('region', { name: 'Inputs' });
    await event.click(
      within(inputs).getByRole('button', { name: 'Add input' }),
    );
    await event.type(within(inputs).getByLabelText('Field'), 'draft');
    await event.click(within(inputs).getByRole('combobox', { name: 'Type' }));
    await event.click(await screen.findByRole('option', { name: 'JSON' }));
    fireEvent.change(within(inputs).getByLabelText('JSON value'), {
      target: { value: '{' },
    });
    expect(
      within(inputs).getByText('Literal value must be valid JSON.'),
    ).toBeVisible();
    expect(
      screen.getByText('An edit isn’t valid yet, so it isn’t saved.'),
    ).toBeVisible();
    expect(screen.getByText('Unsaved')).toBeVisible();

    fireEvent.click(canvas.getByText('Manual input'));
    expect(
      await screen.findByRole('heading', {
        name: 'Discard the unfinished edit?',
      }),
    ).toBeVisible();
    await event.click(screen.getByRole('button', { name: 'Stay' }));
    expect(within(inputs).getByLabelText('JSON value')).toHaveValue('{');

    fireEvent.click(canvas.getByText('Manual input'));
    await event.click(
      await screen.findByRole('button', { name: 'Discard edit' }),
    );
    expect(
      screen.getByText(/receives the run’s input directly/u),
    ).toBeVisible();
    fireEvent.click(canvas.getByText('Target'));
    const restored = screen.getByRole('region', { name: 'Inputs' });
    // A saved input reads as one compact row until it's opened.
    const summary = within(restored).getByRole('button', {
      name: 'draft from no value',
    });
    expect(summary).toHaveAttribute('aria-expanded', 'false');
    expect(within(restored).queryByLabelText('Field')).toBeNull();
    await event.click(summary);
    expect(summary).toHaveAttribute('aria-expanded', 'true');
    expect(within(restored).getByLabelText('Field')).toHaveValue('draft');
    expect(within(restored).getByLabelText('Value')).toHaveValue('');
    pressSave();
    await waitFor(() => {
      expect(savedGraph?.nodes[1]?.inputMappings).toEqual({
        draft: { kind: 'literal', value: null },
      });
    });
  });
});

describe('workflow editor typed input values', { timeout: 30_000 }, () => {
  it('takes plain text without quotes and carries it over to another type', async () => {
    let savedGraph: WorkflowGraphContract | undefined;
    mockServer.use(
      ...editorHandlers(
        (_request, body) => {
          savedGraph = body.graph;
        },
        {
          graph: graphWithMappingNodes(),
          definitions: [manualDefinition, mappingDefinition],
        },
      ),
    );
    await renderLoadedApp(editorPath);
    const event = userEvent.setup();
    fireEvent.click((await findCanvas()).getByText('Target'));
    await event.click(screen.getByRole('tab', { name: 'Inputs' }));
    const inputs = screen.getByRole('region', { name: 'Inputs' });
    await event.click(
      within(inputs).getByRole('button', { name: 'Add input' }),
    );
    await event.type(within(inputs).getByLabelText('Field'), 'draft');
    await event.type(within(inputs).getByLabelText('Value'), '42');
    pressSave();
    await waitFor(() => {
      expect(savedGraph?.nodes[1]?.inputMappings).toEqual({
        draft: { kind: 'literal', value: '42' },
      });
    });

    await event.click(within(inputs).getByRole('combobox', { name: 'Type' }));
    await event.click(await screen.findByRole('option', { name: 'Number' }));
    expect(within(inputs).getByLabelText('Value')).toHaveValue('42');
    pressSave();
    await waitFor(() => {
      expect(savedGraph?.nodes[1]?.inputMappings).toEqual({
        draft: { kind: 'literal', value: 42 },
      });
    });
  });
});

describe('workflow editor input rows', { timeout: 30_000 }, () => {
  it('reads each input as field ← source and opens its editor from the keyboard', async () => {
    mockServer.use(
      ...editorHandlers(() => undefined, {
        graph: graphWithMappingNodes({
          customer: {
            kind: 'node_output',
            nodeId: 'manual',
            path: '$.customer',
          },
          active: { kind: 'literal', value: true },
          score: {
            kind: 'expression',
            language: 'jsonata',
            expression: 'amount > 5000',
          },
        }),
        definitions: [manualDefinition, mappingDefinition],
      }),
    );
    await renderLoadedApp(editorPath);
    const event = userEvent.setup();
    fireEvent.click((await findCanvas()).getByText('Target'));
    await event.click(screen.getByRole('tab', { name: 'Inputs' }));
    const inputs = within(screen.getByRole('region', { name: 'Inputs' }));
    const rows = inputs
      .getAllByRole('listitem')
      .map((row) => within(row).getByRole('button').textContent);
    expect(rows).toEqual([
      'customer ←from Manual input › customer string',
      'active ←from true boolean',
      'score ←from ƒ expression amount > 5000',
    ]);
    expect(inputs.queryByLabelText('Field')).toBeNull();

    const customer = inputs.getByRole('button', {
      name: 'customer from Manual input › customer string',
    });
    customer.focus();
    await event.keyboard('{Enter}');
    expect(customer).toHaveAttribute('aria-expanded', 'true');
    await event.tab();
    expect(inputs.getByLabelText('Field')).toHaveFocus();
    expect(inputs.getByLabelText('Field')).toHaveValue('customer');
    expect(inputs.getByLabelText('Output path')).toHaveValue('$.customer');
    customer.focus();
    await event.keyboard(' ');
    expect(inputs.queryByLabelText('Field')).toBeNull();

    // Insert data adds a row named after the field, opened to adjust it.
    await event.click(inputs.getByRole('button', { name: 'Insert data' }));
    const picker = await screen.findByRole('dialog', { name: 'Insert data' });
    await event.click(
      within(picker).getByRole('button', { name: /Whole output/u }),
    );
    expect(inputs.getByLabelText('Field')).toHaveFocus();
    expect(inputs.getByLabelText('Field')).toHaveValue('');
    expect(
      inputs.getByRole('button', { name: 'Unnamed input from Manual input' }),
    ).toHaveAttribute('aria-expanded', 'true');
  });
});

describe('workflow editor input sources', { timeout: 30_000 }, () => {
  it('describes the actual expression context and preserves policy and expression through live save', async () => {
    let savedGraph: WorkflowGraphContract | undefined;
    mockServer.use(
      ...editorHandlers(
        (_request, body) => {
          savedGraph = body.graph;
        },
        {
          graph: graphWithMappingNodes({
            score: {
              kind: 'expression',
              language: 'jsonata',
              expression: 'runInput.amount > 5000',
            },
          }),
          definitions: [manualDefinition, mappingDefinition],
        },
      ),
    );
    await renderLoadedApp(editorPath);
    const event = userEvent.setup();
    fireEvent.click((await findCanvas()).getByText('Target'));
    await event.click(screen.getByRole('tab', { name: 'Inputs' }));
    await event.click(
      screen.getByRole('button', {
        name: /score from.*expression runInput.amount > 5000/u,
      }),
    );
    const expression = screen.getByLabelText('Expression');
    expect(expression).toHaveAttribute('placeholder', 'runInput.amount > 5000');
    expect(expression).toHaveAccessibleDescription(
      /runInput, available nodeOutputs and captured \$vars, not this step’s mapped input/u,
    );
    fireEvent.change(expression, {
      target: { value: 'runInput.amount > 6000' },
    });
    pressSave();
    await waitFor(() => {
      expect(savedGraph?.nodes[1]?.inputMappings.score).toEqual({
        kind: 'expression',
        language: 'jsonata',
        expression: 'runInput.amount > 6000',
      });
    });
  });
});
