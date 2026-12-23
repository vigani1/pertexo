import { useState } from 'react';
import { FocusIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { buttonVariants } from '@/components/ui/button-variants';
import { Link } from '@tanstack/react-router';
import { PhoneCanvasFit } from './phone-fit';
import { StatusMark } from '@/components/patterns/status/status-mark';
import {
  canRequestRunCancellation,
  describeRunStatus,
  isActiveRunStatus,
} from '@/features/workflow-runs/public';
import { CancelRunDialog } from '@/features/workflow-runs/workflow-runs-views.public';
import { formatShortTime } from '@/lib/format/time';
import { useEditorSession } from '../../model/state/context';
import type { useCanvasFraming } from '../../hooks/canvas/use-framing';
import type { useLastRun } from '../../hooks/use-last-run';
import type { LastRunOverlay } from '../../model/canvas/last-run';

/**
 * The line above the canvas that says which run the results under the
 * steps come from, links to it and hides or shows them (from 640px; a
 * phone reads and runs). Nothing before a workflow's first run.
 */
type LastRun = ReturnType<typeof useLastRun>;

export function CanvasTopTools({
  lastRun,
  framing,
}: Readonly<{
  lastRun: LastRun;
  framing: ReturnType<typeof useCanvasFraming>;
}>) {
  return (
    <div className="flex items-start justify-between gap-2 lg:min-h-11 lg:items-center">
      <LastRunLine lastRun={lastRun} onFocusStep={framing.focusStep} />
      <PhoneCanvasFit onFit={framing.fitCanvas} />
    </div>
  );
}

function LastRunLine({
  lastRun,
  onFocusStep,
}: Readonly<{ lastRun: LastRun; onFocusStep: (nodeId: string) => void }>) {
  const { overlay, shown, toggle } = lastRun;
  const { scope } = useEditorSession();
  if (overlay === undefined) return null;
  const { run } = overlay;
  const look = describeRunStatus({
    status: run.status,
    stopRequested: run.cancelRequestedAt !== null,
  });
  const live = isActiveRunStatus(run.status);
  const liveLabel =
    run.startedAt === null
      ? look.label
      : `Live run started ${formatShortTime(run.startedAt)}`;
  return (
    <div className="pointer-events-auto flex min-w-0 flex-wrap items-center gap-x-3 font-mono max-sm:rounded-lg max-sm:bg-background max-sm:px-1.5 text-caption text-subtle-foreground">
      <StatusMark tone={look.tone}>
        {live ? (
          liveLabel
        ) : (
          <>
            <span className="max-sm:sr-only">{look.label} · </span>
            Last run {formatShortTime(run.createdAt)}
          </>
        )}
      </StatusMark>
      {!live && shown ? (
        <span className="max-xl:hidden">
          {overlay.links.size > 0
            ? 'Brighter links show the route taken'
            : 'Under each step: what it did in that run'}
        </span>
      ) : null}
      <Link
        to="/w/$workspaceId/runs/$runId"
        params={{ workspaceId: scope.workspace.id, runId: run.id }}
        className={buttonVariants({ variant: 'link', size: 'sm' })}
      >
        Open run
      </Link>
      {!live ? (
        <Button
          type="button"
          variant="link"
          size="sm"
          className="max-sm:hidden"
          onClick={toggle}
        >
          {shown ? 'Hide results' : 'Show results'}
        </Button>
      ) : null}
      {live ? (
        <LiveProgress
          key={run.id}
          overlay={overlay}
          look={look}
          onFocusStep={onFocusStep}
        />
      ) : null}
    </div>
  );
}

function LiveProgress({
  overlay,
  look,
  onFocusStep,
}: Readonly<{
  overlay: LastRunOverlay;
  look: ReturnType<typeof describeRunStatus>;
  onFocusStep: (nodeId: string) => void;
}>) {
  const { scope, editing } = useEditorSession();
  const { apiClient, userId, workspace } = scope;
  const [stopOpen, setStopOpen] = useState(false);
  const [step, ...others] = overlay.currentSteps;
  const current = step === undefined ? look.label : `Now at ${step.title}`;
  let detail;
  if (others.length > 0) detail = `+${String(others.length)} parallel`;
  else if (step?.ordinal != null) detail = `Step ${String(step.ordinal)}`;
  return (
    <div className="lens flex min-w-0 max-w-full items-center gap-2 rounded-lg px-2 py-1.5 sm:px-3 sm:py-2">
      <div
        role="status"
        className="flex min-w-0 flex-wrap items-center gap-x-2"
      >
        <StatusMark
          tone={look.tone}
          className="min-w-0 max-w-full shrink [&>span:last-child]:truncate"
        >
          {overlay.run.cancelRequestedAt === null ? current : 'Stopping…'}
        </StatusMark>
        {detail === undefined ? null : <span>{detail}</span>}
      </div>
      {step === undefined ? null : (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          aria-label="Focus current step"
          onClick={() => {
            onFocusStep(step.nodeId);
          }}
        >
          <FocusIcon aria-hidden="true" />
          <span className="max-sm:sr-only">Focus</span>
        </Button>
      )}
      {canRequestRunCancellation(workspace, overlay.run) ? (
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => {
            setStopOpen(true);
          }}
        >
          Stop
        </Button>
      ) : null}
      {stopOpen ? (
        <CancelRunDialog
          apiClient={apiClient}
          userId={userId}
          workspaceId={workspace.id}
          runId={overlay.run.id}
          workflowName={editing.workflow?.name ?? 'This workflow'}
          from="canvas"
          open={stopOpen}
          onOpenChange={setStopOpen}
        />
      ) : null}
    </div>
  );
}
