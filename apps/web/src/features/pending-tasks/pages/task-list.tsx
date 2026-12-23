import type { ReactNode } from 'react';
import type { PendingTaskListQuery } from '@pertexo/contracts';
import { ViewsHeader } from '@/components/patterns/views-header';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';

type TaskFilters = Pick<PendingTaskListQuery, 'view' | 'status' | 'kind'>;

/** The Inbox title, its views and the filters for the open one. */
export function TasksHeader({
  filters,
  selectedTaskId,
  views,
  onFilters,
}: Readonly<{
  filters: TaskFilters;
  selectedTaskId?: string;
  /** Shown under the Inbox title when requests are one of its views. */
  views?: ReactNode;
  onFilters: (filters: TaskFilters) => void;
}>) {
  return (
    <ViewsHeader
      title={views !== undefined ? 'Inbox' : requestTitle(filters.kind)}
      level={selectedTaskId === undefined ? 1 : 2}
      views={views}
      filtersLabel="Request filters"
      filters={
        <>
          <ToggleGroup
            aria-label="Status"
            value={[filters.status]}
            onValueChange={(values) => {
              const next: unknown = values[0];
              if (next === 'pending' || next === 'resolved' || next === 'all')
                onFilters({ ...filters, status: next });
            }}
          >
            <ToggleGroupItem value="pending">Waiting</ToggleGroupItem>
            <ToggleGroupItem value="resolved">Resolved</ToggleGroupItem>
            <ToggleGroupItem value="all">All</ToggleGroupItem>
          </ToggleGroup>
          <ToggleGroup
            aria-label="Whose requests"
            value={[filters.view]}
            onValueChange={([view]) => {
              if (view === 'mine' || view === 'all')
                onFilters({ ...filters, view });
            }}
          >
            <ToggleGroupItem value="mine">For me</ToggleGroupItem>
            <ToggleGroupItem value="all">Everyone</ToggleGroupItem>
          </ToggleGroup>
        </>
      }
    />
  );
}

function requestTitle(kind: TaskFilters['kind']): string {
  if (kind === 'approval') return 'Approvals';
  if (kind === 'input_request') return 'Input requests';
  return 'Requests';
}
