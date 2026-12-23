import { HistoryIcon } from 'lucide-react';
import { isWorkspaceBrowsable } from '@/features/workspaces/public';
import { useState } from 'react';
import {
  WorkflowExportDialog,
  WorkflowDuplicateDialog,
} from '@/features/workflows/workflows-views.public';
import type {
  AccessibleWorkspace,
  UserProfileResponse,
  WorkflowSummary,
} from '@pertexo/contracts';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from '@tanstack/react-router';
import { canDuplicateWorkflow } from '@/features/workflows/public';
import { buttonVariants } from '@/components/ui/button-variants';
import {
  Empty,
  EmptyActions,
  EmptyDescription,
  EmptyMedia,
  EmptyTitle,
} from '@/components/patterns/states/empty';
import { EMPTY_WORKFLOW_GRAPH } from '@pertexo/workflow-model';
import { diffWorkflowGraphs } from '@/features/workflow-drafts/public';
import {
  workflowDraftAttributionQueryOptions,
  workflowDraftQueryOptions,
} from '@/features/workflow-editor/workflow-editor-queries.public';
import { workflowSummaryQueryOptions } from '@/features/workflows/workflows-queries.public';
import type { ApiClient } from '@/lib/api/client';
import { RowList } from '@/components/patterns/lists/row';
import { RuleHeading } from '@/components/patterns/lists/rule-heading';
import { ListDetail } from '@/components/patterns/lists/list-detail';
import { QueryView } from '@/components/patterns/states/query-view';
import { settingsReadFailure } from '../components/settings-read-failure';
import { RestoreVersionDialog } from '../components/versions/restore-dialog';
import { VersionCompareSheet } from '../components/versions/compare-sheet';
import { VersionPreviewSheet } from '../components/versions/preview-sheet';
import { VersionDetail } from '../components/versions/version-detail';
import {
  DraftVersionRow,
  VersionList,
} from '../components/versions/version-list';
import {
  previousVersion,
  shownVersion,
  type HistoryVersion,
} from '../model/versions/history';
import { workflowVersionHistoryQueryOptions } from '../data/workflow-settings.queries';
import { shownData } from '@/lib/api/error-copy';

type Version = HistoryVersion;

type VersionOverlay =
  | Readonly<{ kind: 'none' }>
  | Readonly<{ kind: 'compare'; from?: Version; to?: Version }>
  | Readonly<{
      kind: 'preview' | 'restore' | 'duplicate' | 'export';
      version: Version;
    }>;

function NothingPublished({
  draft,
  draftLink,
  changeCount,
}: Parameters<typeof DraftVersionRow>[0]) {
  return (
    <div className="flex flex-col">
      <RuleHeading>Versions</RuleHeading>
      <RowList className="mt-2">
        <DraftVersionRow
          draft={draft}
          draftLink={draftLink}
          changeCount={changeCount}
        />
      </RowList>
      <Empty>
        <EmptyMedia>
          <HistoryIcon aria-hidden="true" />
        </EmptyMedia>
        <EmptyTitle>Nothing published yet</EmptyTitle>
        <EmptyDescription>
          Publish from Build to create the first version. Each publish adds one
          here.
        </EmptyDescription>
        <EmptyActions>
          <Link
            to="/w/$workspaceId/workflows/$workflowId"
            params={draftLink}
            className={buttonVariants({ variant: 'primary' })}
          >
            Open Build
          </Link>
        </EmptyActions>
      </Empty>
    </div>
  );
}

type WorkflowVersionsProps = Readonly<{
  apiClient: ApiClient;
  user: UserProfileResponse;
  workspace: AccessibleWorkspace;
  workflowId: string;
}>;

/** The draft and every published version beside the chosen one's detail. */
export function WorkflowVersionsPage({
  apiClient,
  user,
  workspace,
  workflowId,
}: WorkflowVersionsProps) {
  const versions = useQuery(
    workflowVersionHistoryQueryOptions(
      apiClient,
      user.id,
      workspace.id,
      workflowId,
    ),
  );
  const summary = useQuery(
    workflowSummaryQueryOptions(apiClient, user.id, workspace.id, workflowId),
  );
  const [overlay, setOverlay] = useState<VersionOverlay>({ kind: 'none' });
  const [chosen, setChosen] = useState<
    Readonly<{ id: string | undefined; showing: 'list' | 'detail' }>
  >({ id: undefined, showing: 'list' });
  const workflow = shownData(summary);
  const canRestore = workspace.capabilities.includes('workflow:update');
  const items = shownData(versions)?.items;
  const liveVersionId = workflow?.publishedVersionId;
  const draftRow = useDraftVersionRow({
    apiClient,
    userId: user.id,
    workspaceId: workspace.id,
    workflowId,
    liveVersionId,
    items,
  });
  const liveLabel =
    workflow?.lifecycleStatus === 'archived' ? 'Current' : 'Live';

  return (
    <>
      <QueryView
        query={versions}
        resource="Versions"
        failure={settingsReadFailure}
        isEmpty={(listed) => listed.items.length === 0}
        empty={<NothingPublished {...draftRow} />}
      >
        {(listed) => {
          const shown = shownVersion(
            listed.items,
            chosen.id,
            liveVersionId ?? null,
          );
          const live = listed.items.find(
            (version) => version.id === liveVersionId,
          );
          const comparison =
            live ?? listed.items.find((version) => version.id !== shown?.id);
          return (
            <ListDetail
              showing={chosen.showing}
              backLabel="All versions"
              onBack={() => {
                setChosen({ id: chosen.id, showing: 'list' });
              }}
              list={
                <VersionList
                  versions={listed.items}
                  liveVersionId={liveVersionId ?? null}
                  liveLabel={liveLabel}
                  selectedId={shown?.id}
                  onSelect={(version) => {
                    setChosen({ id: version.id, showing: 'detail' });
                  }}
                  {...draftRow}
                />
              }
              detail={
                shown === undefined ? null : (
                  <VersionDetail
                    version={shown}
                    previous={previousVersion(listed.items, shown)}
                    newer={listed.items
                      .filter(
                        (version) =>
                          version.versionNumber > shown.versionNumber,
                      )
                      .at(-1)}
                    live={live}
                    liveLabel={liveLabel}
                    actions={{
                      onPreview: (version) => {
                        setOverlay({ kind: 'preview', version });
                      },
                      onRestore: canRestore
                        ? (version) => {
                            setOverlay({ kind: 'restore', version });
                          }
                        : undefined,
                      onCompare:
                        comparison === undefined || listed.items.length < 2
                          ? undefined
                          : (version) => {
                              // Older first, so the changes read forwards.
                              const [from, to] =
                                version.versionNumber < comparison.versionNumber
                                  ? [version, comparison]
                                  : [comparison, version];
                              setOverlay({ kind: 'compare', from, to });
                            },
                      promotionWorkspaceId: canRestore
                        ? workspace.id
                        : undefined,
                      onExport:
                        isWorkspaceBrowsable(workspace) &&
                        workspace.capabilities.includes('workflow:read')
                          ? (version) => {
                              setOverlay({ kind: 'export', version });
                            }
                          : undefined,
                      onDuplicate:
                        workflow !== undefined &&
                        canDuplicateWorkflow(workspace, workflow)
                          ? (version) => {
                              setOverlay({ kind: 'duplicate', version });
                            }
                          : undefined,
                    }}
                  />
                )
              }
            />
          );
        }}
      </QueryView>
      <VersionOverlayContent
        overlay={overlay}
        onChange={setOverlay}
        apiClient={apiClient}
        userId={user.id}
        workspace={workspace}
        workflowId={workflowId}
        workflow={workflow}
        versions={items}
      />
    </>
  );
}

function useDraftVersionRow({
  apiClient,
  userId,
  workspaceId,
  workflowId,
  liveVersionId,
  items,
}: Readonly<{
  apiClient: ApiClient;
  userId: string;
  workspaceId: string;
  workflowId: string;
  liveVersionId: string | null | undefined;
  items: readonly HistoryVersion[] | undefined;
}>) {
  const draft = useQuery(
    workflowDraftAttributionQueryOptions(
      apiClient,
      userId,
      workspaceId,
      workflowId,
    ),
  );
  const draftSnapshot = useQuery(
    workflowDraftQueryOptions(apiClient, userId, workspaceId, workflowId),
  );
  const draftLink = { workspaceId, workflowId };
  const baseline =
    liveVersionId === null
      ? EMPTY_WORKFLOW_GRAPH
      : items?.find(({ id }) => id === liveVersionId)?.graph;
  const draftGraph = shownData(draftSnapshot)?.draft.graph;
  return {
    draft: shownData(draft),
    draftLink,
    changeCount:
      baseline === undefined || draftGraph === undefined
        ? undefined
        : diffWorkflowGraphs(baseline, draftGraph).total,
  };
}

/** One overlay selection prevents simultaneous preview/copy/export owners. */
function VersionOverlayContent({
  overlay,
  onChange,
  apiClient,
  userId,
  workspace,
  workflowId,
  workflow,
  versions,
}: Readonly<{
  overlay: VersionOverlay;
  onChange: (overlay: VersionOverlay) => void;
  apiClient: ApiClient;
  userId: string;
  workspace: AccessibleWorkspace;
  workflowId: string;
  workflow: WorkflowSummary | undefined;
  versions: readonly Version[] | undefined;
}>) {
  const navigate = useNavigate();
  const close = () => {
    onChange({ kind: 'none' });
  };
  switch (overlay.kind) {
    case 'none':
      return null;
    case 'compare':
      return (
        <VersionCompareSheet
          open={versions !== undefined}
          versions={versions ?? []}
          {...(overlay.from === undefined || overlay.to === undefined
            ? {}
            : { pair: { from: overlay.from, to: overlay.to } })}
          onClose={close}
        />
      );
    case 'preview':
      return (
        <VersionPreviewSheet
          version={versions === undefined ? undefined : overlay.version}
          previous={versions?.find(
            (candidate) =>
              candidate.versionNumber < overlay.version.versionNumber,
          )}
          canRestore={workspace.capabilities.includes('workflow:update')}
          onRestore={() => {
            onChange({ kind: 'restore', version: overlay.version });
          }}
          onClose={close}
        />
      );
    case 'restore':
      return versions === undefined ? null : (
        <RestoreVersionDialog
          key={overlay.version.id}
          apiClient={apiClient}
          userId={userId}
          workspaceId={workspace.id}
          workflowId={workflowId}
          version={overlay.version}
          onClose={close}
        />
      );
    case 'duplicate':
      return workflow === undefined ? null : (
        <WorkflowDuplicateDialog
          key={`${userId}:${workspace.id}:${workflowId}:${overlay.version.id}`}
          workflow={workflow}
          source={{ kind: 'version', versionId: overlay.version.id }}
          versionNumber={overlay.version.versionNumber}
          allowed={versions !== undefined}
          onClose={close}
          onCreated={(destinationId) => {
            close();
            void navigate({
              to: '/w/$workspaceId/workflows/$workflowId',
              params: { workspaceId: workspace.id, workflowId: destinationId },
            });
          }}
          scope={{ apiClient, userId, workspace: workspace }}
        />
      );
    case 'export':
      return workflow === undefined ? null : (
        <WorkflowExportDialog
          key={`${userId}:${workspace.id}:${workflowId}:${overlay.version.id}`}
          apiClient={apiClient}
          userId={userId}
          workspace={workspace}
          workflow={workflow}
          source={{ kind: 'version', versionId: overlay.version.id }}
          allowed={versions !== undefined}
          onClose={close}
        />
      );
  }
}
