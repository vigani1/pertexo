import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw/http';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  addStepButton,
  openStepList,
  findCanvas,
  findPaused,
  openRunLens,
  pressSave,
} from '../../support/fixtures/editor-actions';
import { oneStepGraph } from '../../support/fixtures/editor-graph';
import {
  api,
  deferred,
  editorHandlers,
  editorPath,
  etagA,
  identityHandler,
  otherUser,
  publishedWorkflowHandlers,
  user,
  validHandler,
  workflowApi,
} from '../../support/fixtures/workflow-editor';
import { mockServer } from '../../support/mock-server';
import { renderLoadedApp } from '../../support/render-app';

// The lazy editor route and React Flow are slow to start on a busy machine.

afterEach(() => vi.useRealTimers());

describe('workflow editor identity fencing', { timeout: 30_000 }, () => {
  it('closes portaled pinned-data dialogs when the signed-in account changes', async () => {
    let currentUser = user;
    let writes = 0;
    mockServer.use(
      ...editorHandlers(() => undefined, { graph: oneStepGraph }),
      validHandler(),
      http.put(`${workflowApi}/draft/nodes/:nodeId/sample`, () => {
        writes += 1;
        return HttpResponse.json({}, { status: 500 });
      }),
    );
    mockServer.use(identityHandler(() => currentUser));
    const { queryClient } = await renderLoadedApp(editorPath, { strict: true });
    const event = userEvent.setup();
    const canvas = await findCanvas();
    fireEvent.click(canvas.getByText('Numbers'));
    await event.click(await screen.findByRole('tab', { name: 'Test' }));
    await event.click(
      await screen.findByRole('button', { name: 'Paste JSON…' }),
    );
    expect(
      await screen.findByRole('dialog', { name: 'Pin sample output' }),
    ).toBeVisible();
    currentUser = otherUser;
    await queryClient.refetchQueries({
      queryKey: ['identity', 'current-user'],
    });
    expect(await findPaused()).toBeVisible();
    expect(
      screen.queryByRole('dialog', { name: 'Pin sample output' }),
    ).toBeNull();
    expect(writes).toBe(0);
  });

  it('freezes saving and checks when the signed-in account changes', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let currentUser = user;
    let saveCalls = 0;
    let validationCalls = 0;
    mockServer.use(
      ...editorHandlers(() => {
        saveCalls += 1;
      }),
    );
    mockServer.use(
      identityHandler(() => currentUser),
      validHandler(() => {
        validationCalls += 1;
      }),
    );
    await renderLoadedApp(editorPath, { strict: true });
    const event = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await findCanvas();
    currentUser = otherUser;
    await openStepList(event);
    await event.click(addStepButton(/Set fields/u));
    pressSave();
    expect(await findPaused()).toBeVisible();
    await act(() => vi.advanceTimersByTimeAsync(900));
    expect(saveCalls).toBe(0);
    expect(validationCalls).toBe(0);

    currentUser = user;
    await event.click(
      screen.getByRole('button', { name: 'Verify original account' }),
    );
    await waitFor(() => {
      expect(
        screen.queryByRole('heading', { name: 'Editor paused' }),
      ).toBeNull();
    });
    pressSave();
    await waitFor(() => {
      expect(saveCalls).toBe(1);
    });
  });

  it('keeps its unsaved step when another tab signs out on purpose', async () => {
    mockServer.use(...editorHandlers(() => undefined));
    mockServer.use(identityHandler(() => user));
    const app = await renderLoadedApp(editorPath, { strict: true });
    const event = userEvent.setup();
    await findCanvas();
    await openStepList(event);
    await event.click(addStepButton(/Set fields/u));
    const nodes = () => screen.getAllByTestId(/^rf__node-/u).length;
    const before = nodes();
    act(() => {
      window.dispatchEvent(
        new StorageEvent('storage', {
          key: 'pertexo:auth-session-change',
          newValue: JSON.stringify({
            event: 'signed-out',
            generation: 'other-tab-sign-out',
            sender: 'other-tab',
          }),
        }),
      );
    });
    expect(await findPaused()).toBeVisible();
    // The page is never thrown away while Build owns its pause.
    expect(app.router.options.context.sessionPause.current().generation).toBe(
      0,
    );
    await event.click(
      screen.getByRole('button', { name: 'Verify original account' }),
    );
    await waitFor(() => {
      expect(
        screen.queryByRole('heading', { name: 'Editor paused' }),
      ).toBeNull();
    });
    expect(nodes()).toBe(before);
  });

  it('aborts an in-flight draft write when identity observation changes', async () => {
    let currentUser = user;
    let saveStarted = 0;
    let requestAborted = false;
    const gate = deferred<undefined>();
    mockServer.use(...editorHandlers(() => undefined));
    mockServer.use(
      identityHandler(() => currentUser),
      http.put(`${workflowApi}/draft`, async ({ request }) => {
        saveStarted += 1;
        request.signal.addEventListener('abort', () => {
          requestAborted = true;
        });
        await gate.promise;
        return HttpResponse.json({}, { status: 500 });
      }),
    );
    const { queryClient } = await renderLoadedApp(editorPath, { strict: true });
    const event = userEvent.setup();
    await findCanvas();
    await openStepList(event);
    await event.click(addStepButton(/Set fields/u));
    pressSave();
    await waitFor(() => {
      expect(saveStarted).toBe(1);
    });
    currentUser = otherUser;
    await queryClient.refetchQueries({
      queryKey: ['identity', 'current-user'],
    });
    expect(await findPaused()).toBeVisible();
    await waitFor(() => {
      expect(requestAborted).toBe(true);
    });
    gate.resolve(undefined);
  });
});

describe('workflow editor recovery scope', { timeout: 30_000 }, () => {
  it('does not trust cached original-user data when fresh verification fails', async () => {
    let identity: 'original' | 'unavailable' | 'network' | 'unauthorized' =
      'original';
    let runRequests = 0;
    mockServer.use(...editorHandlers(() => undefined));
    mockServer.use(
      ...publishedWorkflowHandlers(),
      http.get(`${api}/users/me`, () => {
        if (identity === 'original') return HttpResponse.json(user);
        if (identity === 'network') return HttpResponse.error();
        const unauthorized = identity === 'unauthorized';
        return HttpResponse.json(
          {
            type: unauthorized
              ? 'urn:pertexo:problem:auth.required'
              : 'urn:pertexo:problem:service.unavailable',
            title: unauthorized
              ? 'Authentication required'
              : 'Service unavailable',
            status: unauthorized ? 401 : 503,
            code: unauthorized ? 'auth.required' : 'service.unavailable',
            requestId: `identity-${identity}`,
          },
          {
            status: unauthorized ? 401 : 503,
            headers: { 'content-type': 'application/problem+json' },
          },
        );
      }),
      http.post(`${workflowApi}/runs`, () => {
        runRequests += 1;
        return HttpResponse.error();
      }),
    );
    await renderLoadedApp(editorPath, { strict: true });
    const event = userEvent.setup();
    await findCanvas();
    await openRunLens(event);
    await event.click(
      screen.getByRole('button', { name: 'Start published version' }),
    );
    expect(
      await screen.findByRole('button', { name: 'Retry same run' }),
    ).toBeVisible();

    // A struggling server only fails the retry; a lost session pauses.
    identity = 'unavailable';
    await event.click(screen.getByRole('button', { name: 'Retry same run' }));
    expect(
      await screen.findByRole('button', { name: 'Retry same run' }),
    ).toBeEnabled();
    expect(
      screen.queryByRole('heading', { name: 'Editor paused' }),
    ).not.toBeInTheDocument();

    identity = 'unauthorized';
    await event.click(screen.getByRole('button', { name: 'Retry same run' }));
    expect(await findPaused()).toBeVisible();
    for (const next of ['unavailable', 'network', 'unauthorized'] as const) {
      identity = next;
      await event.click(
        screen.getByRole('button', { name: 'Verify original account' }),
      );
      expect(
        screen.getByRole('heading', { name: 'Editor paused' }),
      ).toBeVisible();
    }
    expect(runRequests).toBe(1);

    identity = 'original';
    await event.click(
      screen.getByRole('button', { name: 'Verify original account' }),
    );
    await openRunLens(event);
    expect(
      screen.getByRole('button', { name: 'Retry same run' }),
    ).toBeVisible();
    expect(runRequests).toBe(1);
  });

  it('disposes retained command recovery when the routed editor scope exits', async () => {
    let runRequests = 0;
    let publishRequests = 0;
    mockServer.use(...editorHandlers(() => undefined, { graph: oneStepGraph }));
    mockServer.use(
      ...publishedWorkflowHandlers(),
      validHandler(undefined, etagA),
      http.post(`${workflowApi}/publish`, () => {
        publishRequests += 1;
        return HttpResponse.error();
      }),
      http.post(`${workflowApi}/runs`, () => {
        runRequests += 1;
        return HttpResponse.error();
      }),
    );
    const first = await renderLoadedApp(editorPath);
    const event = userEvent.setup();
    await findCanvas();
    await openRunLens(event);
    await event.click(
      screen.getByRole('button', { name: 'Start published version' }),
    );
    expect(
      await screen.findByRole('button', { name: 'Retry same run' }),
    ).toBeVisible();
    await event.click(screen.getByRole('button', { name: 'Cancel' }));
    await event.click(screen.getByRole('button', { name: 'Publish v2' }));
    await event.click(
      await screen.findByRole('button', { name: 'Publish v2' }),
    );
    expect(
      await screen.findByRole('button', { name: 'Retry original publish' }),
    ).toBeVisible();
    expect(runRequests).toBe(1);
    expect(publishRequests).toBe(1);
    first.unmount();

    await renderLoadedApp(editorPath);
    await findCanvas();
    await openRunLens(event);
    expect(
      screen.getByRole('button', { name: 'Start published version' }),
    ).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Retry same run' }),
    ).not.toBeInTheDocument();
    await event.click(screen.getByRole('button', { name: 'Cancel' }));
    await event.click(screen.getByRole('button', { name: 'Publish v2' }));
    expect(
      await screen.findByRole('button', { name: 'Publish v2' }),
    ).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Retry original publish' }),
    ).not.toBeInTheDocument();
  });
});
