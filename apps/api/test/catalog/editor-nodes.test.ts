import { expect, it } from 'vitest';
import { platformBrowserNodeDefinitionCatalog } from '@pertexo/node-catalog';

it('the catalog lists every editor node', () => {
  const catalog = platformBrowserNodeDefinitionCatalog();
  for (const [key, version] of [
    ['core.webhook', 1],
    ['core.validate', 2],
    ['core.set', 2],
    ['core.condition', 2],
    ['http.request', 1],
  ] as const)
    expect(
      catalog.definitions.find(
        ({ definition }) =>
          definition.key === key && definition.version === version,
      ),
    ).toBeDefined();
});
