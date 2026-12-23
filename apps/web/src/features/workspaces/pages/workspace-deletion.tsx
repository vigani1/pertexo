import { QUERY_POLLING } from '@/lib/api/query-timings';
import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import type { ApiClient } from '@/lib/api/client';
import { Button } from '@/components/ui/button';
import { buttonVariants } from '@/components/ui/button-variants';
import { FullScreen } from '@/components/patterns/states/full-screen';
import { CoreOrb } from '@/components/patterns/core/orb';
import {
  SystemState,
  SystemStateActions,
  SystemStateArt,
  SystemStateDescription,
  SystemStateTitle,
} from '@/components/patterns/states/system';
import { ReadRecovery } from '@/components/patterns/states/read-recovery';
import { accessibleWorkspacesQueryOptions } from '../data/workspaces.queries';

/** Mounted only after this session has observed the server's purging state. */
export function WorkspaceDeletionPage({
  apiClient,
  userId,
  workspaceId,
}: Readonly<{
  apiClient: ApiClient;
  userId: string;
  workspaceId: string;
}>) {
  const discovery = useQuery({
    ...accessibleWorkspacesQueryOptions(apiClient, userId),
    refetchInterval: QUERY_POLLING.settling,
  });
  const finished =
    discovery.isSuccess &&
    !discovery.data.some((item) => item.id === workspaceId);
  return (
    <FullScreen>
      <SystemState>
        <SystemStateArt>
          <CoreOrb state="idle" className="size-44" />
        </SystemStateArt>
        <SystemStateTitle>
          {finished ? 'Deletion finished' : 'This workspace is being deleted'}
        </SystemStateTitle>
        <SystemStateDescription>
          {finished
            ? 'This workspace and its data are gone.'
            : 'Deletion is in progress. This page checks the latest status from the server.'}
        </SystemStateDescription>
        {discovery.isError ? (
          <ReadRecovery
            error={discovery.error}
            resource="deletion status"
            retrying={discovery.isFetching}
            retry={() => {
              void discovery.refetch();
            }}
          />
        ) : null}
        <SystemStateActions>
          {!finished && !discovery.isError ? (
            <Button
              variant="outline"
              disabled={discovery.isFetching}
              onClick={() => {
                void discovery.refetch();
              }}
            >
              Refresh deletion status
            </Button>
          ) : null}
          <Link
            to="/workspaces"
            className={buttonVariants({ variant: 'primary' })}
          >
            Choose a workspace
          </Link>
        </SystemStateActions>
      </SystemState>
    </FullScreen>
  );
}
