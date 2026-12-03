import { describe, expect, it } from 'vitest';
import {
  HTTP_REQUEST_DEFINITION,
  HTTP_REQUEST_MANIFEST,
} from '@pertexo/integrations';

import {
  PLATFORM_NODE_CATALOG,
  PlatformNodeDefinitionUnavailableError,
  resolvePlatformNodeDefinition,
} from '../src/index.js';

describe('platform node definition resolution', () => {
  it('serves one current version of each built-in node', () => {
    const catalog = PLATFORM_NODE_CATALOG.definitions;
    for (const { definition, executor } of catalog)
      expect(executor).toEqual(definition);
    const definitions = catalog.map(({ definition }) => definition);
    expect(new Set(definitions.map(({ key }) => key)).size).toBe(
      definitions.length,
    );
    for (const [key, current] of [
      ['core.set', 2],
      ['core.table_find', 2],
      ['ai.agent', 3],
    ] as const) {
      expect(
        resolvePlatformNodeDefinition({ key, version: current }),
      ).toBeDefined();
      for (let version = 1; version < current; version++) {
        expect(() => resolvePlatformNodeDefinition({ key, version })).toThrow(
          PlatformNodeDefinitionUnavailableError,
        );
      }
    }
  });

  it('resolves exact schemas without constructing or calling an executor', () => {
    const resolved = resolvePlatformNodeDefinition(HTTP_REQUEST_DEFINITION);
    expect(resolved.manifest).toStrictEqual(HTTP_REQUEST_MANIFEST);
    expect(
      resolved.configSchema.safeParse({
        method: 'GET',
        url: 'https://provider.example.test/resource',
        headers: {},
        timeoutMillis: 1_000,
        maxRedirects: 1,
        maxResponseBytes: 1_024,
        inlineResponseBytes: 512,
      }).success,
    ).toBe(true);
    expect(() =>
      resolvePlatformNodeDefinition({
        key: 'missing.node',
        version: 1,
      }),
    ).toThrow(PlatformNodeDefinitionUnavailableError);
    expect(() =>
      resolvePlatformNodeDefinition({ key: 'Future-Node', version: 1 }),
    ).toThrow(PlatformNodeDefinitionUnavailableError);
  });
});
