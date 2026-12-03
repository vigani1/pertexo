import { RunCountSnapshot } from '../components/run-count';
import { runStatisticsQueryOptions } from '../data/statistics.queries';
import { Disclosure } from '@/components/ui/disclosure';
import type {
  WorkflowSummary,
  AccessibleWorkspace,
  UserProfileResponse,
} from '@pertexo/contracts';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import {
  PageHeader,
  PageHeaderMeta,
  PageHeaderTitle,
} from '@/components/patterns/page-header';
import {
  workflowsInfiniteQueryOptions,
  workflowSummaryQueryOptions,
} from '@/features/workflows/workflows-queries.public';
import type { ApiClient } from '@/lib/api/client';
import { shownData } from '@/lib/api/error-copy';
import {
  RunFilters,
  RunTriggerFilter,
} from '../components/run-filters/controls';
import { WorkflowPicker } from '../components/run-filters/workflow-picker';
import { NoRunsYet, RunsForbidden } from '../components/run-list/states';
import { RunResults } from '../components/run-list/results';
import { RunsToolbar } from '../components/run-list/toolbar';
import {
  filtersFromSearch,
  withoutRunFilter,
  withRunView,
  type RunSearch,
} from '../model/list/run-search';
import { useRunHistory } from '../hooks/use-run-history';

/** Pick one workflow, or filter by the start of a name. */
function WorkflowFilter({
  search,
  workflowName,
  workflows,
  onSearchChange,
}: Readonly<{
  search: RunSearch;
  workflowName: string | undefined;
  workflows: readonly WorkflowSummary[];
  onSearchChange: (search: RunSearch) => void;
}>) {
  const initialText = workflowName ?? search.workflowNamePrefix ?? '';
  return (
    <WorkflowPicker
      workflows={workflows}
      initialText={initialText}
      onPickWorkflow={(workflow) => {
        onSearchChange({
          ...withoutRunFilter(search, 'workflowNamePrefix'),
          workflowId: workflow.id,
        });
      }}
      onNamePrefix={(prefix) => {
        const rest = withoutRunFilter(
          withoutRunFilter(search, 'workflowId'),
          'workflowNamePrefix',
        );
        onSearchChange(
          prefix === undefined ? rest : { ...rest, workflowNamePrefix: prefix },
        );
      }}
    />
  );
}

/** The workspace's run log: live counts, URL filters, List or Timeline. */
export function RunHistoryPage({
  apiClient,
  user,
  workspace,
  search,
  onSearchChange,
}: Readonly<{
  apiClient: ApiClient;
  user: UserProfileResponse;
  workspace: AccessibleWorkspace;
  search: RunSearch;
  onSearchChange: (search: RunSearch) => void;
}>) {
  const [live, setLive] = useState(false);
  const { query, runs, canRead } = useRunHistory({
    apiClient,
    userId: user.id,
    workspace,
    filters: filtersFromSearch(search),
    live,
  });
  const statistics = useQuery({
    ...runStatisticsQueryOptions(apiClient, user.id, workspace.id),
    enabled: canRead,
  });
  const canReadWorkflows = workspace.capabilities.includes('workflow:read');
  const workflows = useInfiniteQuery({
    ...workflowsInfiniteQueryOptions(apiClient, user.id, workspace.id),
    enabled: canRead && canReadWorkflows,
  });
  const selected = useQuery({
    ...workflowSummaryQueryOptions(
      apiClient,
      user.id,
      workspace.id,
      search.workflowId ?? '',
    ),
    enabled: canReadWorkflows && search.workflowId !== undefined,
  });
  const workflowName =
    search.workflowId === undefined ? undefined : selected.data?.name;
  const shownStatistics = shownData(statistics);

  const historyOptions = (
    <Disclosure summary="History options">
      <div className="flex flex-wrap items-center gap-3">
        <RunTriggerFilter search={search} onSearchChange={onSearchChange} />
        {shownStatistics === undefined ? null : (
          <RunCountSnapshot statistics={shownStatistics} />
        )}
        <RunsToolbar
          live={live}
          onLiveChange={setLive}
          view={search.view ?? 'list'}
          onViewChange={(view) => {
            onSearchChange(withRunView(search, view));
          }}
        />
      </div>
    </Disclosure>
  );
  function runsHeader(dateControls?: ReactNode) {
    return (
      <PageHeader>
        <div className="min-w-0">
          <PageHeaderTitle>Runs</PageHeaderTitle>
          <PageHeaderMeta>
            Every workflow in {workspace.name}, newest first
          </PageHeaderMeta>
        </div>
        {dateControls}
      </PageHeader>
    );
  }
  return (
    <div className="flex flex-col gap-6">
      {canRead ? (
        <>
          <RunFilters
            renderHeader={runsHeader}
            scope={{ apiClient, userId: user.id, workspaceId: workspace.id }}
            search={search}
            onSearchChange={onSearchChange}
            {...(workflowName === undefined ? {} : { workflowName })}
            workflowFilter={
              canReadWorkflows ? (
                <WorkflowFilter
                  search={search}
                  workflowName={workflowName}
                  workflows={
                    workflows.data?.pages.flatMap((page) => page.items) ?? []
                  }
                  onSearchChange={onSearchChange}
                />
              ) : undefined
            }
          />
          {historyOptions}
          <RunResults
            search={search}
            onSearchChange={onSearchChange}
            query={query}
            runs={runs}
            variant="workspace"
            noRuns={
              <NoRunsYet
                workspaceId={workspace.id}
                canReadWorkflows={workspace.capabilities.includes(
                  'workflow:read',
                )}
              />
            }
            scope={{ apiClient, userId: user.id, workspace }}
          />
        </>
      ) : (
        <>
          {runsHeader()}
          <RunsForbidden role={workspace.role} />
        </>
      )}
    </div>
  );
}
