import { readWallClock } from '@/lib/wall-clock';
import { TransientStreamDisconnect } from '@/lib/api/stream-reconnect.errors';
import type { ApiClient } from '@/lib/api/client';
import { decodeSseMessages, type SseMessage } from '@/lib/api/sse';
import {
  classifyStreamFailure,
  streamWasHealthy,
  waitToReconnect,
} from '@/lib/api/stream-reconnect';
import { workspaceInboxStreamEventSchema } from '@pertexo/contracts';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { openInboxEvents } from './inbox.api';
import { inboxKeys } from './inbox-keys';

export type InboxLiveStatus = 'connecting' | 'live' | 'reconnecting' | 'paused';

const INBOX_EVENTS = new Set(['inbox.ready', 'inbox.changed']);
/** Hints arriving together cause one refetch. */
const COALESCE_MS = 250;

/** An inbox event with valid, content-free data; anything else is ignored. */
function isInboxHint(message: SseMessage): boolean {
  if (!INBOX_EVENTS.has(message.event)) return false;
  try {
    return workspaceInboxStreamEventSchema.safeParse(JSON.parse(message.data))
      .success;
  } catch {
    return false;
  }
}

/**
 * ADR 055: one hint stream per workspace per tab. Each hint, and each return
 * to the tab, refetches the inbox; hints carry no content, so a missed one
 * only delays a refresh. Stops when the person loses access.
 */
export function useInboxLive({
  apiClient,
  userId,
  workspaceId,
  enabled,
  now = readWallClock,
}: Readonly<{
  apiClient: ApiClient;
  userId: string;
  workspaceId: string;
  enabled: boolean;
  now?: () => number;
}>): InboxLiveStatus {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<InboxLiveStatus>('connecting');

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    const { signal } = controller;
    let stream: Awaited<ReturnType<typeof openInboxEvents>> | undefined;
    const closeStream = () => {
      const opened = stream;
      stream = undefined;
      opened?.close();
    };
    const refresh = coalesceInboxRefresh(() => {
      void queryClient.invalidateQueries({
        queryKey: inboxKeys.scope(userId, workspaceId),
      });
    }, signal);
    const report = (next: InboxLiveStatus) => {
      if (!signal.aborted) setStatus(next);
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    document.addEventListener('visibilitychange', onVisible, { signal });

    const run = async () => {
      let failures = 0;
      while (!signal.aborted) {
        let openedAt: number | undefined;
        let delivered = false;
        let retryAfter: number;
        try {
          report(failures === 0 ? 'connecting' : 'reconnecting');
          stream = await openInboxEvents(apiClient, workspaceId, signal);
          // Cancellation can arrive while the stream is being opened.
          // oxlint-disable-next-line typescript/no-unnecessary-condition
          if (signal.aborted) return;
          openedAt = now();
          report('live');
          for await (const message of decodeSseMessages(stream.body)) {
            // The signal can change while the stream awaits its next chunk.
            // oxlint-disable-next-line typescript/no-unnecessary-condition
            if (signal.aborted) return;
            // A ready event also closes the gap between loading and listening.
            if (isInboxHint(message)) {
              delivered = true;
              refresh();
            }
          }
          throw new TransientStreamDisconnect('The inbox stream closed.');
        } catch (error: unknown) {
          // Cancellation may arrive while opening or reading the stream awaits I/O.
          // oxlint-disable-next-line typescript/no-unnecessary-condition
          if (signal.aborted) return;
          if (streamWasHealthy({ delivered, openedAt }, now)) failures = 0;
          failures += 1;
          const recovery = classifyStreamFailure(error, failures);
          if (recovery.kind === 'stop') {
            report('paused');
            return;
          }
          report('reconnecting');
          // Whatever arrived while disconnected shows up now.
          refresh();
          retryAfter = recovery.delayMs;
        } finally {
          closeStream();
        }
        await waitToReconnect(retryAfter, signal);
      }
    };
    void run();

    return () => {
      controller.abort();
      closeStream();
    };
  }, [apiClient, enabled, queryClient, userId, workspaceId, now]);

  return enabled ? status : 'paused';
}

/** The stream's abort signal also owns any pending refresh. */
function coalesceInboxRefresh(refresh: () => void, signal: AbortSignal) {
  let timer: number | undefined;
  signal.addEventListener(
    'abort',
    () => {
      window.clearTimeout(timer);
    },
    { once: true },
  );
  return () => {
    if (signal.aborted || timer !== undefined) return;
    timer = window.setTimeout(() => {
      timer = undefined;
      refresh();
    }, COALESCE_MS);
  };
}
