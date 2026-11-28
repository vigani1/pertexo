import { describe, expect, it } from 'vitest';
import {
  betterAuthIntegrationEnabled,
  useBetterAuthRealApi,
} from '../../support/better-auth/real-api.support.js';
import { createPreviewBoundary } from '../../node-testing/preview-boundary.fixture.js';

describe.runIf(betterAuthIntegrationEnabled)('last draft editor', () => {
  const api = useBetterAuthRealApi('draft_attribution');

  it('reads currently visible attribution without changing the draft validator', async () => {
    const { browser, draft, workspaceId } = await createPreviewBoundary(api);
    const writer = (await createPreviewBoundary(api)).browser;
    const profile = await api.send('GET', '/v1/users/me', { browser: writer });
    expect(profile.statusCode, profile.payload).toBe(200);
    const writerId = profile.json<{ id: string }>().id;
    const hidden = await api.send('GET', `${draft}/attribution`, {
      browser: writer,
    });
    expect(hidden.statusCode, hidden.payload).toBe(404);
    await api
      .database()
      .query(
        "insert into app.workspace_memberships(workspace_id,user_id,role) values($1,$2,'builder')",
        [workspaceId, writerId],
      );
    await api
      .database()
      .query("update app.users set display_name='Dena' where id=$1", [
        writerId,
      ]);

    const original = await api.send('GET', draft, { browser });
    const saved = await api.send('PUT', draft, {
      browser: writer,
      headers: { 'if-match': String(original.headers.etag) },
      payload: { graph: original.json<{ graph: object }>().graph },
    });
    expect(saved.statusCode, saved.payload).toBe(200);
    const named = await api.send('GET', `${draft}/attribution`, { browser });
    expect(named.statusCode, named.payload).toBe(200);
    expect(named.headers['cache-control']).toBe('private, no-store');
    expect(named.json()).toMatchObject({
      revision: saved.json<{ revision: number }>().revision,
      updatedBy: { id: writerId, displayName: 'Dena' },
    });

    await api
      .database()
      .query(
        "update app.workspace_memberships set status='removed' where workspace_id=$1 and user_id=$2",
        [workspaceId, writerId],
      );
    const former = await api.send('GET', `${draft}/attribution`, { browser });
    expect(former.statusCode, former.payload).toBe(200);
    expect(former.json()).toMatchObject({ updatedBy: null });
    const sameDraft = await api.send('GET', draft, {
      browser,
      headers: { 'if-none-match': String(saved.headers.etag) },
    });
    expect(sameDraft.statusCode, sameDraft.payload).toBe(304);
  });
});
