import { StatusMark } from '@/components/patterns/status/status-mark';
import { countWorkflowStates } from '../../model/list-view';
import { FolderOpenIcon, SearchXIcon } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import type {
  AccessibleWorkspace,
  WorkflowOrganizationProjectionResponse,
  WorkflowListResponse,
} from '@pertexo/contracts';
import type {
  InfiniteData,
  UseInfiniteQueryResult,
} from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Empty,
  EmptyActions,
  EmptyDescription,
  EmptyMedia,
  EmptyTitle,
} from '@/components/patterns/states/empty';
import { StaleLine } from '@/components/patterns/states/stale-line';
import type { ApiClient } from '@/lib/api/client';
import {
  ROW_REVEAL_CLASS,
  type WorkflowRowActions,
} from '../list/workflow-row-actions';
import { WorkflowRows, WorkflowListFooter } from '../list/workflow-rows';
import { canEditOrganization } from '../../model/organization/selection-editing';
import { WorkflowOrganizationDialog } from './dialog';
import { WorkflowOrganizationRowMenu } from './row-menu';
import { SelectedWorkflowTools } from './selected-tools';

/** Selection is explicit, ordered and bounded to loaded rows in one URL scope. */
type WorkflowOrganizedResultsProps = Readonly<{
  apiClient: ApiClient;
  userId: string;
  workspace: AccessibleWorkspace;
  items: readonly WorkflowOrganizationProjectionResponse[];
  workflows: Pick<
    UseInfiniteQueryResult<InfiniteData<WorkflowListResponse>>,
    | 'isRefetchError'
    | 'dataUpdatedAt'
    | 'isFetching'
    | 'refetch'
    | 'hasNextPage'
    | 'isFetchingNextPage'
    | 'isFetchNextPageError'
    | 'fetchNextPage'
  >;
  actions: WorkflowRowActions;
  publicationFiltered: boolean;
  folderOnly: boolean;
  onShowAll: () => void;
}>;

export function WorkflowOrganizedResults({
  apiClient,
  userId,
  workspace,
  items,
  workflows,
  actions,
  publicationFiltered,
  folderOnly,
  onShowAll,
}: WorkflowOrganizedResultsProps) {
  const [selected, setSelected] = useState<readonly string[]>([]);
  const [editing, setEditing] =
    useState<readonly WorkflowOrganizationProjectionResponse[]>();
  const currentSelected = selected.flatMap((id) => {
    const item = items.find((entry) => entry.workflow.id === id);
    return item === undefined ? [] : [item];
  });
  const canEdit = canEditOrganization(workspace, [], 'move');
  const byId = new Map(items.map((item) => [item.workflow.id, item]));
  function selectionControl(id: string): ReactNode {
    const item = byId.get(id);
    if (item === undefined) return null;
    const allowed = canEditOrganization(workspace, [item], 'move');
    if (!allowed) return null;
    return (
      <Checkbox
        aria-label={`Select ${item.workflow.name}`}
        shape="bead"
        className={currentSelected.length === 0 ? ROW_REVEAL_CLASS : undefined}
        checked={selected.includes(id)}
        disabled={
          editing !== undefined ||
          (!selected.includes(id) && selected.length >= 50)
        }
        onCheckedChange={(checked) => {
          setSelected((previous) =>
            checked
              ? [...previous.filter((entry) => entry !== id), id]
              : previous.filter((entry) => entry !== id),
          );
        }}
      />
    );
  }
  return (
    <section aria-label="Workspace workflows" className="flex flex-col gap-4">
      {/* Floats above the list instead of pushing it down, so picking the
          first workflow never moves the row under the pointer. */}
      {canEdit && currentSelected.length > 0 ? (
        <SelectedWorkflowTools
          workspace={workspace}
          selected={currentSelected}
          disabled={editing !== undefined}
          onOrganize={() => {
            setEditing(currentSelected);
          }}
          onClear={() => {
            setSelected([]);
          }}
        />
      ) : null}
      {workflows.isRefetchError ? (
        <StaleLine
          updatedAt={workflows.dataUpdatedAt}
          retrying={workflows.isFetching}
          onRetry={() => void workflows.refetch()}
        />
      ) : null}
      {items.length === 0 ? (
        <EmptyWorkflowResults folderOnly={folderOnly} onShowAll={onShowAll} />
      ) : (
        <WorkflowRows
          workspace={workspace}
          workflows={items.map((item) => item.workflow)}
          actions={actions}
          {...(canEdit ? { rowSelection: selectionControl } : {})}
          rowSelected={(id) => selected.includes(id)}
          rowTags={(id) => workflowTags(byId.get(id))}
          rowMenu={(id, runnable) => {
            const item = byId.get(id);
            if (item === undefined) return null;
            const allowed = canEditOrganization(workspace, [item], 'move');
            return (
              <WorkflowOrganizationRowMenu
                apiClient={apiClient}
                userId={userId}
                workspace={workspace}
                workflow={item}
                actions={actions}
                runnable={runnable}
                disabled={editing !== undefined}
                {...(allowed
                  ? {
                      onOrganize: () => {
                        setEditing([item]);
                      },
                    }
                  : {})}
              />
            );
          }}
        />
      )}
      <WorkflowListFooter
        hasNextPage={workflows.hasNextPage}
        loadingNextPage={workflows.isFetchingNextPage}
        nextPageError={workflows.isFetchNextPageError}
        publicationFiltered={publicationFiltered}
        onLoadMore={() => void workflows.fetchNextPage()}
      />
      <WorkflowResultCounts items={items} partial={workflows.hasNextPage} />
      {editing === undefined ? null : (
        <WorkflowOrganizationDialog
          apiClient={apiClient}
          userId={userId}
          workspace={workspace}
          workflows={editing}
          onClose={() => {
            setEditing(undefined);
            setSelected([]);
          }}
        />
      )}
    </section>
  );
}

function EmptyWorkflowResults({
  folderOnly,
  onShowAll,
}: Readonly<{ folderOnly: boolean; onShowAll: () => void }>) {
  return (
    <Empty>
      <EmptyMedia>
        {folderOnly ? (
          <FolderOpenIcon aria-hidden="true" />
        ) : (
          <SearchXIcon aria-hidden="true" />
        )}
      </EmptyMedia>
      <EmptyTitle>
        {folderOnly
          ? 'No workflows in this folder'
          : 'No workflows match these filters'}
      </EmptyTitle>
      <EmptyDescription>
        {folderOnly
          ? 'Workflows in subfolders are listed in their own folders.'
          : 'Try a different search or return to all active workflows.'}
      </EmptyDescription>
      <EmptyActions>
        <Button type="button" variant="outline" onClick={onShowAll}>
          Show all workflows
        </Button>
      </EmptyActions>
    </Empty>
  );
}

function workflowTags(
  item: WorkflowOrganizedResultsProps['items'][number] | undefined,
) {
  if (item === undefined || item.organization.tags.length === 0) return null;
  return (
    <span className="text-xs text-muted-foreground">
      {item.organization.tags.map((tag) => tag.key).join(' · ')}
    </span>
  );
}
function WorkflowResultCounts({
  items,
  partial,
}: Readonly<{
  items: WorkflowOrganizedResultsProps['items'];
  partial: boolean;
}>) {
  if (items.length === 0 || partial) return null;
  const counts = countWorkflowStates(items.map(({ workflow }) => workflow));
  return (
    <div className="flex flex-wrap items-center gap-3">
      {counts.map((state) => (
        <StatusMark key={state.label} tone={state.tone} typography="metadata">
          {state.count} {state.label}
        </StatusMark>
      ))}
    </div>
  );
}
