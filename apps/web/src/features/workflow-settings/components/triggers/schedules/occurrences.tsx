import type { ReactNode } from 'react';
import { shownData } from '@/lib/api/error-copy';
import type { ScheduleOccurrenceResponse } from '@pertexo/contracts';
import { useInfiniteQuery } from '@tanstack/react-query';
import {
  RecentLog,
  RecentLogEntry,
} from '@/components/patterns/lists/recent-log';
import type { ApiClient } from '@/lib/api/client';
import { formatDateTime } from '@/lib/format/time';
import { describeOccurrence } from '../../../model/triggers/occurrence-outcome';
import { scheduleOccurrencesInfiniteQueryOptions } from '../../../data/workflow-settings.queries';
import { RunLink } from '../run-link';
import { DATA_RETENTION_DAYS } from '@pertexo/workflow-model';
import { formatCount } from '@/lib/format/count';

function OccurrenceEntry({
  occurrence,
  workspaceId,
}: Readonly<{ occurrence: ScheduleOccurrenceResponse; workspaceId: string }>) {
  const outcome = describeOccurrence(occurrence);
  return children(
    shownData(occurrences)?.pages[0]?.items[0],
    <RecentLogEntry
      tone={outcome.tone}
      label={outcome.label}
      detail={outcome.detail}
      action={
        occurrence.runId === null ? undefined : (
          <RunLink workspaceId={workspaceId} runId={occurrence.runId} />
        )
      }
      at={occurrence.scheduledAt}
      meta={formatDateTime(occurrence.scheduledAt)}
    />,
  );
}

/**
 * What each recorded run time of one schedule did, newest first: the run it
 * started, or that the missed-run setting skipped it. Metadata only.
 */
export function ScheduleOccurrences({
  apiClient,
  userId,
  workspaceId,
  workflowId,
  triggerId,
  children,
}: Readonly<{
  apiClient: ApiClient;
  userId: string;
  workspaceId: string;
  workflowId: string;
  triggerId: string;
  children: (
    latest: ScheduleOccurrenceResponse | undefined,
    log: ReactNode,
  ) => ReactNode;
}>) {
  const occurrences = useInfiniteQuery(
    scheduleOccurrencesInfiniteQueryOptions({
      apiClient,
      userId,
      workspaceId,
      workflowId,
      triggerId,
    }),
  );
  return children(
    shownData(occurrences)?.pages[0]?.items[0],
    <RecentLog
      query={occurrences}
      items={occurrences.data?.pages.flatMap(({ items }) => items)}
      itemKey={(occurrence) => occurrence.id}
      renderItem={(occurrence) => (
        <OccurrenceEntry occurrence={occurrence} workspaceId={workspaceId} />
      )}
      copy={{
        title: 'Recent runs of this schedule',
        note: `Kept for ${formatCount(DATA_RETENTION_DAYS.triggerHistory, 'day')}`,
        subject: 'run times',
        loadMoreLabel: 'Load older run times',
        empty:
          'No run times yet. Each time this schedule comes due, it shows up here with the run it started.',
      }}
    />,
  );
}
