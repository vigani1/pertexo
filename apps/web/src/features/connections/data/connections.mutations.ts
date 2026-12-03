import { forgetDeniedSnapshots } from '@/lib/api/read-denial';
import {
  matchQuery,
  useMutation,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import { useCallback, useEffect, useId, useMemo, useRef } from 'react';
import type {
  ConnectionCreateRequest,
  ConnectionResponse,
  ConnectionTestRequest,
} from '@pertexo/contracts';
import type { ApiClient } from '@/lib/api/client';
import { isApiError } from '@/lib/api/error';
import {
  createConnection,
  revokeConnection,
  rotateConnectionSecret,
  testConnection,
  type ConnectionCredential,
} from './connections.api';
import { connectionKeys } from './connections.queries';
import { connectionCommandAccessLost } from '../model/connection-access';

export type ConnectionMutationScope = Readonly<{
  apiClient: ApiClient;
  userId: string;
  workspaceId: string;
}>;

export type CreateConnectionCommand = Readonly<{
  request: ConnectionCreateRequest;
  idempotencyKey: string;
}>;

export type RotateConnectionCommand = Readonly<{
  connectionId: string;
  expectedSecretVersionId: string;
  credential: ConnectionCredential;
  idempotencyKey: string;
}>;

export type TestConnectionCommand = Readonly<{
  connectionId: string;
  request: ConnectionTestRequest;
  idempotencyKey: string;
}>;

function secretMutationKey(
  userId: string,
  workspaceId: string,
  operation: 'create' | 'rotate',
  ownerId: string,
) {
  return [
    'connections',
    userId,
    workspaceId,
    'secret-command',
    operation,
    ownerId,
  ] as const;
}

function removeSecretMutation(
  queryClient: QueryClient,
  mutationKey: readonly unknown[],
) {
  const cache = queryClient.getMutationCache();
  for (const mutation of cache.findAll({ mutationKey, exact: true }))
    cache.remove(mutation);
}

async function storeConnection(
  queryClient: QueryClient,
  scope: ConnectionMutationScope,
  connection: ConnectionResponse,
  isCurrent: () => boolean,
) {
  const queryKey = connectionKeys.scope(scope.userId, scope.workspaceId);
  const detailKey = connectionKeys.detail(
    scope.userId,
    scope.workspaceId,
    connection.id,
  );
  await queryClient.cancelQueries({ queryKey });
  if (!isCurrent()) return;
  queryClient.setQueryData(detailKey, connection);
  await queryClient.invalidateQueries({
    queryKey,
    // The mutation already returned the full detail. Refresh the dependent reads.
    predicate: (query) =>
      !matchQuery({ queryKey: detailKey, exact: true }, query),
  });
}

export function useConnectionResultScope(scope: ConnectionMutationScope) {
  const owner = useRef<symbol | undefined>(undefined);
  const queryClient = useQueryClient();
  useEffect(() => {
    const currentOwner = Symbol('connection-result');
    owner.current = currentOwner;
    return () => {
      if (owner.current === currentOwner) owner.current = undefined;
    };
  }, [scope.apiClient, scope.userId, scope.workspaceId]);
  return () => {
    const submissionOwner = owner.current;
    const isCurrent = () =>
      submissionOwner !== undefined && owner.current === submissionOwner;
    return {
      invalidate: () =>
        isCurrent()
          ? queryClient.invalidateQueries({
              queryKey: connectionKeys.scope(scope.userId, scope.workspaceId),
            })
          : Promise.resolve(),
      store: (connection: ConnectionResponse) =>
        isCurrent()
          ? storeConnection(queryClient, scope, connection, isCurrent)
          : Promise.resolve(),
      denied: (error: unknown) => {
        if (!isCurrent() || !connectionCommandAccessLost(error))
          return Promise.resolve();
        return forgetDeniedSnapshots(
          queryClient,
          connectionKeys.scope(scope.userId, scope.workspaceId),
          ['connection-command'],
          error,
        );
      },
    };
  };
}

/**
 * Credential commands carry secrets in their variables, so their mutation
 * entries are removed from the cache as soon as the owning form lets go.
 */
function useSecretConnectionMutation<Command>(
  scope: ConnectionMutationScope,
  operation: 'create' | 'rotate',
  execute: (command: Command) => Promise<ConnectionResponse>,
  captureResultScope: ReturnType<typeof useConnectionResultScope>,
) {
  const queryClient = useQueryClient();
  const ownerId = useId();
  const mutationKey = useMemo(
    () =>
      secretMutationKey(scope.userId, scope.workspaceId, operation, ownerId),
    [operation, ownerId, scope.userId, scope.workspaceId],
  );
  // react-doctor-disable-next-line react-doctor/query-mutation-missing-invalidation -- The scoped owner stores the returned connection and refreshes its dependents.
  const mutation = useMutation({
    mutationKey,
    mutationFn: execute,
    onMutate: captureResultScope,
    onSuccess: (result, _command, owner) => owner.store(result),
    onError: async (error, _command, owner) => {
      await owner?.denied(error);
      if (isApiError(error) && error.problem?.code === 'connection.conflict')
        await owner?.invalidate();
    },
  });
  const reset = mutation.reset;
  const clearSensitiveState = useCallback(() => {
    reset();
    removeSecretMutation(queryClient, mutationKey);
  }, [mutationKey, queryClient, reset]);
  useEffect(
    () => () => {
      removeSecretMutation(queryClient, mutationKey);
    },
    [mutationKey, queryClient],
  );
  return { mutation, clearSensitiveState } as const;
}

export function useCreateConnectionMutation(scope: ConnectionMutationScope) {
  const resultScope = useConnectionResultScope(scope);
  return useSecretConnectionMutation(
    scope,
    'create',
    (command: CreateConnectionCommand) =>
      createConnection(scope.apiClient, scope.workspaceId, command),
    resultScope,
  );
}

export function useRotateConnectionMutation(scope: ConnectionMutationScope) {
  const resultScope = useConnectionResultScope(scope);
  return useSecretConnectionMutation(
    scope,
    'rotate',
    (command: RotateConnectionCommand) =>
      rotateConnectionSecret(scope.apiClient, scope.workspaceId, command),
    resultScope,
  );
}

export function useTestConnectionMutation(scope: ConnectionMutationScope) {
  const resultScope = useConnectionResultScope(scope);
  return useMutation({
    mutationFn: (command: TestConnectionCommand) =>
      testConnection(scope.apiClient, scope.workspaceId, command),
    onMutate: resultScope,
    onSuccess: (result, _command, owner) => owner.store(result.connection),
    onError: (error, _command, owner) => owner?.denied(error),
  });
}

export function useRevokeConnectionMutation(scope: ConnectionMutationScope) {
  const resultScope = useConnectionResultScope(scope);
  // react-doctor-disable-next-line react-doctor/query-mutation-missing-invalidation -- The scoped owner stores the revocation response and refreshes its dependents.
  return useMutation({
    mutationFn: (connectionId: string) =>
      revokeConnection(scope.apiClient, scope.workspaceId, connectionId),
    onMutate: resultScope,
    onSuccess: (result, _command, owner) => owner.store(result),
    onError: async (error, _command, owner) => {
      await owner?.denied(error);
      await owner?.invalidate();
    },
  });
}
