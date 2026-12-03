import { INTEGRATION_MODULES } from '@pertexo/integrations/server';
import { expect, it } from 'vitest';
import { registerIntegrationModules } from '../src/integration-modules.js';
import { PLATFORM_NODE_CATALOG } from '../src/index.js';

const [http, slack] = INTEGRATION_MODULES;

it('advertises table IDs for the current Find rows and Agent versions', () => {
  const definition = (key: string, version: number) =>
    PLATFORM_NODE_CATALOG.definitions.find(
      (entry) =>
        entry.definition.key === key && entry.definition.version === version,
    )?.configSchema;
  expect(definition('core.table_find', 2)?.properties).toHaveProperty(
    'tableId',
  );
  const current = JSON.stringify(definition('ai.agent', 3));
  expect(current).toContain('"tableId"');
});

it('declares Find rows as the only Agent read tool and Insert row and Slack as write tools', () => {
  const tools = (effect: 'read' | 'write') =>
    PLATFORM_NODE_CATALOG.definitions
      .filter(({ agentTool }) => agentTool?.effect === effect)
      .map(({ definition }) => definition);
  expect(tools('read')).toEqual([{ key: 'core.table_find', version: 2 }]);
  expect(tools('write')).toEqual([
    { key: 'core.table_insert', version: 1 },
    { key: 'slack.send_message', version: 1 },
  ]);
});

it('refuses two modules with the same key during catalog assembly', () => {
  expect(() =>
    registerIntegrationModules([http, { ...slack, key: http.key }]),
  ).toThrow('Duplicate integration module key: http');
});

it('refuses two modules that claim the same step during catalog assembly', () => {
  expect(() =>
    registerIntegrationModules([http, { ...slack, steps: http.steps }]),
  ).toThrow('Duplicate integration step key: http.request');
});

it('refuses a connection whose slot has no primary definition during catalog assembly', () => {
  expect(() =>
    registerIntegrationModules([
      {
        ...http,
        connections: http.connections.map((connection) => ({
          ...connection,
          slot: { ...connection.slot, primary: false },
        })),
      },
    ]),
  ).toThrow('Invalid integration slot reference');
});
