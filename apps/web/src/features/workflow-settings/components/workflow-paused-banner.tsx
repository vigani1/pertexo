import {
  isPollAuthenticationFailure,
  type PollPauseEvidence,
} from '@pertexo/workflow-model';
import { Link } from '@tanstack/react-router';
import type {
  AccessibleWorkspace,
  WorkflowAutoPauseSettings,
  WorkflowSummary,
} from '@pertexo/contracts';
import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { Notice } from '@/components/patterns/notices/inline-notice';
import { ProgressButton } from '@/components/ui/progress-button';
import { ReadRecovery } from '@/components/patterns/states/read-recovery';
import type { ApiClient } from '@/lib/api/client';
import { formatDateTime } from '@/lib/format/time';
import { workflowAutoPauseQueryOptions } from '../data/auto-pause.queries';
import { useAutoPauseCommand } from '../data/mutations/use-auto-pause-command';
import { QueryView } from '@/components/patterns/states/query-view';
import { settingsReadFailure } from './settings-read-failure';
import { isAccessLost, shownData } from '@/lib/api/error-copy';
import { cn } from '@/lib/class-names';
import { canControlWorkflowTriggers } from '../model/trigger-pause-access';
import { StatusMark } from '@/components/patterns/status/status-mark';
function PausedStateNotice({
  workspaceId,
  settings,
  workflowId,
  canResume,
  showResume,
  pending,
  disabled,
  onResume,
}: Readonly<{
  workspaceId: string;
  workflowId: string;
  settings: WorkflowAutoPauseSettings | undefined;
  canResume: boolean;
  showResume: boolean;
  pending: boolean;
  disabled: boolean;
  onResume: () => void;
}>) {
  if (settings?.pauseState !== 'paused') return null;
  const time = ` on ${formatDateTime(settings.pausedAt)}.`;
  const poll =
    settings.pauseEvidence?.kind === 'poll'
      ? settings.pauseEvidence
      : undefined;
  return (
    <Notice
      tone="warning"
      title="Workflow triggers are paused"
      action={
        showResume && canResume ? (
          <ProgressButton
            type="button"
            variant="outline"
            pending={pending}
            pendingLabel="Resuming…"
            disabled={disabled}
            onClick={onResume}
          >
            Resume triggers
          </ProgressButton>
        ) : undefined
      }
    >
      <p>
        {describePause(settings, poll)}
        {time} Manual runs and replays still work.
      </p>
      {poll === undefined ? null : (
        <p className="mt-1">
          <Link
            to="/w/$workspaceId/workflows/$workflowId/triggers"
            params={{ workspaceId, workflowId }}
            hash={poll.triggerId}
            className="inline-link"
          >
            Polling trigger that caused the pause
          </Link>
        </p>
      )}
      {settings.pausedLastRunId === null ? null : (
        <p className="mt-1">
          <Link
            to="/w/$workspaceId/runs/$runId"
            params={{ workspaceId, runId: settings.pausedLastRunId }}
            className="inline-link"
          >
            Run that triggered the pause
          </Link>
        </p>
      )}
      {canResume ? null : (
        <p className="mt-1">A workflow editor can resume these triggers.</p>
      )}
    </Notice>
  );
}
function describePause(
  settings: Extract<WorkflowAutoPauseSettings, { pauseState: 'paused' }>,
  poll: PollPauseEvidence | undefined,
) {
  if (settings.pauseReason === 'manual')
    return `Paused by ${settings.pausedBy.displayName ?? 'a workflow editor'}`;
  if (poll === undefined)
    return `Paused after ${String(settings.pausedFailures)} failed triggered runs in a row`;
  const source = poll.errorCode.startsWith('database.') ? 'database' : 'feed';
  if (isPollAuthenticationFailure(poll.errorCode))
    return `Paused when the ${source} could no longer authenticate`;
  return `Paused after ${String(settings.pausedFailures)} failed ${source} checks in a row`;
}
/**
 * A failed background read of the pause state, as one quiet line: it
 * doesn't say anything about the person's work, so it floats over the page
 * instead of pushing the canvas or the tab down. Retry keeps its width
 * while it checks, so nothing moves.
 */
function PauseReadProblem({
  error,
  checking,
  over,
  onRetry,
}: Readonly<{
  error: unknown;
  checking: boolean;
  over: 'canvas' | 'page';
  onRetry: () => void;
}>) {
  const line = (
    <div
      role="status"
      className={cn(
        'pointer-events-auto z-20 mx-auto flex w-fit max-w-full items-center gap-2 rounded-2xl border border-border bg-card/95 py-1 pr-1.5 pl-2.5 text-xs text-muted-foreground shadow-raised backdrop-blur-sm sm:rounded-full',
        over === 'canvas'
          ? // The canvas toolbar sits at the bottom, so this stays on top,
            // under the line that tells how the last run went.
            'absolute inset-x-0 top-12'
          : // A page starts with its title and controls, so this stays at
            // the bottom, clear of a phone's navigation.
            'fixed inset-x-3 bottom-24 md:bottom-6 md:left-24',
      )}
    >
      <StatusMark
        display="mark"
        tone={checking ? 'waiting' : 'attention'}
        still={!checking}
        className="max-sm:hidden"
      />
      <ReadRecovery
        appearance="compact"
        error={error}
        resource="The workflow pause state"
        message="Couldn’t check if triggers are paused."
        retrying={checking}
        retry={onRetry}
        pendingLabel="Checking…"
      />
    </div>
  );
  return over === 'canvas' ? <div className="relative h-0">{line}</div> : line;
}

/** Lost access is the person's problem; any other failure is background. */
function ReadProblem({
  query,
  over,
}: Readonly<{
  query: UseQueryResult<WorkflowAutoPauseSettings>;
  over: 'canvas' | 'page';
}>) {
  if (query.isError && isAccessLost(query.error))
    return (
      <div className="pointer-events-auto">
        <QueryView
          query={query}
          resource="The workflow pause state"
          failure={settingsReadFailure}
        />
      </div>
    );
  return (
    <PauseReadProblem
      error={query.error}
      checking={query.isFetching}
      over={over}
      onRetry={() => void query.refetch()}
    />
  );
}

function ResumeProblem({
  command,
}: Readonly<{ command: ReturnType<typeof useAutoPauseCommand> }>) {
  return command.problem === undefined ? null : (
    <Notice tone="destructive">{command.problem}</Notice>
  );
}
/** Production admission only: this never freezes the editable draft. */
export function WorkflowPausedBanner({
  apiClient,
  userId,
  workspace,
  workflowId,
  workflow,
  showReadError = true,
  showResume = true,
  problemOver = 'canvas',
}: Readonly<{
  apiClient: ApiClient;
  userId: string;
  workspace: AccessibleWorkspace;
  workflowId: string;
  workflow: WorkflowSummary | undefined;
  showReadError?: boolean;
  showResume?: boolean;
  /** What a failed read's line floats over, which decides where it sits. */
  problemOver?: 'canvas' | 'page';
}>) {
  const query = useQuery(
    workflowAutoPauseQueryOptions(apiClient, userId, workspace.id, workflowId),
  );
  const settings = shownData(query);
  const command = useAutoPauseCommand(apiClient, userId, workspace.id);
  const canResume = canControlWorkflowTriggers(workspace, workflow);
  async function resume() {
    if (settings === undefined) return;
    await command.send({
      kind: 'resume',
      workflowId,
      body: { expectedPauseRevision: settings.pauseRevision },
    });
  }
  // A retry of a read that never answered starts over as pending; the line
  // stays, checking, until it gets an answer.
  const readFailed =
    query.isError ||
    (query.isFetching &&
      query.data === undefined &&
      query.errorUpdateCount > 0);
  const readProblem =
    showReadError && readFailed ? (
      <ReadProblem query={query} over={problemOver} />
    ) : null;
  // The floating line stands on its own, so it takes no room in the page.
  if (settings?.pauseState !== 'paused' && command.problem === undefined)
    return readProblem;
  return (
    <div className="pointer-events-auto space-y-2">
      {readProblem}
      <PausedStateNotice
        workspaceId={workspace.id}
        settings={settings}
        workflowId={workflowId}
        canResume={canResume}
        showResume={showResume}
        pending={command.pending}
        disabled={query.isError}
        onResume={() => void resume()}
      />
      <ResumeProblem command={command} />
    </div>
  );
}
