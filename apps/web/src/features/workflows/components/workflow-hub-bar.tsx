import { WorkflowHubTabs, type WorkflowHubTab } from './workflow-hub-tabs';
import { useRef, useState, type ReactNode, type RefObject } from 'react';
import type { AccessibleWorkspace, WorkflowSummary } from '@pertexo/contracts';
import { Link, useNavigate } from '@tanstack/react-router';
import {
  ArrowLeftIcon,
  CopyIcon,
  DownloadIcon,
  EllipsisIcon,
  ListChecksIcon,
  MessageSquareIcon,
} from 'lucide-react';
import { HubComments } from './workflow-hub-comments';
import { buttonVariants } from '@/components/ui/button-variants';
import { useMediaQuery } from '@/lib/hooks/use-media-query';
import { Skeleton } from '@/components/ui/skeleton';
import type { ApiClient } from '@/lib/api/client';
import { cn } from '@/lib/class-names';
import { WorkflowActivationState } from './activation-state';
import { WorkflowNameWithDialog } from './workflow-name-field';
import { WorkflowDuplicateAction } from './duplicate/workflow-duplicate-action';
import { WorkflowExportAction } from './portability/export-action';
import { WorkflowTemplateOrigin } from './templates/origin';
import { InputCasesAction } from './input-cases/action';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { canDuplicateWorkflow } from '../model/duplicate/allowed';

/** Below Tailwind's sm breakpoint, where the page's own controls fold away. */
const PHONE_MEDIA_QUERY = '(max-width: 39.999rem)';

type HubScope = Readonly<{
  apiClient: ApiClient;
  userId: string;
  workspace: AccessibleWorkspace;
  workflowId: string;
}>;

const TITLE_CLASS =
  'truncate font-display text-lg leading-tight [--display-optical-size:19] [--display-width:84%]';

/**
 * The floating command bar shared by every tab of a workflow: identity on
 * the left (editors rename it in place) with its discussion, the five tabs
 * (Build, Runs, Triggers, Versions, Settings) in the middle, the active
 * tab's own actions on the right. `glyph` sits before the name (the
 * editor's pattern glyph) and `detail` under it (e.g. its save state).
 */
export function WorkflowHubBar({
  workflow,
  activeTab,
  duplicateBlocked = false,
  overflowRef,
  scope,
  slots = {},
}: Readonly<{
  workflow: WorkflowSummary | undefined;
  activeTab: WorkflowHubTab;
  duplicateBlocked?: boolean;
  overflowRef?: RefObject<HTMLButtonElement | null>;
  scope: HubScope;
  slots?: Readonly<{
    presence?: ReactNode;
    detail?: ReactNode;
    renderStatus?: ((status: ReactNode) => ReactNode) | undefined;
    actions?: ReactNode;
    overflowActions?: ReactNode;
    phoneOverflowActions?: ReactNode;
  }>;
}>) {
  const { apiClient, userId, workspace, workflowId } = scope;

  const { presence, detail, actions, overflowActions, renderStatus } = slots;
  const build = activeTab === 'build';

  const secondaryActions =
    workflow === undefined ? null : (
      <HubSecondaryActions
        key={`${userId}:${workspace.id}:${workflowId}`}
        apiClient={apiClient}
        userId={userId}
        workspace={workspace}
        workflow={workflow}
        blocked={duplicateBlocked}
        compact={activeTab === 'build'}
        overflowActions={overflowActions}
        phoneOverflowActions={slots.phoneOverflowActions}
        overflowRef={overflowRef}
      />
    );
  return (
    <header
      className={cn(
        // One row on a wide screen; below it the tabs take a second one.
        'lens relative z-30 grid min-h-14 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-0 rounded-xl px-2 py-0.5 sm:gap-y-1 sm:py-2 xl:grid-cols-[minmax(0,1fr)_auto_minmax(max-content,1fr)]',
        // The same tall targets on every tab, so the bar keeps one height.
        'max-sm:[&_a]:min-h-11 max-sm:[&_button]:min-h-11 max-sm:[&_button]:min-w-11',
        build && 'max-sm:gap-x-1 max-sm:px-1 xl:max-2xl:gap-x-2',
      )}
    >
      <div
        className={cn(
          'flex min-w-0 items-center gap-3',
          build && 'max-sm:gap-1 xl:max-2xl:gap-2',
        )}
      >
        <Link
          to="/w/$workspaceId/workflows"
          params={{ workspaceId: workspace.id }}
          aria-label="Back to workflows"
          className={cn(
            buttonVariants({ variant: 'ghost', size: 'icon-sm' }),
            build &&
              'max-[380px]:absolute max-[380px]:bottom-0.5 max-[380px]:left-1',
          )}
        >
          <ArrowLeftIcon aria-hidden="true" />
        </Link>
        <HubTitle
          scope={scope}
          workflow={workflow}
          activeTab={activeTab}
          detail={detail}
          renderStatus={renderStatus}
        />
        <div
          className={cn(
            'shrink-0',
            build &&
              'max-[380px]:absolute max-[380px]:right-1 max-[380px]:bottom-0.5',
          )}
        >
          {presence}
        </div>
      </div>
      <WorkflowHubTabs
        activeTab={activeTab}
        workspace={workspace}
        workflowId={workflowId}
        className={cn(
          'max-xl:col-span-2 max-xl:row-start-2',
          build && 'max-[380px]:mx-11 max-[380px]:w-auto',
        )}
      />
      <div
        className={cn(
          'ml-auto flex max-w-full items-center gap-1.5 max-xl:col-start-2 max-xl:row-start-1 xl:justify-self-end',
          build && 'max-sm:gap-0.5',
        )}
      >
        {build ? null : (
          <HubComments
            current={activeTab === 'comments'}
            workspaceId={workspace.id}
            workflowId={workflowId}
          />
        )}
        {actions}
        {/* Last on every tab, so it never moves between them. */}
        {secondaryActions}
      </div>
    </header>
  );
}

function HubTitle({
  scope,
  workflow,
  activeTab,
  detail,
  renderStatus,
}: Readonly<{
  scope: HubScope;
  workflow: WorkflowSummary | undefined;
  activeTab: WorkflowHubTab;
  detail: ReactNode;
  renderStatus?: ((status: ReactNode) => ReactNode) | undefined;
}>) {
  const { apiClient, userId, workspace, workflowId } = scope;
  const build = activeTab === 'build';
  const origin = (
    <WorkflowTemplateOrigin
      apiClient={apiClient}
      userId={userId}
      workspace={workspace}
      workflowId={workflowId}
      className="min-w-0 truncate max-sm:hidden"
    />
  );
  return (
    <div className="min-w-0 flex-1">
      {workflow === undefined ? (
        // The name is still loading: hold its place instead of showing
        // a stand-in word that then changes.
        <>
          <h1 className="sr-only">Workflow</h1>
          <Skeleton className="my-1 h-3.5 w-40" />
        </>
      ) : (
        <WorkflowNameWithDialog
          apiClient={apiClient}
          userId={userId}
          workspace={workspace}
          workflow={workflow}
        >
          <h1 className={TITLE_CLASS}>{workflow.name}</h1>
        </WorkflowNameWithDialog>
      )}
      <div
        className={cn(
          'flex h-5 min-w-0 flex-nowrap items-center gap-x-2 text-label text-subtle-foreground max-sm:relative max-sm:z-10 max-sm:gap-x-1',
          build && 'max-sm:leading-3',
        )}
      >
        <WorkflowActivationState
          workspace={workspace}
          workflowId={workflowId}
          workflow={workflow}
          activeTab={activeTab}
          renderStatus={renderStatus}
        />
        {detail}
        {origin}
      </div>
    </div>
  );
}

/** Dialog owners persist outside the popup, including through uncertain commands. */
function HubSecondaryActions({
  apiClient,
  userId,
  workspace,
  workflow,
  blocked,
  compact,
  overflowActions,
  phoneOverflowActions,
  overflowRef,
}: Readonly<{
  apiClient: ApiClient;
  userId: string;
  workspace: AccessibleWorkspace;
  workflow: WorkflowSummary;
  blocked: boolean;
  compact: boolean;
  overflowActions: ReactNode;
  phoneOverflowActions: ReactNode;
  overflowRef: RefObject<HTMLButtonElement | null> | undefined;
}>) {
  const [dialog, setDialog] = useState<'export' | 'cases' | 'duplicate'>();
  const phone = useMediaQuery(PHONE_MEDIA_QUERY);
  const navigate = useNavigate();
  const localRef = useRef<HTMLButtonElement>(null);
  const moreRef = overflowRef ?? localRef;
  function finalFocus() {
    const trigger = moreRef.current;
    return trigger !== null && trigger.getClientRects().length > 0
      ? trigger
      : true;
  }
  const read = workspace.capabilities.includes('workflow:read');
  const scope = { apiClient, userId, workspace };
  const dialogProps = {
    workflow,
    finalFocus,
    // Below 2xl these three fold into the ⋯ menu, so a laptop-width header
    // keeps its actions on the name's row instead of a row of their own.
    triggerClassName: compact ? 'hidden' : 'hidden 2xl:inline-flex',
  };
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          ref={moreRef}
          aria-label="More workflow actions"
          className={cn(
            buttonVariants({ variant: 'ghost', size: 'icon-sm' }),
            'shrink-0',
            !compact && '2xl:hidden',
          )}
        >
          <EllipsisIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuGroup>
            {read ? (
              <>
                <DropdownMenuItem
                  disabled={blocked}
                  onClick={() => {
                    setDialog('export');
                  }}
                >
                  <DownloadIcon aria-hidden="true" />
                  Export…
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => {
                    setDialog('cases');
                  }}
                >
                  <ListChecksIcon aria-hidden="true" />
                  Input cases
                </DropdownMenuItem>
              </>
            ) : null}
            {phone || compact ? (
              <DropdownMenuItem
                onClick={() =>
                  void navigate({
                    to: '/w/$workspaceId/workflows/$workflowId/comments',
                    params: {
                      workspaceId: workspace.id,
                      workflowId: workflow.id,
                    },
                  })
                }
              >
                <MessageSquareIcon aria-hidden="true" />
                Comments
              </DropdownMenuItem>
            ) : null}
            {canDuplicateWorkflow(workspace, workflow) ? (
              <DropdownMenuItem
                disabled={blocked}
                onClick={() => {
                  setDialog('duplicate');
                }}
              >
                <CopyIcon aria-hidden="true" />
                Duplicate…
              </DropdownMenuItem>
            ) : null}
          </DropdownMenuGroup>
          {/* The page's own controls join the menu only on phones; hidden
              items would still take arrow-key turns, so they aren't rendered. */}
          {overflowActions === undefined &&
          (!phone || phoneOverflowActions === undefined) ? null : (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                {phone ? phoneOverflowActions : null}
                {overflowActions}
              </DropdownMenuGroup>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <WorkflowExportAction
        scope={scope}
        {...dialogProps}
        blocked={blocked}
        open={dialog === 'export'}
        onOpenChange={(open) => {
          setDialog(open ? 'export' : undefined);
        }}
      />
      <InputCasesAction
        {...scope}
        {...dialogProps}
        open={dialog === 'cases'}
        onOpenChange={(open) => {
          setDialog(open ? 'cases' : undefined);
        }}
      />
      <WorkflowDuplicateAction
        scope={scope}
        {...dialogProps}
        blocked={blocked}
        open={dialog === 'duplicate'}
        onOpenChange={(open) => {
          setDialog(open ? 'duplicate' : undefined);
        }}
      />
    </>
  );
}
