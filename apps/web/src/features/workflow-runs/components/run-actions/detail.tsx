import type { ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { OctagonXIcon, RotateCcwIcon } from 'lucide-react';
import { PageHeaderActions } from '@/components/patterns/page-header';
import { Button } from '@/components/ui/button';
import { buttonVariants } from '@/components/ui/button-variants';

/**
 * Replay and Cancel run. On phones they sit in a bar at thumb height above
 * the bottom navigation, with Open workflow beside them when there's room.
 */
export function RunDetailActions({
  compact,
  canReplay,
  canCancel,
  canOpenWorkflow,
  recoveryAction,
  onReplay,
  onCancel,
  scope,
}: Readonly<{
  compact: boolean;
  recoveryAction?: ReactNode;
  canReplay: boolean;
  canCancel: boolean;
  canOpenWorkflow: boolean;
  onReplay: () => void;
  onCancel: () => void;
  scope: Readonly<{ workspaceId: string; workflowId: string }>;
}>) {
  const { workspaceId, workflowId } = scope;

  // The actions share a phone's width: each takes its own width and the
  // rest is shared.
  const grow = compact ? 'flex-auto px-3' : undefined;
  // Replay, Cancel run and Open workflow don't all fit a phone's width. The
  // workflow's name at the top of the page links there too, so Open
  // workflow is the one that makes way.
  const roomToOpenWorkflow =
    !(canReplay && canCancel) && recoveryAction === undefined;
  const buttons = (
    <>
      {recoveryAction}
      {canReplay ? (
        <Button
          type="button"
          variant={compact ? 'default' : 'outline'}
          className={grow}
          onClick={onReplay}
        >
          <RotateCcwIcon aria-hidden="true" />
          Replay
        </Button>
      ) : null}
      {canCancel ? (
        <Button
          type="button"
          variant="destructive"
          className={grow}
          onClick={onCancel}
        >
          <OctagonXIcon aria-hidden="true" />
          {/* The same words at every size. */}
          Cancel run
        </Button>
      ) : null}
    </>
  );
  // One element at every size, only restyled: a different element would
  // remount the actions when the screen crosses the phone width (a dragged
  // window, a browser's full-page capture), closing an open recovery
  // dialog and losing what was ticked and typed in it.
  return (
    <PageHeaderActions
      {...(compact ? { role: 'group', 'aria-label': 'Run actions' } : {})}
      appearance={compact ? 'floating' : undefined}
      data-floating-actions={compact ? 'phone' : undefined}
      className={
        compact
          ? 'fixed inset-x-3 bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+4.25rem)] z-30 flex-nowrap items-stretch p-2'
          : 'md:self-start'
      }
    >
      {buttons}
      {compact && canOpenWorkflow && roomToOpenWorkflow ? (
        <Link
          to="/w/$workspaceId/workflows/$workflowId"
          params={{ workspaceId, workflowId }}
          className={buttonVariants({ variant: 'outline', className: grow })}
        >
          Open workflow
        </Link>
      ) : null}
    </PageHeaderActions>
  );
}
