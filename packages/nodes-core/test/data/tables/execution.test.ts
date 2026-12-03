import { executionRuntime } from '../../support/execution-runtime.js';
import { it, expect, vi } from 'vitest';
import { createCoreNodeRegistry } from '../../../src/server.js';
import type { NodeExecutionRuntime } from '@pertexo/node-sdk/server';
import { DataTableError } from '@pertexo/node-sdk';
const scope = executionRuntime({ sideEffectClass: 'idempotent_with_key' });
const tableId = '83333333-3333-4333-8333-333333333333';

it('reads the bound Find rows table and rejects an invalid mapped query', async () => {
  const binding = { tableId };
  const output = { rows: [], affected: 0, hasMore: false };
  const execute = vi
    .fn<NonNullable<NodeExecutionRuntime['dataTables']>['execute']>()
    .mockResolvedValue(output);
  const definition = { key: 'core.table_find', version: 2 };
  const registry = createCoreNodeRegistry();
  const signal = new AbortController().signal;
  const query = {
    filters: [{ column: 'status', operator: 'equals', value: 'ready' }],
    limit: 1,
    offset: 0,
  };
  const request = {
    definition,
    executor: definition,
    config: { table: 'Orders', ...binding },
    input: { query },
    signal,
    runtime: executionRuntime({ dataTables: { execute } }),
  };
  await expect(registry.execute(request)).resolves.toEqual({
    kind: 'succeeded',
    output,
  });
  expect(execute).toHaveBeenCalledExactlyOnceWith({
    signal,
    command: { operation: 'find', table: 'Orders', query, ...binding },
  });
  await expect(
    registry.execute({ ...request, input: { query: 'invalid' } }),
  ).rejects.toMatchObject({ code: 'invalid_input' });
  expect(execute).toHaveBeenCalledOnce();
});
it('passes mapped row values and filters to the scoped capability without embedding identities in portable config', async () => {
  const execute = vi
    .fn<NonNullable<NodeExecutionRuntime['dataTables']>['execute']>()
    .mockResolvedValue({ rows: [], affected: 1, hasMore: false });
  const registry = createCoreNodeRegistry();
  const signal = new AbortController().signal;
  expect(
    await registry.execute({
      definition: { key: 'core.table_insert', version: 1 },
      executor: { key: 'core.table_insert', version: 1 },
      config: { table: 'Orders' },
      input: { values: { key: 'a', amount: 2 } },
      signal,
      runtime: { ...scope, dataTables: { execute } },
    }),
  ).toEqual({
    kind: 'succeeded',
    output: { rows: [], affected: 1, hasMore: false },
  });
  expect(execute).toHaveBeenCalledWith({
    signal,
    command: {
      operation: 'insert',
      table: 'Orders',
      values: { key: 'a', amount: 2 },
    },
  });
});
it('turns missing tables and quota failures into closed safe configuration codes', async () => {
  const registry = createCoreNodeRegistry();
  const execute = vi
    .fn<NonNullable<NodeExecutionRuntime['dataTables']>['execute']>()
    .mockRejectedValue(
      new DataTableError(
        'quota_exceeded',
        'Private value must not leave the store',
      ),
    );
  await expect(
    registry.execute({
      definition: { key: 'core.table_insert', version: 1 },
      executor: { key: 'core.table_insert', version: 1 },
      config: { table: 'Orders' },
      input: { values: { key: 'a' } },
      signal: new AbortController().signal,
      runtime: { ...scope, dataTables: { execute } },
    }),
  ).rejects.toMatchObject({
    code: 'quota_exceeded',
    errorKind: 'configuration',
    kind: 'failed',
  });
});
it('reports a missing data-table capability as an internal failure, not a missing table', async () => {
  await expect(
    createCoreNodeRegistry().execute({
      definition: { key: 'core.table_insert', version: 1 },
      executor: { key: 'core.table_insert', version: 1 },
      config: { table: 'Orders' },
      input: { values: { key: 'a' } },
      signal: new AbortController().signal,
      runtime: scope,
    }),
  ).rejects.toMatchObject({
    kind: 'failed',
    errorKind: 'internal',
    possiblyDispatched: false,
  });
});
