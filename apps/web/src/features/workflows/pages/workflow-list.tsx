import { useImportDraft } from '../forms/workflow-import';
import { WorkflowListResults } from '../components/list/results';
import { WorkflowListOverlays } from '../components/list/commands/overlays';
import { useRef, useState, type ComponentProps } from 'react';
import type {
  AccessibleWorkspace,
  UserProfileResponse,
  WorkflowSummary,
} from '@pertexo/contracts';
import type { ApiClient } from '@/lib/api/client';
import {
  NewWorkflowButton,
  WorkflowListHeader,
} from '../components/list/header';
import { Button } from '@/components/ui/button';
import { lifecycleIntentFor } from '../model/lifecycle';
import {
  clearWorkflowListFilters,
  isUnfilteredWorkflowList,
  updateWorkflowListSearch,
  parseWorkflowListSearch,
  type WorkflowListSearch,
  type WorkflowListSearchUpdate,
} from '../model/list-view';
import { useNewWorkflowShortcut } from '../hooks/use-new-workflow-shortcut';
import { useSearchShortcut } from '@/lib/hooks/use-search-shortcut';
import { useRunWorkflow } from '../data/run-workflow.mutations';
import { useExampleChooser } from '../hooks/use-example-chooser';
import { WorkflowOrganizationFilters } from '../components/organization/filters';
import type { LifecycleTarget } from '../components/list/commands/dialogs';
import { useWorkflowList } from '../hooks/use-workflow-list';
import { WorkflowFolders } from '../components/organization/folders/list';

type WorkflowListContentProps = Readonly<{
  apiClient: ApiClient;
  user: UserProfileResponse;
  workspace: AccessibleWorkspace;
  search: WorkflowListSearch;
  onSearchChange: (search: WorkflowListSearchUpdate) => void | Promise<void>;
  /** `guided`: the new workflow is the guided first-run example. */
  onCreated: (workflowId: string, guided?: boolean) => void;
  /** Opens a run started from a row. */
  onRunStarted: (runId: string) => void;
}>;

function WorkflowEntryActions({
  onImport,
  onCreate,
}: Readonly<{ onImport: () => void; onCreate: (() => void) | undefined }>) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        type="button"
        variant="outline"
        onClick={() => {
          onImport();
        }}
      >
        Import workflow…
      </Button>
      {onCreate === undefined ? null : <NewWorkflowButton onClick={onCreate} />}
    </div>
  );
}

function WorkflowListContent({
  apiClient,
  user,
  workspace,
  search,
  onSearchChange,
  onCreated,
  onRunStarted,
}: WorkflowListContentProps) {
  const canCreate = workspace.capabilities.includes('workflow:create');
  const scope = { apiClient, userId: user.id, workspace };
  const list = useWorkflowList(scope, search);
  const { workflows } = list;
  const onboarding = list.shown === 'empty' && isUnfilteredWorkflowList(search);
  const filterRef = useRef<HTMLInputElement>(null);
  const [lifecycle, setLifecycle] = useState<LifecycleTarget>();
  const [renaming, setRenaming] = useState<WorkflowSummary>();
  const [duplicating, setDuplicating] = useState<WorkflowSummary>();
  const [exporting, setExporting] = useState<WorkflowSummary>();
  const [importing, setImporting] = useState(false);
  // The example a start-from-example dialog opened on; none imports a file.
  const [example, setExample] = useState<string>();
  const [exampleName, setExampleName] = useState('');
  const importDraft = useImportDraft(apiClient, user.id, workspace, {
    examplesVisible: importing && canCreate && example !== undefined,
  });
  const runner = useRunWorkflow({
    apiClient,
    userId: user.id,
    workspaceId: workspace.id,
    onRunStarted,
  });

  function openCreate() {
    void onSearchChange(updateWorkflowListSearch(search, { create: true }));
  }

  function openImport(nextExample?: string, name = '') {
    if (search.create ?? false)
      void onSearchChange(updateWorkflowListSearch(search, { create: false }));
    if (
      !importDraft.locked &&
      (nextExample !== example || name !== exampleName)
    ) {
      importDraft.resetSource(name, nextExample);
      setExampleName(name);
      setExample(nextExample);
    }
    setImporting(true);
  }

  const examples = useExampleChooser(scope, {
    importHeld: importDraft.locked,
    onCreated,
    onReview: openImport,
  });

  useSearchShortcut(filterRef);
  useNewWorkflowShortcut(canCreate ? openCreate : undefined);

  return (
    <div className="flex flex-col gap-6">
      <WorkflowListHeader
        workflows={list.items}
        workspaceName={workspace.name}
        loading={workflows.isPending}
        hasMore={workflows.hasNextPage}
        actions={
          canCreate ? (
            <WorkflowEntryActions
              onImport={openImport}
              onCreate={onboarding ? undefined : openCreate}
            />
          ) : undefined
        }
      />
      <WorkflowListResults
        scope={scope}
        list={list}
        search={search}
        onShowAll={() =>
          void onSearchChange((current) =>
            updateWorkflowListSearch(current, clearWorkflowListFilters),
          )
        }
        filters={
          <>
            <WorkflowOrganizationFilters
              apiClient={apiClient}
              userId={user.id}
              workspace={workspace}
              search={search}
              filterRef={filterRef}
              onSearchChange={onSearchChange}
            />
            <WorkflowFolders
              apiClient={apiClient}
              userId={user.id}
              workspace={workspace}
              folderId={search.folderId}
              onOpen={(folderId) => {
                void onSearchChange((current) =>
                  updateWorkflowListSearch(current, { folderId }),
                );
              }}
            />
          </>
        }
        creation={{ canCreate, onboarding, openCreate, examples }}
        actions={{
          onRename: setRenaming,
          onDuplicate: setDuplicating,
          onExport: setExporting,
          onLifecycle: (workflow) => {
            setLifecycle({ workflow, intent: lifecycleIntentFor(workflow) });
          },
          onRun: (workflow) => void runner.run(workflow),
          runningId: runner.pendingId,
        }}
      />
      <WorkflowListOverlays
        importDraft={importDraft}
        scope={{ apiClient, userId: user.id, workspace }}
        creation={{
          canCreate,
          search,
          onSearchChange,
          onCreated,
          examples,
        }}
        selection={{
          renaming,
          lifecycle,
          duplicating,
          exporting,
          importing,
          example,
          exampleName,
        }}
        commands={{
          setRenaming,
          setLifecycle,
          setDuplicating,
          setExporting,
          setImporting,
        }}
      />
    </div>
  );
}

/** Changing actor, workspace or role retires every private dialog/attempt. */
export function WorkflowListPage(
  props: ComponentProps<typeof WorkflowListContent>,
) {
  return (
    <WorkflowListContent
      key={`${props.user.id}:${props.workspace.id}:${props.workspace.role}:${props.workspace.status}`}
      {...props}
      search={parseWorkflowListSearch(props.search)}
    />
  );
}
