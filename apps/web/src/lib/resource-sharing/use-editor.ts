import {
  reconcileQuerySnapshot,
  recoverRevisionConflict,
  isRevisionConflict,
} from '../api/query-snapshot';
import { useState } from 'react';
import {
  useQuery,
  useQueryClient,
  type QueryKey,
  type UseQueryResult,
} from '@tanstack/react-query';
import { useRetainedCommand } from '../api/commands/use-retained';
import { isApiError } from '../api/error';
/** Unsaved edits own a snapshot only after an edit. Refetches never replace it. */
export function useSharingEditor<
  Snapshot extends { readonly revision: number },
>({
  resourceId,
  queryKey,
  invalidationKey,
  read,
  replace,
  onSaved,
}: Readonly<{
  resourceId: string | undefined;
  queryKey: QueryKey;
  invalidationKey: QueryKey;
  read: (signal: AbortSignal) => Promise<Snapshot>;
  replace: (snapshot: Snapshot, key: string) => Promise<unknown>;
  /** Called once the saved grants have been read back. */
  onSaved?: (() => void) | undefined;
}>) {
  const cache = useQueryClient();
  const reader = useQuery({
    queryKey,
    queryFn: ({ signal }) => read(signal),
    enabled: resourceId !== undefined,
    retry: false,
  });
  const [edited, setEdited] =
    useState<Readonly<{ resourceId: string; snapshot: Snapshot }>>();
  const command = useRetainedCommand(
    replace,
    async () => {
      // A receipt confirms the command, not the current grants. Read them again.
      const refreshed = await reconcileQuerySnapshot<Snapshot>(
        cache,
        queryKey,
        { kind: 'read' },
      );
      await cache.invalidateQueries(
        { queryKey: invalidationKey },
        { cancelRefetch: false },
      );
      if (refreshed !== undefined) {
        setEdited(undefined);
        onSaved?.();
      }
    },
    {
      action: 'saving sharing',
      onRefused: async (cause) => {
        await recoverRevisionConflict(cache, queryKey, cause);
      },
    },
  );
  const revisionConflict = isRevisionConflict(command.cause);
  const snapshot = visibleSharingSnapshot(resourceId, reader, edited);
  const { locked, closeLocked } = sharingCommandLocks(command);
  const stale = sharingRevisionChanged(snapshot, reader.data, revisionConflict);
  const canChangeSharing =
    snapshot !== undefined && !locked && !stale && reader.isSuccess;
  // Reading the current grants does not create an edit to save.
  const canSaveChanges = canChangeSharing && snapshot !== reader.data;
  const canReview =
    reader.isSuccess &&
    !reader.isFetching &&
    snapshot !== undefined &&
    reader.data.revision !== snapshot.revision;
  return {
    reader,
    readFailure: sharingReadFailure(reader, locked),
    snapshot,
    // The current-sharing notice owns definite conflict recovery feedback.
    command:
      revisionConflict && !command.uncertain
        ? { ...command, error: undefined }
        : command,
    locked,
    closeLocked,
    stale,
    canSaveChanges,
    canReview,
    review: () => {
      if (!canReview || locked || resourceId === undefined) return;
      setEdited({
        resourceId,
        snapshot: { ...snapshot, revision: reader.data.revision },
      });
      command.reset();
    },
    update: (change: (snapshot: Snapshot) => Snapshot) => {
      if (snapshot === undefined || resourceId === undefined || locked) return;
      command.reset();
      setEdited({ resourceId, snapshot: change(snapshot) });
    },
    submit: async () => {
      if (canChangeSharing) await command.send(snapshot);
    },
    reload: async () => {
      if (locked) return;
      const next = await reader.refetch();
      if (next.isSuccess) {
        setEdited(undefined);
        command.reset();
      }
    },
    discard: () => {
      if (!closeLocked) {
        setEdited(undefined);
        command.reset();
      }
    },
  };
}

function visibleSharingSnapshot<Snapshot>(
  resourceId: string | undefined,
  reader: UseQueryResult<Snapshot>,
  edited: Readonly<{ resourceId: string; snapshot: Snapshot }> | undefined,
) {
  if (resourceId === undefined) return undefined;
  if (
    reader.isError &&
    isApiError(reader.error) &&
    [401, 403, 404].includes(reader.error.status ?? 0)
  )
    return undefined;
  return edited?.resourceId === resourceId ? edited.snapshot : reader.data;
}

function sharingCommandLocks({
  pending,
  uncertain,
  expired,
}: Readonly<{ pending: boolean; uncertain: boolean; expired: boolean }>) {
  return {
    locked: pending || uncertain || expired,
    closeLocked: pending || (uncertain && !expired),
  };
}

function sharingRevisionChanged(
  snapshot: Readonly<{ revision: number }> | undefined,
  current: Readonly<{ revision: number }> | undefined,
  revisionConflict: boolean,
) {
  return (
    snapshot !== undefined &&
    current !== undefined &&
    (snapshot.revision !== current.revision || revisionConflict)
  );
}

/** Retrying a read never changes the locally edited snapshot. */
function sharingReadFailure<Value>(
  reader: UseQueryResult<Value>,
  locked: boolean,
) {
  if (!reader.isError) return undefined;
  return {
    error: reader.error,
    retrying: reader.isFetching,
    retry: () => {
      if (!locked) void reader.refetch();
    },
  };
}
