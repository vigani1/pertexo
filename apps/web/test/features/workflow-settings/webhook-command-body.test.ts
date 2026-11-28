import { describe, expect, it, vi } from 'vitest';

import type { ApiClient } from '../../../src/lib/api/client';
import { commandWebhook } from '../../../src/features/workflow-settings/data/workflow-settings.api';

const sent = async (
  input: Parameters<typeof commandWebhook>[0]['input'],
): Promise<Record<string, unknown>> => {
  const request = vi.fn().mockResolvedValue({});
  await commandWebhook({
    apiClient: { request } as unknown as ApiClient,
    workspaceId: 'workspace',
    workflowId: 'workflow',
    triggerId: 'trigger',
    input,
  });
  return request.mock.calls[0]?.[0] as Record<string, unknown>;
};

describe('what the web app sends a webhook command', () => {
  it('keeps provisioning bodyless', async () => {
    const request = await sent({ command: 'provision', idempotencyKey: 'key' });
    expect(request).not.toHaveProperty('body');
    expect(request.path).toMatch(/\/webhook\/provision$/u);
    expect(request.headers).toEqual({ 'Idempotency-Key': 'key' });
  });

  it('guards address regeneration with the revision confirmed by the editor', async () => {
    const expectedRevision = '2026-09-21T10:00:00.000000Z';
    const request = await sent({
      command: 'rotate-endpoint',
      idempotencyKey: 'key',
      expectedRevision,
    });
    expect(request.body).toEqual({ expectedRevision });
    expect(request.path).toMatch(/\/webhook\/rotate-endpoint$/u);
    expect(request.headers).toEqual({ 'Idempotency-Key': 'key' });
  });
});
