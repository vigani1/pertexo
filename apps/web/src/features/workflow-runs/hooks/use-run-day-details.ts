import { useQuery } from '@tanstack/react-query';
import type { ApiClient } from '@/lib/api/client';
import { runDaysQueryOptions } from '../data/statistics.queries';
import { runDayDetails, runDayWindow } from '../model/list/recent-days';

export type RunDayScope = Readonly<{
  apiClient: ApiClient;
  userId: string;
  workspaceId: string;
  workflowId?: string | undefined;
}>;

export function useRunDayDetails(
  scope: RunDayScope,
  workflowId: string | undefined,
  now: number,
) {
  const window = runDayWindow(now);
  const days = useQuery(
    runDaysQueryOptions(scope.apiClient, scope, {
      ...window,
      ...(workflowId === undefined ? {} : { workflowId }),
    }),
  );
  return runDayDetails(window, days.isError ? undefined : days.data?.items);
}
