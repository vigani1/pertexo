import { describe, expect, it } from 'vitest';
import {
  betterAuthIntegrationEnabled,
  useBetterAuthRealApi,
} from '../support/better-auth/real-api.support.js';
import { createPreviewBoundary } from '../node-testing/preview-boundary.fixture.js';

describe.runIf(betterAuthIntegrationEnabled)('daily run counts', () => {
  const api = useBetterAuthRealApi('daily_run_counts');

  it('returns an empty workspace calendar and refuses invalid or unauthorized requests', async () => {
    const { root, browser } = await createPreviewBoundary(api);
    const range =
      'from=2026-10-26&before=2026-11-01&timeZone=Europe%2FBelgrade';
    const visible = await api.send('GET', `${root}/run-days?${range}`, {
      browser,
    });
    expect(visible.statusCode, visible.payload).toBe(200);
    expect(visible.json()).toEqual({ items: [] });

    for (const query of [
      range.replace('2026-10-26', '2026-01-01'),
      range.replace('2026-10-26', '2026-11-01'),
      range.replace('Europe%2FBelgrade', 'Mars%2FOlympus'),
      range.replace('Europe%2FBelgrade', 'CST'),
    ]) {
      const invalid = await api.send('GET', `${root}/run-days?${query}`, {
        browser,
      });
      expect(invalid.statusCode, invalid.payload).toBe(400);
      expect(invalid.json()).toMatchObject({ code: 'request.invalid' });
    }

    const signedOut = await api.send('GET', `${root}/run-days?${range}`);
    expect(signedOut.statusCode, signedOut.payload).toBe(401);
  });
});
