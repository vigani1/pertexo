import type { ReactNode } from 'react';
import { WorkflowListEmpty } from './empty';
import type { AccessibleWorkspace } from '@pertexo/contracts';
import type { ApiClient } from '@/lib/api/client';
import { WorkflowRowsSkeleton } from './workflow-rows';
import { WorkflowListError } from './states';
import { canEditOrganization } from '../../model/organization/selection-editing';
import { WorkflowOrganizedResults } from '../organization/workflow-organized-results';
import type { useWorkflowList } from '../../hooks/use-workflow-list';
import {
  isUnfilteredWorkflowList,
  type WorkflowListSearch,
} from '../../model/list-view';
import type { WorkflowRowActions } from './workflow-row-actions';
type WorkflowListResultsProps = Readonly<{
  scope: Readonly<{
    apiClient: ApiClient;
    userId: string;
    workspace: AccessibleWorkspace;
  }>;
  list: ReturnType<typeof useWorkflowList>;
  search: WorkflowListSearch;
  onShowAll: () => void;
  filters: ReactNode;
  creation: Readonly<{
    canCreate: boolean;
    onboarding: boolean;
    openCreate: () => void;
    examples: Readonly<{
      choose: (templateId: string, name?: string) => void;
      starting: string | undefined;
    }>;
  }>;
  actions: WorkflowRowActions;
}>;
export function WorkflowListResults({
  scope,
  list,
  search,
  onShowAll,
  filters,
  creation,
  actions,
}: WorkflowListResultsProps) {
  const { apiClient, userId, workspace } = scope;
  const { workflows } = list;
  const { canCreate, onboarding, openCreate, examples } = creation;
  const { create: _create, ...listSearch } = search;
  const { folderId, ...otherFilters } = listSearch;
  const folderOnly =
    folderId !== undefined && isUnfilteredWorkflowList(otherFilters);
  return (
    <>
      {filters}
      {onboarding ? (
        <WorkflowListEmpty
          canCreate={canCreate}
          onStartBlank={openCreate}
          onChooseExample={examples.choose}
          startingExample={examples.starting}
        />
      ) : null}
      {list.shown === 'loading' ? (
        <WorkflowRowsSkeleton
          selectable={canEditOrganization(workspace, [], 'move')}
        />
      ) : null}
      {list.shown === 'failed' ? (
        <WorkflowListError
          error={workflows.error}
          retrying={workflows.isFetching}
          onRetry={() => void workflows.refetch()}
        />
      ) : null}
      {list.shown === 'results' || (list.shown === 'empty' && !onboarding) ? (
        <WorkflowOrganizedResults
          key={JSON.stringify(listSearch)}
          apiClient={apiClient}
          userId={userId}
          workspace={workspace}
          items={list.organizations}
          onShowAll={onShowAll}
          folderOnly={folderOnly}
          filtering={
            search.publication !== undefined || search.query !== undefined
          }
          publicationFiltered={search.publication !== undefined}
          workflows={workflows}
          actions={actions}
        />
      ) : null}
    </>
  );
}
