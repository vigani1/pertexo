import { QUERY_FRESHNESS, QUERY_POLLING } from '@/lib/api/query-timings';
import { previousResults } from '@/lib/api/previous-results';
import type {
  WorkspaceNoticeKind,
  WorkspaceInboxFilter,
} from '@pertexo/contracts';
import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query';
import type { ApiClient } from '@/lib/api/client';
import { getInboxSummary, getInboxThreads } from './inbox.api';
import { inboxKeys } from './inbox-keys';

/**
 * The unread count the spine shows. Live hints refresh it; the interval only
 * covers a stream that cannot connect.
 */
export function inboxSummaryQueryOptions(
  apiClient: ApiClient,
  userId: string,
  workspaceId: string,
) {
  return queryOptions({
    queryKey: inboxKeys.summary(userId, workspaceId),
    queryFn: ({ signal }) => getInboxSummary(apiClient, workspaceId, signal),
    staleTime: QUERY_FRESHNESS.recent,
    refetchInterval: QUERY_POLLING.streamFallback,
  });
}

export function inboxThreadsInfiniteQueryOptions({
  apiClient,
  userId,
  workspaceId,
  filter,
  noticeKind,
}: Readonly<{
  apiClient: ApiClient;
  userId: string;
  workspaceId: string;
  filter: WorkspaceInboxFilter;
  noticeKind?: WorkspaceNoticeKind | undefined;
}>) {
  const previousThreads = previousResults(
    inboxKeys.threadScope(userId, workspaceId),
  );
  return infiniteQueryOptions({
    queryKey: inboxKeys.threads(userId, workspaceId, filter, noticeKind),
    queryFn: ({ pageParam, signal }) =>
      getInboxThreads(apiClient, workspaceId, {
        filter,
        ...(noticeKind === undefined ? {} : { noticeKind }),
        ...(pageParam === null ? {} : { after: pageParam }),
        signal,
      }),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    placeholderData: (previous, read) =>
      previous?.pages.some((page) => page.items.length > 0)
        ? previousThreads(previous, read)
        : undefined,
    staleTime: QUERY_FRESHNESS.recent,
  });
}
