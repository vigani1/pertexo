import type { ReactNode } from 'react';
import type { PendingTaskListQuery } from '@pertexo/contracts';
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderTitle,
} from '@/components/patterns/page-header';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import type { TaskScope } from '../data/tasks.api';
import { TaskList } from '../components/task-list';

type TaskFilters = Pick<PendingTaskListQuery, 'view' | 'status' | 'kind'>;

export function TasksPage({
  scope,
  filters,
  selectedTaskId,
  views,
  onFilters,
}: Readonly<{
  scope: TaskScope;
  filters: TaskFilters;
  selectedTaskId?: string;
  /** Shown under the Inbox title when requests are one of its views. */
  views?: ReactNode;
  onFilters: (filters: TaskFilters) => void;
}>) {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader>
        <div className="flex flex-col gap-4">
          <PageHeaderTitle level={selectedTaskId === undefined ? 1 : 2}>
            {views !== undefined ? 'Inbox' : requestTitle(filters.kind)}
          </PageHeaderTitle>
          {views}
        </div>
        <PageHeaderActions>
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
        </PageHeaderActions>
      </PageHeader>
      <TaskList
        scope={scope}
        filters={filters}
        selectedTaskId={selectedTaskId}
        onShowAllStatuses={() => {
          onFilters({ ...filters, status: 'all' });
        }}
      />
    </div>
  );
}

function requestTitle(kind: TaskFilters['kind']): string {
  if (kind === 'approval') return 'Approvals';
  if (kind === 'input_request') return 'Input requests';
  return 'Requests';
}
