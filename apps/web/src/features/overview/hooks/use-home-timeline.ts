import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import type { WorkflowRunStatisticsWindow } from '@pertexo/contracts';
import {
  loomStatisticsQueryOptions,
  runLoomQueryOptions,
  type LoomWindowRuns,
  type RunStatistics,
} from '@/features/workflow-runs/workflow-runs-queries.public';
import type { ApiClient } from '@/lib/api/client';
import { isAccessLost, shownData } from '@/lib/api/error-copy';
import { mergedBlockState } from '../model/home-block-state';

type TimelineSnapshot<Window> = Readonly<{
  window: Window;
  loom: LoomWindowRuns;
  statistics: RunStatistics;
}>;

export function useHomeTimeline<Window extends WorkflowRunStatisticsWindow>(
  apiClient: ApiClient,
  userId: string,
  workspaceId: string,
  range: Readonly<{ window: Window; ms: number }>,
) {
  const loom = useQuery(
    runLoomQueryOptions(apiClient, userId, workspaceId, range.ms),
  );
  const statistics = useQuery(
    loomStatisticsQueryOptions(apiClient, userId, workspaceId, range.window),
  );
  const state = mergedBlockState(loom, [statistics]);
  const runs = shownData(loom);
  const totals = shownData(statistics);
  const snapshot = runs &&
    totals && { window: range.window, loom: runs, statistics: totals };
  const [previous, setPrevious] = useState<TimelineSnapshot<Window>>();

  // Hold the complete pair until both reads for the next range arrive.
  if (previous !== undefined && isAccessLost(state.error))
    setPrevious(undefined);
  else if (snapshot !== undefined && !sameTimeline(previous, snapshot))
    setPrevious(snapshot);

  const holdingRange = state.pending && !state.failed && previous !== undefined;
  return {
    shown: holdingRange ? previous : snapshot,
    state: holdingRange ? { ...state, hasData: true } : state,
    holdingRange,
  };
}

function sameTimeline<Window>(
  previous: TimelineSnapshot<Window> | undefined,
  next: TimelineSnapshot<Window>,
) {
  return (
    previous?.window === next.window &&
    previous.loom === next.loom &&
    previous.statistics === next.statistics
  );
}
