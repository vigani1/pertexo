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
import { isAdministrativeRole } from '@pertexo/policy';
import { StatusGuide } from '@/components/patterns/guidance/status-guide';
import { WORKFLOW_LIST_GUIDE } from '../model/guide';
import { WorkflowTagsDialog } from '../components/organization/tags/dialog';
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

/** The header's actions. Labels shorten on a phone, so it keeps to one row. */
function WorkflowListActions({
  scope,
  canCreate,
  onImport,
  onCreate,
}: Readonly<{
  scope: Readonly<{
    apiClient: ApiClient;
    userId: string;
    workspace: AccessibleWorkspace;
  }>;
  canCreate: boolean;
  /** Never handed the click: its first argument names an example. */
  onImport: () => void;
  /** Absent while the empty list offers the same action itself. */
  onCreate: (() => void) | undefined;
}>) {
  const [managingTags, setManagingTags] = useState(false);
  return (
    <>
      <StatusGuide
        sections={WORKFLOW_LIST_GUIDE}
        variant="outline"
        size="default"
        compact
      />
      {isAdministrativeRole(scope.workspace.role) ? (
        <Button
          type="button"
          variant="outline"
          aria-label="Manage tags…"
          onClick={() => {
            setManagingTags(true);
          }}
        >
          <span className="max-sm:hidden">Manage tags…</span>
          <span className="sm:hidden">Tags…</span>
        </Button>
      ) : null}
      {canCreate ? (
        <Button
          type="button"
          variant="outline"
          aria-label="Import workflow…"
          onClick={() => {
            onImport();
          }}
        >
          <span className="max-sm:hidden">Import workflow…</span>
          <span className="sm:hidden">Import…</span>
        </Button>
      ) : null}
      {canCreate && onCreate !== undefined ? (
        <NewWorkflowButton onClick={onCreate} />
      ) : null}
      {managingTags ? (
        <WorkflowTagsDialog
          {...scope}
          onClose={() => {
            setManagingTags(false);
          }}
        />
      ) : null}
    </>
  );
}

/** Which workflow each of a row's dialogs is open for. */
function useRowDialogs() {
  const [lifecycle, setLifecycle] = useState<LifecycleTarget>();
  const [renaming, setRenaming] = useState<WorkflowSummary>();
  const [duplicating, setDuplicating] = useState<WorkflowSummary>();
  const [exporting, setExporting] = useState<WorkflowSummary>();
  function openLifecycle(workflow: WorkflowSummary) {
    setLifecycle({ workflow, intent: lifecycleIntentFor(workflow) });
  }
  return {
    targets: { lifecycle, renaming, duplicating, exporting },
    commands: { setLifecycle, setRenaming, setDuplicating, setExporting },
    openLifecycle,
  };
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
  const rowDialogs = useRowDialogs();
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

  function showAll() {
    void onSearchChange((current) =>
      updateWorkflowListSearch(current, clearWorkflowListFilters),
    );
  }

  function clearFilters() {
    showAll();
    filterRef.current?.focus();
  }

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
    <div className="list-page">
      <WorkflowListHeader
        workflows={list.items}
        workspaceName={workspace.name}
        onClearFilters={
          isUnfilteredWorkflowList(search) ? undefined : clearFilters
        }
        loading={workflows.isPending}
        hasMore={workflows.hasNextPage}
        actions={
          <WorkflowListActions
            scope={scope}
            canCreate={canCreate}
            onImport={openImport}
            onCreate={onboarding ? undefined : openCreate}
          />
        }
      />
      <WorkflowListResults
        scope={scope}
        list={list}
        search={search}
        onShowAll={showAll}
        filters={
          <>
            <WorkflowOrganizationFilters
              {...scope}
              search={search}
              filterRef={filterRef}
              onSearchChange={onSearchChange}
            />
            <WorkflowFolders
              {...scope}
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
          onRename: rowDialogs.commands.setRenaming,
          onDuplicate: rowDialogs.commands.setDuplicating,
          onExport: rowDialogs.commands.setExporting,
          onLifecycle: rowDialogs.openLifecycle,
          onRun: (workflow) => void runner.run(workflow),
          runningId: runner.pendingId,
        }}
      />
      <WorkflowListOverlays
        importDraft={importDraft}
        scope={scope}
        creation={{
          canCreate,
          search,
          onSearchChange,
          onCreated,
          examples,
        }}
        selection={{
          ...rowDialogs.targets,
          importing,
          example,
          exampleName,
        }}
        commands={{ ...rowDialogs.commands, setImporting }}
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
