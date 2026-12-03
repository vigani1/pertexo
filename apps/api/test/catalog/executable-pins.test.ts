import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { PLATFORM_NODE_CATALOG } from '@pertexo/node-catalog';
import { CURATED_WORKFLOW_TEMPLATES } from '@pertexo/templates';
import {
  buildWorkflowExecutable,
  composeExecutableCatalog,
  verifyWorkflowExecutable,
} from '@pertexo/workflow-engine/server';

const catalog = composeExecutableCatalog(PLATFORM_NODE_CATALOG);
const publishedChecksums: Readonly<Record<string, string>> = {
  'webhook-validation-routing':
    'wf:sha256:v2:036d92c1f956015c6fb3a29695a0f007f98ae18e780fdebabda4210b2395a5b0',
  'schedule-bounded-batch':
    'wf:sha256:v2:014b606c93ca6ff0b2de17bd87c16e0402c03d429d936bc00bed2df0821f027b',
  'controlled-http-notification':
    'wf:sha256:v2:9f94719fce285e48792051c40985ee5ba7051c64ccc5e5ec038d444e63377fdb',
  'first-run-greeting':
    'wf:sha256:v2:c46c6bcefc7755943d57d388b3a0961c0a62d4d9f039238e8dc77fa96c6a0aeb',
};

it.each(CURATED_WORKFLOW_TEMPLATES)(
  'keeps the published executable identity of $templateId',
  ({ templateId, manifest }) => {
    const compiled = buildWorkflowExecutable({
      graph: manifest.graph,
      catalog,
    });
    const checksum = publishedChecksums[templateId];
    expect(compiled.checksum).toBe(checksum);
    expect(
      verifyWorkflowExecutable({
        catalog,
        checksum,
        envelope: JSON.parse(JSON.stringify(compiled.envelope)),
      }),
    ).toEqual(compiled);
  },
);

it('refuses a stored executable with a retired checksum', () => {
  const stored = JSON.parse(
    readFileSync(
      new URL(
        '../../../../packages/core/test/fixtures/legacy-workflow-executable.json',
        import.meta.url,
      ),
      'utf8',
    ),
  ) as { envelope: unknown; checksum: string };
  expect(() => verifyWorkflowExecutable({ ...stored, catalog })).toThrow(
    expect.objectContaining({ code: 'executable_invalid' }),
  );
});
