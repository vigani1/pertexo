import { QUERY_POLLING } from '@/lib/api/query-timings';
import type { AccessibleWorkspace } from '@pertexo/contracts';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import type { ApiClient } from '@/lib/api/client';
import type { RunHistoryFilters } from '../model/list/run-search';
import { workflowRunsInfiniteQueryOptions } from '../data/history.queries';

/**
 * The paged run list for a filter set. With `live` on it refreshes every
 * 10 s while the tab is visible — honest polling, as there is no
 * workspace-wide event stream.
 */
export function useRunHistory({
  apiClient,
  userId,
  workspace,
  filters,
  live,
}: Readonly<{
  apiClient: ApiClient;
  userId: string;
  workspace: AccessibleWorkspace;
  filters: RunHistoryFilters;
  live: boolean;
}>) {
  const canRead = workspace.capabilities.includes('run:read');
  const options = workflowRunsInfiniteQueryOptions(
    apiClient,
    userId,
    workspace.id,
    filters,
  );
  const query = useInfiniteQuery({
    ...options,
    enabled: canRead,
    placeholderData: (previous, query) => {
      // A filter can change on this page, but a different workspace or
      // workflow must never inherit the previous page's rows.
      const previousKey = query?.queryKey;
      const previousFilters = previousKey?.at(-1);
      const scope = options.queryKey.slice(0, -1);
      if (
        canRead &&
        typeof previousFilters === 'object' &&
        previousFilters.workflowId === filters.workflowId &&
        scope.every((part, index) => previousKey?.[index] === part)
      )
        return previous;
      return undefined;
    },
    refetchInterval: live ? QUERY_POLLING.live : false,
  });
  const runs = useMemo(
    () => query.data?.pages.flatMap((page) => page.items) ?? [],
    [query.data],
  );
  return { query, runs, canRead } as const;
}

export type RunHistoryQuery = ReturnType<typeof useRunHistory>['query'];
