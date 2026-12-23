import type { ReactNode } from 'react';
import { CORE_IDLE_ENERGY, CoreOrb } from '@/components/patterns/core/orb';
import type { AccessibleWorkspace } from '@pertexo/contracts';
import { Link } from '@tanstack/react-router';
import { PlusIcon, RefreshCwIcon } from 'lucide-react';
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderMeta,
  PageHeaderTitle,
} from '@/components/patterns/page-header';
import { buttonVariants } from '@/components/ui/button-variants';
import { ProgressButton } from '@/components/ui/progress-button';
import {
  RunCount,
  RunCountSnapshot,
} from '@/features/workflow-runs/workflow-runs-views.public';
import type { RunStatistics } from '@/features/workflow-runs/workflow-runs-queries.public';
import { homeGreeting } from '../model/home-greeting';

/**
 * The workspace's name and, in mono, exact figures from one statistics
 * snapshot: running, waiting and queued runs, failures in the last day and
 * when the server read them. The main action is New workflow.
 */
export function HomeHeader({
  name,
  statistics,
  actions,
}: Readonly<{
  name: string | null;
  statistics: RunStatistics | undefined;
  actions: ReactNode;
}>) {
  return (
    <PageHeader className="w-full min-w-0 flex-1">
      <div className="min-w-0 flex-1 basis-[calc(100%-7.5rem)] md:basis-auto">
        <PageHeaderTitle size="hero" className="break-words">
          {homeGreeting(name, new Date().getHours())}
        </PageHeaderTitle>
        {/* Reserve the wrapped figures' height on a phone before the
            statistics arrive. */}
        <PageHeaderMeta
          className="max-md:min-h-14 max-md:content-start"
          aria-hidden={statistics === undefined ? true : undefined}
        >
          {statistics === undefined ? (
            '\u00a0'
          ) : (
            <RunCountSnapshot statistics={statistics}>
              <RunCount
                tone="failure"
                count={statistics.window.byStatus.failed}
                label="failed in 24 h"
              />
            </RunCountSnapshot>
          )}
        </PageHeaderMeta>
      </div>
      <CoreOrb
        state={(statistics?.current.running ?? 0) > 0 ? 'live' : 'idle'}
        energy={
          (statistics?.current.running ?? 0) > 0 ? 0.78 : CORE_IDLE_ENERGY
        }
        className="size-24 shrink-0 md:hidden"
      />
      {actions}
    </PageHeader>
  );
}

export function HomeRefresh({
  refreshing,
  onRefresh,
}: Readonly<{ refreshing: boolean; onRefresh: () => void }>) {
  return (
    <ProgressButton
      type="button"
      variant="outline"
      className="w-32"
      pending={refreshing}
      pendingLabel="Refreshing…"
      icon={<RefreshCwIcon data-icon="inline-start" aria-hidden="true" />}
      onClick={onRefresh}
    >
      Refresh
    </ProgressButton>
  );
}

export function HomeHeaderActions({
  workspace,
  children,
}: Readonly<{ workspace: AccessibleWorkspace; children?: ReactNode }>) {
  return (
    <PageHeaderActions>
      {children}
      {workspace.capabilities.includes('workflow:create') ? (
        <Link
          to="/w/$workspaceId/workflows"
          params={{ workspaceId: workspace.id }}
          search={{ create: true }}
          className={buttonVariants({ variant: 'primary' })}
        >
          <PlusIcon data-icon="inline-start" aria-hidden="true" />
          New workflow
        </Link>
      ) : null}
    </PageHeaderActions>
  );
}
