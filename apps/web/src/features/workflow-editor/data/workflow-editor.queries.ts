import { QUERY_FRESHNESS } from '@/lib/api/query-timings';
import { queryOptions } from '@tanstack/react-query';
import { findWorkflowVersion } from '@/features/workflow-versions/workflow-versions-queries.public';
import type { ApiClient } from '@/lib/api/client';
import { getDraftAttribution, getWorkflowDraft } from './workflow-editor.api';

export const workflowDraftKeys = {
  detail: (userId: string, workspaceId: string, workflowId: string) =>
    [
      'identity',
      userId,
      'workspace',
      workspaceId,
      'workflow',
      workflowId,
      'draft',
    ] as const,
  attribution: (userId: string, workspaceId: string, workflowId: string) =>
    [
      ...workflowDraftKeys.detail(userId, workspaceId, workflowId),
      'attribution',
    ] as const,
};

export function workflowDraftAttributionQueryOptions(
  apiClient: ApiClient,
  userId: string,
  workspaceId: string,
  workflowId: string,
) {
  return queryOptions({
    queryKey: workflowDraftKeys.attribution(userId, workspaceId, workflowId),
    queryFn: ({ signal }) =>
      getDraftAttribution(apiClient, workspaceId, workflowId, signal),
    staleTime: QUERY_FRESHNESS.none,
  });
}

export function workflowDraftQueryOptions(
  apiClient: ApiClient,
  userId: string,
  workspaceId: string,
  workflowId: string,
) {
  return queryOptions({
    queryKey: workflowDraftKeys.detail(userId, workspaceId, workflowId),
    queryFn: ({ signal }) =>
      getWorkflowDraft(apiClient, workspaceId, workflowId, signal),
    staleTime: QUERY_FRESHNESS.none,
  });
}

/**
 * The published version a workflow runs, for "Live v4" in the command bar.
 * Versions never change, so one read is enough.
 */
export function liveVersionQueryOptions({
  apiClient,
  userId,
  workspaceId,
  workflowId,
  versionId,
}: Readonly<{
  apiClient: ApiClient;
  userId: string;
  workspaceId: string;
  workflowId: string;
  versionId: string;
}>) {
  const workflowKey = workflowDraftKeys
    .detail(userId, workspaceId, workflowId)
    .slice(0, -1);
  return queryOptions({
    queryKey: [...workflowKey, 'version', versionId] as const,
    queryFn: ({ signal }) =>
      findWorkflowVersion({
        apiClient,
        workspaceId,
        workflowId,
        versionId,
        signal,
      }),
    staleTime: QUERY_FRESHNESS.immutable,
  });
}
